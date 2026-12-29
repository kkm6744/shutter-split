// Exercise the built file with an isolated, disposable browser profile.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtempSync, readFileSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const scratch = mkdtempSync(join(tmpdir(), 'shutter-split-'));
const capture = process.env.CAPTURE === '1';
const target = process.env.TEST_URL || pathToFileURL(resolve('docs/index.html')).href;
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const context = await browser.newContext({ locale: 'en-US', viewport: {width: 1420, height: 910} });
const errors = [], requests = [];
context.on('page', page => {
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 150)); });
});
context.on('request', request => {
  if (/^https?:/.test(request.url())) requests.push(request.url());
});
const page = await context.newPage();

async function download(type, base) {
  await page.click(`[data-format="${type}"]`);
  const pending = page.waitForEvent('download');
  await page.click('#download');
  const download = await pending;
  assert.equal(download.suggestedFilename(), 'shutter-split.' + type);
  const file = join(scratch, base + '.' + type);
  await download.saveAs(file);
  console.log(base, type, readFileSync(file).length, 'bytes');
  if (capture && ['demo', 'detail', 'crop'].includes(base)) copyFileSync(file, 'dist/' + base + '.' + type);
  return file;
}

async function examine(file) {
  const tab = await context.newPage();
  await tab.goto(pathToFileURL(file).href);
  await tab.waitForSelector('#back canvas');
  assert.equal(await tab.locator('aside').count(), 0);
  assert.equal(await tab.locator('script[src],link[rel=stylesheet]').count(), 0);
  await tab.click('[data-mode=blend]');
  await tab.focus('#slider');
  await tab.keyboard.press('End');
  assert.equal(await tab.inputValue('#slider'), '100');
  await tab.click('[data-mode=diff]');
  await tab.waitForSelector('#back canvas');
  await tab.click('#expand');
  await tab.keyboard.press('Escape');
  assert.equal(await tab.locator('body.expanded').count(), 0);
  await tab.close();
}

// Measure the image coordinate at the center, independent of the output viewport.
async function center(tab) {
  return tab.locator('#board').evaluate(board => {
    const frame = board.getBoundingClientRect();
    const image = board.querySelector('#back canvas').getBoundingClientRect();
    return [(frame.x + frame.width / 2 - image.x) / image.width,
      (frame.y + frame.height / 2 - image.y) / image.height];
  });
}

async function checkDetail() {
  await page.click('#plus');
  await page.click('#plus');
  const frame = await page.locator('#board').boundingBox();
  const point = (x, y) => page.mouse.move(frame.x + frame.width * x, frame.y + frame.height * y);
  await point(.75, .42);
  await page.mouse.down();
  await point(.35, .70);
  await page.mouse.up();
  const expected = await center(page);
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < .002);
  assert.ok(near(expected, [.60, .43]), '4x pan');
  const file = await download('html', 'detail');
  const tab = await context.newPage();
  await tab.setViewportSize({width: 360, height: 730});
  await tab.goto(pathToFileURL(file).href);
  await tab.waitForSelector('#front canvas');
  assert.equal(await tab.innerText('#scale'), '400%');
  assert.ok(near(await center(tab), expected), 'the phone opens on the same detail');
  await tab.click('[data-mode=diff]');
  await tab.setViewportSize({width: 1220, height: 800});
  await tab.click('#expand');
  assert.ok(near(await center(tab), expected), 'resize and difference mode preserve focus');
  await tab.click('#scale');
  assert.equal(await tab.innerText('#scale'), '100%');
  assert.ok(near(await center(tab), [.5, .5]));
  await tab.close();
  await checkCrop();
  await page.click('#reset');
  assert.equal(await page.innerText('#scale'), '100%');
  assert.ok(near(await center(page), [.5, .5]));
}

async function checkCrop() {
  await page.check('#crop');
  const size = (await page.innerText('#resolution')).split(' × ').map(Number);
  assert.ok([449,450].includes(size[0]) && [264,265].includes(size[1]));
  const file = await download('html', 'crop');
  const rendered = await context.newPage();
  await rendered.setViewportSize({width: 360, height: 730});
  await rendered.goto(pathToFileURL(file).href);
  await rendered.waitForSelector('#front canvas');
  assert.equal(await rendered.innerText('#scale'), '100%');
  // Derive the source rectangle from the DOM independently of the editor's export logic.
  const expected = await page.evaluate(([width,height]) => {
    const board = document.querySelector('#board').getBoundingClientRect();
    return ['front','back'].map(id => {
      const source = document.querySelector('#' + id + ' canvas');
      const bounds = source.getBoundingClientRect();
      const x = Math.ceil((board.left - bounds.left) / bounds.width * source.width - .001);
      const y = Math.ceil((board.top - bounds.top) / bounds.height * source.height - .001);
      const result = document.createElement('canvas');
      result.width = width;
      result.height = height;
      const pixels = source.getContext('2d').getImageData(x, y, width, height);
      result.getContext('2d').putImageData(pixels, 0, 0);
      return result.toDataURL();
    });
  }, size);
  const data = JSON.parse(readFileSync(file, 'utf8').split('id="pair">')[1].split('</script>')[0]);
  assert.equal(data.images.length, 2);
  for (const [i, image] of data.images.entries()) assert.ok(image === expected[i], 'cropped pixels ' + i);
  await rendered.click('[data-mode=diff]');
  assert.deepEqual(await rendered.locator('#back canvas').evaluate(el => [el.width, el.height]), size);
  await rendered.close();
  const gif = readFileSync(await download('gif', 'crop'));
  assert.deepEqual([gif.readUInt16LE(6), gif.readUInt16LE(8)], size);
  await page.click('[data-mode=diff]');
  const png = readFileSync(await download('png', 'crop'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], size);
  await page.click('#scale');
  assert.equal(await page.isDisabled('#download'), true, 'no implicit full-image fallback');
  await page.uncheck('#crop');
  assert.equal(await page.isEnabled('#download'), true);
  await page.check('#crop');
  assert.equal(await page.innerText('#scale'), '200%');
  await page.click('#language');
  assert.match(await page.innerText('#detail'), /当前区域/);
  await page.click('#language');
}

