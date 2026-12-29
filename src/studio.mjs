import { Viewer, mount, byId } from './viewer.mjs';
import { boundedSize, fitImage, openImage, fromURL, visibleRect } from './images.mjs';
import { croppedView, htmlFile, pngFile, gifFile, save } from './export.mjs';
import { icon } from './icons.mjs';

const controls = (i, id) => `
  <div class="source" data-index="${i}">
    <button class="thumb" id="thumb${i}" data-tip="replace"></button>
    <div class="name">
      <label><b>${id}</b><input id="name${i}" data-tip="label" maxlength="28" autocomplete="off" spellcheck="false"></label>
      <small id="size${i}"></small>
    </div>
    <button id="replace${i}" class="icon" data-tip="replace">${icon('image')}</button>
  </div>`;

function editor() {
  document.querySelector('main').insertAdjacentHTML('beforeend', `
    <aside>
      <section>
        <div class="bar heading"><h2 data-t="pair"></h2>
          <button id="swap">${icon('swap')}<span data-t="swap"></span></button></div>
        ${controls(0, 'A')}${controls(1, 'B')}
        <input type="file" id="file" hidden accept="image/jpeg,image/png,image/webp" multiple>
        <button id="open">${icon('load')}<span data-t="open"></span></button>
        <p id="hint" data-t="hint"></p>
        <div class="bar fitRow"><label data-t="align" for="fit"></label>
          <select id="fit"><option value="contain" data-t="contain"></option>
          <option value="cover" data-t="cover"></option><option value="stretch" data-t="stretch"></option></select></div>
      </section>
      <section class="export">
        <div class="bar heading"><h2 data-t="export"></h2><small id="resolution"></small></div>
        <div class="segments formats">${['html', 'gif', 'png'].map(f => `<button data-format="${f}">${f.toUpperCase()}</button>`).join('')}</div>
        <label class="crop"><input id="crop" type="checkbox" autocomplete="off" aria-describedby="detail"><span data-t="crop"></span></label>
        <p id="detail" data-t="html"></p>
        <button id="download">${icon('save')}<span data-t="save"></span> <b>HTML</b></button>
        <button id="cancel" hidden data-t="stop"></button>
      </section>
    </aside>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="drop" hidden><span data-t="drag"></span></div>
    <div id="status" role="status" hidden></div>`);
}

class Studio {
  constructor() {
    mount(false);
    editor();
    const lang = new URLSearchParams(location.search).get('lang');
    this.view = new Viewer(lang ? lang === 'zh' : navigator.language.startsWith('zh'));
    this.view.onLanguage = () => this.names();
    this.format = 'html';
    this.next = 0;
    this.generation = 0;
  }

  async start() {
    this.samples = await Promise.all([CLAY, FINISH].map(fromURL));
    this.reset();
    this.bindInput();
    byId('swap').onclick = () => { this.sources.reverse(); this.align(); };
    byId('fit').onchange = () => this.align();
    byId('reset').onclick = () => this.reset();
    document.querySelectorAll('[data-format]').forEach(button => {
      button.onclick = () => this.select(button.dataset.format);
    });
    this.view.onTransform = () => {
      if (byId('crop').checked) this.describeExport();
    };
    byId('crop').onchange = () => {
      if (byId('crop').checked && this.view.zoom === 1) this.view.zoomBy(1);
      this.describeExport();
    };
    byId('download').onclick = () => this.download();
    byId('cancel').onclick = () => this.task?.abort();
  }

  reset() {
    this.generation++;
    this.next = 0;
    this.sources = this.samples.map((image, i) => ({ ...image, key: i ? 'demoB' : 'demoA' }));
    byId('fit').value = 'contain';
    byId('crop').checked = false;
    Object.assign(this.view, { position: 50, tags: true, mode: 'split', tolerance: 12 });
    this.align();
  }

  names() {
    const labels = this.sources.map((source, i) => {
      const name = source.name ?? this.view.t(source.key);
      byId('name' + i).value = name;
      return name;
    });
    this.view.labels = labels;
    this.view.caption();
  }

  align() {
    const [a, b] = this.sources;
    const { width, height } = a.canvas;
    for (const [i, src] of this.sources.entries()) {
      byId('size' + i).textContent = `${src.width} × ${src.height}`;
      byId('thumb' + i).replaceChildren(fitImage(src.canvas, 144, 108, 'cover'));
    }
    const aligned = fitImage(b.canvas, width, height, byId('fit').value);
    this.view.set([a.canvas, aligned], this.view.labels);
    this.select(this.format);
  }

