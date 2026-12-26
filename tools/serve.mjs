import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync('docs/index.html');
createServer((_, response) => {
  response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
  response.end(html);
}).listen(4173, '127.0.0.1', () => console.log('Open http://127.0.0.1:4173'));
