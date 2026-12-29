import { page } from './page.mjs';
import { boundedSize, cropCanvas, fitImage, surface } from './images.mjs';

// Encode only new, cropped canvases. The exported reader has no original to zoom back to.
export function croppedView(view, rect) {
  const { labels, tags, zh, mode, position, tolerance } = view;
  const images = view.images.map(image => cropCanvas(image, rect));
  const heat = mode === 'diff' ? { canvas: cropCanvas(view.heat.canvas, rect) } : null;
  return { labels, tags, zh, mode, position, tolerance, images, heat, zoom: 1, offset: [0, 0] };
}

export function htmlFile(viewer) {
  const { images, labels, tags, zh, mode, position, tolerance, zoom, offset } = viewer;
  const data = { zh, mode, position, tolerance, zoom, offset, tags, labels: tags ? labels : ['', ''],
    images: images.map(canvas => canvas.toDataURL('image/png')) };
  return new Blob([page(READER_CSS, READER_JS, data)], { type: 'text/html;charset=utf-8' });
}

function drawLabels(ctx, names) {
  const { width, height } = ctx.canvas;
  const size = Math.max(10, Math.round(Math.min(width / 54, height / 26)));
  const margin = Math.round(size * .9);
  ctx.font = `600 ${size}px sans-serif`;
  ctx.textBaseline = 'middle';
  names.forEach((name, i) => {
    if (!name) return;
    const w = Math.min(width * .41, Math.ceil(ctx.measureText(name).width) + 1.6 * size);
    const x = i ? width - w - margin : margin;
    ctx.fillStyle = '#101113e0';
    ctx.fillRect(x, margin, w, size * 2);
    ctx.fillStyle = 'white';
    ctx.fillText(name, x + .8 * size, margin + size, Math.max(1, w - 1.6 * size));
  });
}

export function pngFile(viewer) {
  const [a,b] = viewer.images;
  const { width, height } = a;
  const result = surface(width, height);
  const ctx = result.getContext('2d');
  if (viewer.mode === 'diff') ctx.drawImage(viewer.heat.canvas, 0, 0);
  else {
    ctx.drawImage(b, 0, 0);
    const x = Math.round(viewer.position * width / 100);
    ctx.save();
    if (viewer.mode === 'blend') ctx.globalAlpha = viewer.position / 100;
    else {
      ctx.beginPath();
      ctx.rect(0, 0, x, height);
      ctx.clip();
    }
    ctx.drawImage(a, 0, 0);
    ctx.restore();
    if (viewer.mode === 'split' && x && x < width) {
      ctx.fillStyle = '#cfff3f';
      ctx.fillRect(x - 1, 0, Math.max(2, Math.round(width / 600)), height);
    }
    if (viewer.tags) drawLabels(ctx, viewer.labels);
  }
  return new Promise((resolve, reject) => result.toBlob(blob => blob ? resolve(blob) : reject(new Error('fail'))));
}

export function gifFile(images, signal, update) {
  const [w, h] = boundedSize(images[0].width, images[0].height, 900);
  const [a, b] = images.map(image => fitImage(image, w, h, 'stretch')
    .getContext('2d').getImageData(0, 0, w, h).data);
  const url = URL.createObjectURL(new Blob([GIF_JS], { type: 'text/javascript' }));
  let worker;
  return new Promise((resolve, reject) => {
    worker = new Worker(url);
    signal.onabort = () => reject(new DOMException('Cancelled', 'AbortError'));
    worker.onerror = () => reject(new Error('fail'));
    worker.onmessage = ({ data }) => {
      if (typeof data === 'number') update(data);
      else resolve(new Blob([data], { type: 'image/gif' }));
    };
    worker.postMessage({ w, h, a, b }, [a.buffer, b.buffer]);
  }).finally(() => {
    signal.onabort = null;
    worker?.terminate();
    URL.revokeObjectURL(url);
  });
}

export function save(blob, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'shutter-split.' + type;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
