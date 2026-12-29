const words = {
  split: ['Split', '分屏'], blend: ['Blend', '叠加'], diff: ['Difference', '差异'],
  names: ['Show labels', '显示标签'], fit: ['Expand viewer', '放大查看'], close: ['Exit expanded view', '退出大图'],
  minus: ['Zoom out', '缩小'], plus: ['Zoom in', '放大'], scale: ['Reset zoom', '重置缩放'],
  play: ['Play sweep', '播放对比'], pause: ['Pause sweep', '暂停播放'],
  reveal: ['Image A visible', '图片 A 占比'], alpha: ['Image A opacity', '图片 A 透明度'],
  tolerance: ['Tolerance', '容差'], changed: ['changed', '有差异'],
  map: ['Pixels with any RGB channel over the tolerance are orange.', '任一 RGB 通道的差值超过容差时，该像素显示为橙色。'],
  local: ['Local processing', '本机处理'], make: ['Create a comparison', '制作对比图'],
  pair: ['Image pair', '对比图片'], swap: ['Swap', '交换'], label: ['Edit label', '编辑标签'],
  replace: ['Replace image', '替换图片'], open: ['Open two images', '打开两张图片'],
  hint: ['Drop files here or paste from clipboard', '支持拖放或粘贴图片'],
  align: ['Fit image B', '图片 B 适配'], contain: ['Contain', '完整显示'], cover: ['Cover', '居中裁切'],
  stretch: ['Stretch', '拉伸'], export: ['Export', '导出'], save: ['Download', '下载'],
  crop: ['Export visible area only', '仅导出当前可见区域'],
  zoomFirst: ['Zoom in to select a crop, or turn off cropping for full images.', '请放大图片选取局部，或取消勾选以导出整图。'],
  crop_html: ['Both images are cropped before saving. Check both sides and any labels.', '先裁切两张图片，再保存交互网页。请检查裁切区域内的两边内容和标签。'],
  crop_png: ['Save this area of the split, blend or difference map at working resolution.', '按工作画布分辨率保存当前区域的分屏、叠加或差异图。'],
  crop_gif: ['Animate both cropped images. Up to 900 px on the long edge.', '裁切两张图片后生成往返动图，最长边 900 像素。'],
  html: ['Opens offline at your current zoom and position. Both full images are included.', '打开网页时保留当前缩放和位置。文件含两张完整的对齐图，断网也能看。'],
  png: ['A flat snapshot of the current comparison, at the full working size.', '按工作画布尺寸保存当前对比效果，导出为一张静态图。'],
  gif: ['Looping left-to-right reveal for a README or a post. Up to 900 px.', '左右往返的分屏对比动图，适合文档或社交平台，最长边 900 像素。'],
  preview: ['Reset demo', '恢复示例'], privacy: ['Images stay on your device', '图片仅在本机处理'],
  demoA: ['Clay', '灰模'], demoB: ['Finish', '成品'], A: ['Before', '之前'], B: ['After', '之后'],
  drag: ['Drop one or two images', '放下一张或两张图片'],
  unsupported: ['Choose a valid PNG, JPEG or WebP file.', '请选择有效的 PNG、JPEG 或 WebP 文件。'],
  tooBig: ['Use images up to 30 MiB and 40 megapixels each.', '单张图片最大 30 MiB，最多 4000 万像素。'],
  tooMany: ['Choose up to two images at once.', '一次最多选择两张图片。'],
  fail: ['Export failed. Try a smaller image pair.', '导出失败，请尝试较小的图片。'],
  ready: ['Download started', '已开始下载'], busy: ['Preparing', '正在生成'],
  stop: ['Cancel', '取消'], camera: ['Compare images', '图像对比'],
  move: ['drag to compare', '拖动对比'], pan: ['Drag to pan', '拖动平移'],
  full: ['expand', '放大查看'], sweep: ['play', '播放'], unsupportedRead: ['Could not decode the images.', '无法读取图片。']
};
export function translator(zh) {
  return key => words[key][zh ? 1 : 0];
}

export function setLanguage(zh) {
  const t = translator(zh);
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = t(node.dataset.t);
  for (const node of document.querySelectorAll('[data-tip]')) {
    node.title = t(node.dataset.tip);
    node.setAttribute('aria-label', node.title);
  }
  document.getElementById('language').textContent = zh ? 'EN' : '中文';
}
