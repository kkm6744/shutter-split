import { icon } from './icons.mjs';
import { differenceMap } from './images.mjs';
import { setLanguage, translator } from './words.mjs';

export const byId = key => document.getElementById(key);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const modes = ['split', 'blend', 'diff'];
const plain = (id, glyph) => `<button type="button" class="icon" id="${id}" data-tip="${glyph}">${icon(glyph)}</button>`;

export function mount(reader) {
  const repo = 'https://github.com/kkm6744/shutter-split';
  const site = 'https://kkm6744.github.io/shutter-split/';
  document.body.innerHTML = `
  <header><div class="wrap mast">
    <div class="brand">${icon('mark')}ShutterSplit</div>
    <div class="right"><span class="local">${icon('shield')}<span data-t="local"></span></span>
      <button id="language"></button>
      ${reader ? `<a href="${site}" target="_blank" rel="noreferrer"><span data-t="make"></span>${icon('link')}</a>` :
        `<a href="${repo}" target="_blank" rel="noreferrer">${icon('star')}GitHub</a>`}
    </div>
  </div></header>
  <main class="wrap ${reader ? 'reader' : ''}">
    <section id="viewer">
      <div class="bar tools">
        <div class="segments modes">${modes.map(key => `<button data-mode="${key}">${icon(key)}<span data-t="${key}"></span></button>`).join('')}</div>
        <div class="right">${plain('showTags', 'names')}<i></i>${plain('expand', 'fit')}</div>
      </div>
      <div id="stage">
        <div id="board">
          <div id="back" class="layer"></div>
          <div id="front" class="layer"></div>
          <div id="line"><span>${icon('grip')}</span></div>
          <div class="tag" id="tag0"></div><div class="tag" id="tag1"></div>
          <div id="score" data-tip="map"></div>
        </div>
      </div>
      <div class="bar transport">
        ${plain('play', 'play')}<label id="tolerance" data-t="tolerance" for="slider" hidden></label>
        <input id="slider" min="0" max="100" type="range" value="50">
        <output id="value" for="slider"></output><i></i>
        <div class="right zoom">${plain('minus','minus')}<button id="scale" data-tip="scale"></button>${plain('plus','plus')}</div>
      </div>
    </section>
    <div class="shortcuts">
      <span><kbd>↔</kbd><span id="dragHint" data-t="move"></span></span>
      <span><kbd>Space</kbd><span data-t="sweep"></span></span>
      <span><kbd>F</kbd><span data-t="full"></span></span>
      ${reader ? '' : `<button id="reset">${icon('reset')}<span data-t="preview"></span></button>`}
    </div>
  </main>`;
}

export class Viewer {
  constructor(zh, initial = {}) {
    this.zh = zh;
    this.mode = initial.mode || 'split';
    this.position = initial.position ?? 50;
    this.tolerance = initial.tolerance ?? 12;
    this.tags = initial.tags ?? true;
    this.zoom = 1;
    this.offset = [0, 0];
    this.labels = ['', ''];
    this.direction = -1;
    this.playing = false;
    this.expanded = false;
    this.connect();
  }

