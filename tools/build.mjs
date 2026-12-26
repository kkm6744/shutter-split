import { buildSync, transformSync } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { page } from '../src/page.mjs';

function bundle(entry, constants = {}) {
  const result = buildSync({
    entryPoints: ['src/' + entry + '.mjs'], bundle: true, write: false,
    format: 'iife', target: 'es2020', minify: true, charset: 'utf8',
    define: Object.fromEntries(Object.entries(constants).map(([k, v]) => [k, JSON.stringify(v)]))
  });
  return result.outputFiles[0].text;
}

function css(name) {
  return transformSync(readFileSync('src/' + name + '.css', 'utf8'), { loader: 'css', minify: true }).code;
}

const demo = name => 'data:image/webp;base64,' + readFileSync('sample/' + name + '.webp').toString('base64');
const common = css('base');
const app = bundle('studio', {
  CLAY: demo('clay'), FINISH: demo('finish'), READER_CSS: common,
  READER_JS: bundle('reader'), GIF_JS: bundle('worker')
});
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', page(common + css('studio'), app));
