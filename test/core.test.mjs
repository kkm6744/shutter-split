import assert from 'node:assert/strict';
import test from 'node:test';
import { boundedSize, differences, placement, rasterType, visibleRect } from '../src/images.mjs';
import { encodeSweep } from '../src/gif.mjs';
import { page } from '../src/page.mjs';
import { readFileSync } from 'node:fs';

test('the longest edge is bounded without upscaling', () => {
  assert.deepEqual(boundedSize(4000, 2000), [2560, 1280]);
  assert.deepEqual(boundedSize(100, 100), [100, 100]);
  assert.deepEqual(boundedSize(1, 6000, 900), [1, 900]);
});
test('contain and cover center a portrait on a landscape', () => {
  assert.deepEqual(placement(50, 100, 200, 100, 'contain'), [75, 0, 50, 100]);
  assert.deepEqual(placement(50, 100, 200, 100, 'cover'), [0, -150, 200, 400]);
  assert.deepEqual(placement(50, 100, 200, 100, 'stretch'), [0, 0, 200, 100]);
});
test('recognize raster headers and reject other content', () => {
  assert.equal(rasterType(readFileSync('sample/clay.webp')), 'image/webp');
  assert.equal(rasterType(readFileSync('docs/preview.jpg')), 'image/jpeg');
  assert.equal(rasterType([137,80,78,71,13,10,26,10]), 'image/png');
  assert.throws(() => rasterType(Buffer.from('<svg/>')), /unsupported/);
});
test('a channel has to exceed the tolerance, equality is unchanged', () => {
  const a = new Uint8Array([0, 0, 0, 255, 25, 0, 1, 255]);
  const b = new Uint8Array([0, 12, 0, 255, 25, 0, 14, 255]);
  assert.equal(differences(a, b, a, 12), 1);
  assert.equal(a[0], 14);
  assert.equal(a[4], 255);
  assert.equal(differences(a, a, new Uint8Array(8), 0), 0);
});
test('labels are data even with closing tags, quotes and line breaks', () => {
  const data = { labels: ['A</script><b>text</b>', '雪 " \n'] };
  const html = page('', 'void 0', data);
  assert.equal((html.match(/<script/g) || []).length, 2);
  const payload = html.split('id="pair">')[1].split('</script>')[0];
  assert.ok(!payload.includes('<'));
  assert.deepEqual(JSON.parse(payload), data);
});
test('GIF uses an infinite loop and reports completion', () => {
  const a = new Uint8Array(4 * 23 * 20);
  const events = [];
  const gif = Buffer.from(encodeSweep(a, a, 23, 20, pct => events.push(pct)));
  assert.equal(gif.toString('ascii', 0, 6), 'GIF89a');
  assert.equal(gif.readUInt16LE(6), 23);
  assert.equal(gif.readUInt16LE(8), 20);
  assert.ok(gif.includes('NETSCAPE2.0'));
  assert.equal(gif.at(-1), 59);
  assert.equal(events.at(-1), 100);
});
test('invalid animation dimensions and incomplete buffers fail early', () => {
  const a = new Uint8Array(4);
  for (const size of [0, 2, 3.5, 901]) assert.throws(() => encodeSweep(a, a, size, 1), /dimensions/);
});

test('export only whole working pixels within a zoomed and panned view', () => {
  const size = { width: 800, height: 400 };
  assert.deepEqual(visibleRect(size, 2, [0, 0]), { x: 200, y: 100, width: 400, height: 200 });
  assert.deepEqual(visibleRect(size, 4, [-.5, .5]), { x: 400, y: 100, width: 200, height: 100 });
  assert.deepEqual(visibleRect(size, 8, [3.5, -3.5]), { x: 0, y: 350, width: 100, height: 50 });
  assert.deepEqual(visibleRect({width: 13, height: 9}, 2, [0, 0]),
    { x: 4, y: 3, width: 5, height: 3 });
});

test('never silently fall back to full images for an empty crop', () => {
  for (const zoom of [1, 8]) assert.equal(visibleRect({width: 1, height: 16}, zoom, [0, 0]), null);
});
