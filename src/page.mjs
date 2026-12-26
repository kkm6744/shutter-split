const home = 'https://kkm6744.github.io/shutter-split/';
export function page(css, script, data = null) {
  const safeData = data ? JSON.stringify(data).replaceAll('<', '\\u003c') : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#101113">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%23d0ff47' rx='6'/%3E%3Cpath d='M16 0 8 24' stroke='%23101113' stroke-width='3'/%3E%3C/svg%3E">
<title>ShutterSplit · Compare two images</title>
${data ? '' : `<meta name="description" content="Turn two images into an offline interactive comparison, a looping GIF or a PNG. Works in your browser.">
<meta property="og:title" content="ShutterSplit · Two images, one draggable file">
<meta property="og:description" content="Drag the divider. See every change. Export a slider anyone can open offline.">
<meta property="og:image" content="${home}preview.jpg"><meta name="twitter:card" content="summary_large_image">`}
<style>${css}</style></head>
<body>
<noscript>Open this file in a browser with JavaScript enabled.</noscript>
${data ? `<script type="application/json" id="pair">${safeData}</script>` : ''}
<script>${script.replace(/<\/script/gi, '<\\/script')}</script>
</body></html>`;
}
