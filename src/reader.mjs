import { Viewer, mount } from './viewer.mjs';
import { fromURL } from './images.mjs';
import { translator } from './words.mjs';

async function start() {
  const data = JSON.parse(document.getElementById('pair').textContent);
  const images = await Promise.all(data.images.map(fromURL));
  mount(true);
  const viewer = new Viewer(data.zh, data);
  viewer.set(images.map(image => image.canvas), data.labels, data);
  document.title = data.labels.join(' ↔ ') + ' · ShutterSplit';
}
start().catch(() => {
  document.body.textContent = translator(navigator.language.startsWith('zh'))('unsupportedRead');
});
