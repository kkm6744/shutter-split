export const edgeLimit = 2560;

export function boundedSize(w, h, edge = edgeLimit) {
  const scale = Math.min(1, edge / Math.max(w, h));
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
}

export function placement(w, h, width, height, fit) {
  if (fit === 'stretch') return [0, 0, width, height];
  const scale = (fit === 'cover' ? Math.max : Math.min)(width / w, height / h);
  const dw = Math.round(w * scale), dh = Math.round(h * scale);
  return [Math.floor((width - dw) / 2), Math.floor((height - dh) / 2), dw, dh];
}

export function rasterType(bytes) {
  const has = (...prefix) => prefix.every((b, i) => b === bytes[i]);
  if (has(137, 80, 78, 71, 13, 10, 26, 10)) return 'image/png';
  if (has(255, 216, 255)) return 'image/jpeg';
  if (has(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
  throw new Error('unsupported');
}

export function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function fitImage(source, width, height, fit = 'contain') {
  const canvas = surface(width, height);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#17181a';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, ...placement(source.width, source.height, width, height, fit));
  return canvas;
}

export async function openImage(file) {
  if (file.size > 30 * 1024 * 1024) throw new Error('tooBig');
  const type = rasterType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  const blob = file.slice(0, file.size, type);
  const bitmap = await createImageBitmap(blob).catch(() => { throw new Error('unsupported'); });
  try {
    const { width, height } = bitmap;
    if (!width || !height || width * height > 40000000) throw new Error('tooBig');
    const canvas = fitImage(bitmap, ...boundedSize(width, height), 'stretch');
    return { width, height, canvas };
  } finally {
    bitmap.close();
  }
}

export async function fromURL(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const { naturalWidth: width, naturalHeight: height } = img;
  return { width, height, canvas: fitImage(img, width, height, 'stretch') };
}

// Compare the actual aligned RGB values shown by the viewer.
export function differences(a, b, out, tolerance) {
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i+1] - b[i+1]), Math.abs(a[i+2] - b[i+2]));
    const changed = d > tolerance;
    if (changed) count++;
    out[i] = changed ? 255 : 14;
    out[i+1] = changed ? 186 - Math.round(d * .44) : 16;
    out[i+2] = changed ? 54 : 19;
    out[i+3] = 255;
  }
  return count;
}

export function differenceMap([a, b], tolerance) {
  const { width, height } = a;
  const canvas = surface(width, height);
  const ctx = canvas.getContext('2d');
  const data = [a, b].map(c => c.getContext('2d').getImageData(0, 0, width, height));
  const count = differences(data[0].data, data[1].data, data[0].data, tolerance);
  ctx.putImageData(data[0], 0, 0);
  return { canvas, count, total: width * height };
}

// Offset is expressed in viewport widths/heights, after centering the scaled image.
// Round both edges inward. A partial source pixel must not widen the export.
export function visibleRect({ width, height }, zoom, [dx, dy]) {
  if (zoom <= 1) return null;
  function interval(size, offset) {
    const center = size * (.5 - offset / zoom);
    const half = size / (2 * zoom);
    return [Math.max(0, Math.ceil(center - half)), Math.min(size, Math.floor(center + half))];
  }
  const [x, right] = interval(width, dx);
  const [y, bottom] = interval(height, dy);
  if (right <= x || bottom <= y) return null;
  return { x, y, width: right - x, height: bottom - y };
}

export function cropCanvas(source, { x, y, width, height }) {
  const canvas = surface(width, height);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, x, y, width, height, 0, 0, width, height);
  return canvas;
}