  connect() {
    for (const button of document.querySelectorAll('[data-mode]')) {
      button.onclick = () => this.choose(button.dataset.mode);
    }
    byId('language').onclick = () => this.language(!this.zh);
    byId('play').onclick = () => this.toggle();
    byId('slider').oninput = event => {
      this.stop();
      const v = event.target.valueAsNumber;
      if (this.mode === 'diff') {
        this.tolerance = v;
        this.map();
      } else this.position = v;
      this.paint();
    };
    byId('showTags').onclick = () => { this.tags = !this.tags; this.caption(); };
    byId('expand').onclick = () => this.expand();
    byId('minus').onclick = () => this.zoomBy(-1);
    byId('plus').onclick = () => this.zoomBy(1);
    byId('scale').onclick = () => this.zoomBy(0);
    const board = byId('board');
    board.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary) return;
      this.stop();
      const pan = this.zoom > 1 && !byId('line').contains(e.target);
      board.setPointerCapture(e.pointerId);
      const [x, y] = this.offset;
      board.onpointermove = event => {
        if (event.pointerId !== e.pointerId) return;
        const rect = board.getBoundingClientRect();
        if (pan) {
          // Keep the same image detail centered when the reader resizes.
          if (!rect.width || !rect.height) return;
          this.offset = [x + (event.clientX - e.clientX) / rect.width,
            y + (event.clientY - e.clientY) / rect.height];
          this.transform();
        } else if (this.mode !== 'diff') {
          this.position = clamp(Math.round(100 * (event.clientX - rect.left) / rect.width), 0, 100);
          this.paint();
        }
      };
      board.onpointermove(e);
    };
    board.onlostpointercapture = () => { board.onpointermove = null; };
    new ResizeObserver(() => this.layout()).observe(byId('stage'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    document.addEventListener('keydown', e => {
      if (e.metaKey || e.altKey || e.ctrlKey || e.target.matches('input:not([type=range]),select,textarea')) return;
      if (e.key === 'Escape' && this.expanded) this.expand();
      if (e.key.toLowerCase() === 'f') this.expand();
      if (e.code === 'Space' && !e.repeat && !e.target.closest('button,a')) {
        e.preventDefault(); this.toggle();
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.key) && e.target !== byId('slider')) {
        e.preventDefault();
        const s = byId('slider');
        s.valueAsNumber += (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1);
        s.dispatchEvent(new Event('input'));
      }
    });
  }

  set(images, labels, { zoom = 1, offset = [0, 0] } = {}) {
    this.stop();
    this.images = images;
    this.labels = labels;
    this.zoom = [1, 2, 4, 8].includes(zoom) ? zoom : 1;
    this.offset = Array.isArray(offset) && offset.length === 2 && offset.every(Number.isFinite)
      ? offset : [0, 0];
    this.showZoom();
    this.layout();
    this.choose(this.mode);
  }

  language(zh) {
    this.zh = zh;
    this.t = translator(zh);
    setLanguage(zh);
    this.onLanguage?.();
    this.paint();
    this.caption();
  }

  layout() {
    if (!this.images) return;
    const { width, height } = this.images[0];
    const stage = byId('stage');
    const scale = Math.min(stage.clientWidth / width, stage.clientHeight / height);
    byId('board').style.width = width * scale + 'px';
    byId('board').style.height = height * scale + 'px';
    this.transform();
  }

  expand() {
    this.expanded = !this.expanded;
    document.body.classList.toggle('expanded', this.expanded);
    const key = this.expanded ? 'close' : 'fit';
    byId('expand').innerHTML = icon(key);
    byId('expand').dataset.tip = key;
    byId('expand').title = this.t(key);
    byId('expand').setAttribute('aria-label', this.t(key));
    this.layout();
  }

  zoomBy(step) {
    const prev = this.zoom;
    this.zoom = step ? clamp(prev * 2 ** step, 1, 8) : 1;
    this.offset = this.offset.map(x => x * this.zoom / prev);
    this.showZoom();
    this.transform();
  }

  showZoom() {
    byId('scale').textContent = this.zoom * 100 + '%';
    byId('dragHint').dataset.t = this.zoom === 1 ? 'move' : 'pan';
    if (this.t) byId('dragHint').textContent = this.t(byId('dragHint').dataset.t);
    byId('minus').disabled = this.zoom === 1;
    byId('plus').disabled = this.zoom === 8;
    byId('board').classList.toggle('magnified', this.zoom > 1);
  }

  transform() {
    const board = byId('board');
    const limit = (this.zoom - 1) / 2;
    this.offset = this.offset.map(x => clamp(x, -limit, limit));
    const [x, y] = this.offset;
    this.onTransform?.();
    board.style.setProperty('--view', `translate(${100 * x}%,${100 * y}%) scale(${this.zoom})`);
  }

  choose(mode) {
    this.stop();
    this.mode = mode;
    byId('board').dataset.mode = mode;
    const diff = mode === 'diff';
    byId('tolerance').hidden = !diff;
    byId('play').hidden = diff;
    byId('slider').max = diff ? 255 : 100;
    byId('slider').dataset.tip = diff ? 'tolerance' : mode === 'blend' ? 'alpha' : 'reveal';
    for (const button of document.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', button.dataset.mode === mode);
    }
    if (diff) this.map();
    else {
      this.heat = null;
      byId('back').replaceChildren(this.images[1]);
      byId('front').replaceChildren(this.images[0]);
    }
    this.language(this.zh);
  }

  map() {
    this.heat = differenceMap(this.images, this.tolerance);
    byId('back').replaceChildren(this.heat.canvas);
    this.caption();
  }

  caption() {
    const d = this.mode === 'diff';
    byId('showTags').setAttribute('aria-pressed', this.tags);
    for (const [i, name] of this.labels.entries()) {
      byId('tag' + i).textContent = name;
      byId('tag' + i).hidden = !name || !this.tags || d;
    }
    byId('score').hidden = !d || !this.tags;
    if (this.heat && this.t) {
      const { count, total } = this.heat;
      const pct = count * 100 / total;
      byId('score').textContent = `${count && pct < .01 ? '<0.01' : pct.toFixed(2)}% ${this.t('changed')} · ${count.toLocaleString()} px`;
    }
  }

  paint() {
    const diff = this.mode === 'diff';
    const value = diff ? this.tolerance : Math.round(this.position);
    byId('board').style.setProperty('--reveal', this.position + '%');
    byId('front').style.opacity = this.mode === 'blend' ? this.position / 100 : 1;
    byId('slider').value = value;
    byId('slider').style.setProperty('--p', (diff ? value / 2.55 : this.position) + '%');
    byId('value').textContent = value + (diff ? '' : '%');
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.playing = false;
    this.playButton();
  }

  playButton() {
    const key = this.playing ? 'pause' : 'play';
    const button = byId('play');
    button.dataset.tip = key;
    button.innerHTML = icon(key);
    const label = translator(this.zh)(key);
    button.title = label;
    button.setAttribute('aria-label', label);
  }

  toggle() {
    if (this.mode === 'diff') return;
    if (this.playing) return this.stop();
    this.playing = true;
    this.playButton();
    let last = performance.now();
    const tick = now => {
      this.position += this.direction * Math.min(80, now - last) / 27;
      last = now;
      if (this.position <= 0 || this.position >= 100) this.direction *= -1;
      this.position = clamp(this.position, 0, 100);
      this.paint();
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
