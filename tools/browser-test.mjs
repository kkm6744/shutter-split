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
  if (capture && base === 'demo') copyFileSync(file, 'dist/demo.' + type);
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
  console.log('PASS. Downloads, viewer, cancellation, drag, playback, zoom, labels, import rollback, zero outgoing requests after load.');
} catch (e) {
  console.error(errors.slice(0,5));
  throw e;
} finally {
  await browser.close();
  rmSync(scratch, {recursive:true, force:true});
}