  exportRect() {
    const { images, zoom, offset } = this.view;
    return byId('crop').checked ? visibleRect(images[0], zoom, offset) : images[0];
  }

  describeExport() {
    const rect = this.exportRect();
    const cropped = byId('crop').checked;
    const key = !rect ? 'zoomFirst' : cropped ? 'crop_' + this.format : this.format;
    const size = rect && boundedSize(rect.width, rect.height, this.format === 'gif' ? 900 : Infinity);
    byId('resolution').textContent = rect ? size.join(' × ') : '—';
    byId('detail').dataset.t = key;
    byId('detail').textContent = this.view.t(key);
    byId('download').disabled = !rect || !!this.task;
  }

  select(format) {
    this.format = format;
    this.describeExport();
    byId('download').querySelector('b').textContent = format.toUpperCase();
    for (const button of document.querySelectorAll('[data-format]')) {
      button.setAttribute('aria-pressed', button.dataset.format === format);
    }
  }

  message(key) {
    const node = byId('status');
    node.textContent = this.view.t(key);
    node.hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { node.hidden = true; }, 3000);
  }

  async load(files, target) {
    if (!files.length) return;
    if (files.length > 2) return this.message('tooMany');
    const version = ++this.generation;
    try {
      const incoming = await Promise.all(Array.from(files, openImage));
      if (version !== this.generation) return;
      const first = files.length === 2 ? 0 : target ?? this.next;
      incoming.forEach((image, i) => {
        this.sources[first + i] = { ...image, key: (first + i) ? 'B' : 'A' };
      });
      this.next = files.length === 2 ? 0 : 1 - first;
      this.align();
    } catch (error) {
      if (version === this.generation) this.message(error.message === 'tooBig' ? 'tooBig' : 'unsupported');
    }
  }

  bindInput() {
    const file = byId('file');
    const choose = target => {
      file.multiple = target == null;
      file.onchange = () => {
        const files = Array.from(file.files);
        file.value = '';
        this.load(files, target);
      };
      file.click();
    };
    for (let i = 0; i < 2; i++) {
      byId('thumb' + i).onclick = byId('replace' + i).onclick = () => choose(i);
      byId('name' + i).oninput = e => {
        this.sources[i].name = e.target.value;
        this.view.labels[i] = e.target.value;
        this.view.caption();
      };
    }
    byId('open').onclick = () => choose(null);
    window.addEventListener('paste', event => {
      if (event.clipboardData.files.length) {
        event.preventDefault();
        this.load(event.clipboardData.files);
      }
    });
    window.ondragover = e => {
      e.preventDefault();
      if (e.dataTransfer.types.includes('Files')) byId('drop').hidden = false;
    };
    window.ondragleave = e => { if (!e.relatedTarget) byId('drop').hidden = true; };
    window.ondrop = e => {
      e.preventDefault();
      byId('drop').hidden = true;
      const index = e.target.closest?.('.source')?.dataset.index;
      this.load(e.dataTransfer.files, index === undefined ? null : Number(index));
    };
  }

  async download() {
    const rect = this.exportRect();
    if (this.task || !rect) return;
    this.view.stop();
    this.task = new AbortController();
    const format = this.format;
    const cancel = byId('cancel');
    const button = byId('download');
    button.disabled = true;
    try {
      const view = byId('crop').checked ? croppedView(this.view, rect) : this.view;
      let blob;
      if (format === 'html') blob = htmlFile(view);
      if (format === 'png') blob = await pngFile(view);
      if (format === 'gif') {
        cancel.hidden = false;
        button.hidden = true;
        blob = await gifFile(view.images, this.task.signal, percent => {
          cancel.textContent = `${this.view.t('stop')} · ${percent}%`;
        });
      }
      save(blob, format);
      this.message('ready');
    } catch (error) {
      if (error.name !== 'AbortError') this.message('fail');
    } finally {
      button.hidden = false;
      cancel.hidden = true;
      cancel.textContent = this.view.t('stop');
      this.task = null;
      this.describeExport();
    }
  }
}
new Studio().start().catch(error => {
  console.error(error);
  document.body.textContent = 'Could not start the editor. Please reopen this file in a current browser.';
});