async function checkWidths() {
  for (const language of ['en', 'zh']) {
    if (language === 'zh') await page.click('#language');
    for (const width of [320, 360, 390, 630, 680, 768, 915, 920, 1100, 1440]) {
      await page.setViewportSize({width, height:840});
      const issues = await page.evaluate(() => {
        const out = [];
        if (document.body.scrollWidth > innerWidth) out.push('body');
        for (const el of document.querySelectorAll('button,.bar,.source,.brand')) {
          if (el.scrollWidth > el.clientWidth + 2) out.push(el.id || el.className);
        }
        return out;
      });
      assert.deepEqual(issues, [], language + ' ' + width + ' overflow ' + issues);
      if (capture && width === 390 && language === 'zh') {
        await page.screenshot({ path: 'dist/phone.png', fullPage:true });
      }
    }
  }
  await page.click('#language');
  console.log('20 responsive layouts');
}

try {
  if (capture) mkdirSync('dist', { recursive: true });
  await page.goto(target);
  await page.waitForSelector('#front canvas');
  await context.setOffline(true);
  if (capture) {
    await page.screenshot({ path: 'dist/editor.jpg', quality:94 });
    await page.locator('#stage').screenshot({ path: 'dist/preview.jpg', quality:96 });
  }
  const original = await download('html', 'demo');
  await examine(original);
  await checkDetail();
  await download('png', 'demo');
  await download('gif', 'demo');
  await page.click('#download');
  await page.click('#cancel', { timeout:3000 });
  await page.waitForSelector('#download');
  assert.equal(await page.locator('#cancel').isVisible(), false);
  await checkWidths();
  const area = await page.locator('#board').boundingBox();
  await page.mouse.move(area.x + area.width * .5, area.y + area.height / 2);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * .26, area.y + 25, { steps: 5 });
  await page.mouse.up();
  assert.equal(await page.inputValue('#slider'), '26');
  await page.click('#play');
  await page.waitForFunction(() => document.querySelector('#slider').value !== '26');
  await page.click('#play');
  await page.click('#plus');
  assert.equal(await page.textContent('#scale'), '200%');
  await page.click('#scale');
  await page.click('#swap');
  assert.equal(await page.inputValue('#name0'), 'Finish');
  await page.click('#reset');
  const demo = readFileSync('sample/finish.webp');
  const file = {name:'never-export-this-name.webp', mimeType:'image/webp', buffer:demo};
  const bad = {name:'incorrect.png', mimeType:'image/png', buffer:Buffer.from('invalid')};
  const choose = async files => {
    const opened = page.waitForEvent('filechooser');
    await page.click('#open');
    await (await opened).setFiles(files);
  };
  await choose([file, bad]);
  await page.getByText(/Choose a valid/).waitFor();
  assert.equal(await page.inputValue('#name0'), 'Clay');
  await choose([file, file]);
  await page.waitForFunction(() => document.querySelector('#name0').value === 'Before');
  await page.click('[data-mode=diff]');
  assert.match(await page.innerText('#score'), /^0.00%/);
  await page.click('[data-mode=split]');
  const label = 'Label </script> & <b>text';
  await page.fill('#name1', label);
  const html = await download('html', 'custom');
  const body = readFileSync(html,'utf8');
  assert(!body.includes(file.name) && !body.includes(label));
  await examine(html);
  await page.click('#showTags');
  const noNames = readFileSync(await download('html','hidden'), 'utf8');
  assert(!noNames.includes('Label '));
  assert.deepEqual(requests, target.startsWith('https:') ? [target] : []);
  assert.deepEqual(errors, []);
  console.log('PASS. Saved framing across screen sizes, downloads, viewer, cancellation, drag, playback, zoom, labels, import rollback, zero outgoing requests after load.');
} catch (e) {
  console.error(errors.slice(0,5));
  throw e;
} finally {
  await browser.close();
  rmSync(scratch, {recursive:true, force:true});
}
