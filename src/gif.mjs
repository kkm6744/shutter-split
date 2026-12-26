// Build one palette for both images so stationary pixels cannot flicker.
function paletteFor(a, b) {
  const n = new Uint32Array(32768);
  const sums = [0, 1, 2].map(() => new Uint32Array(n.length));
  const keyAt = (data, i) => (data[i] >> 3) * 1024 + (data[i+1] >> 3) * 32 + (data[i+2] >> 3);
  const keys = [];
  for (const pixels of [a, b]) {
    for (let i = 0; i < pixels.length; i += 4) {
      const key = keyAt(pixels, i);
      if (n[key]++ === 0) keys.push(key);
      for (let c = 0; c < 3; c++) sums[c][key] += pixels[i+c];
    }
  }
  const channel = (key, axis) => (key >> (10 - 5 * axis)) & 31;
  function box(colors) {
    const low = [32, 32, 32], high = [-1, -1, -1];
    let count = 0;
    for (const color of colors) {
      count += n[color];
      for (let i = 0; i < 3; i++) {
        const v = channel(color, i);
        if (v < low[i]) low[i] = v;
        if (v > high[i]) high[i] = v;
      }
    }
    const ranges = high.map((v, i) => v - low[i]);
    const longest = Math.max(...ranges);
    return { colors, count, axis: ranges.indexOf(longest), priority: longest * Math.sqrt(count) };
  }
  const boxes = [box(keys)];
  while (boxes.length < 254) {
    boxes.sort((x, y) => y.priority - x.priority);
    const { colors, axis, count, priority } = boxes[0];
    if (!priority) break;
    colors.sort((x, y) => channel(x, axis) - channel(y, axis));
    let sum = 0, i = 0;
    while (i < colors.length - 1 && sum < count / 2) sum += n[colors[i++]];
    boxes.splice(0, 1, box(colors.slice(0, i)), box(colors.slice(i)));
  }
  const palette = new Uint8Array(768);
  palette.set([207, 255, 63, 16, 17, 18]);
  const ids = new Uint8Array(n.length);
  boxes.forEach(({colors, count}, index) => {
    for (const key of colors) ids[key] = index + 2;
    for (let c = 0; c < 3; c++) {
      const sum = colors.reduce((s, key) => s + sums[c][key], 0);
      palette[3 * (index + 2) + c] = Math.round(sum / count);
    }
  });
  function indexPixels(pixels) {
    const result = new Uint8Array(pixels.length / 4);
    for (let i = 0; i < result.length; i++) result[i] = ids[keyAt(pixels, i * 4)];
    return result;
  }
  return { palette, left: indexPixels(a), right: indexPixels(b) };
}

function compressed(pixels) {
  const data = [];
  const table = new Map();
  let bits = 9, next = 258, buffer = 0, available = 0;
  function put(code) {
    buffer |= code << available;
    available += bits;
    while (available >= 8) {
      data.push(buffer & 255);
      buffer >>>= 8;
      available -= 8;
    }
    // The decoder adds its dictionary entry one output code later.
    if (next === 1 << bits && bits < 12) bits++;
  }
  put(256);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = prefix * 256 + pixels[i];
    const entry = table.get(k);
    if (entry !== undefined) {
      prefix = entry;
      continue;
    }
    put(prefix);
    if (next < 4096) table.set(k, next++);
    else {
      put(256);
      table.clear();
      bits = 9;
      next = 258;
    }
    prefix = pixels[i];
  }
  put(prefix);
  put(257);
  if (available) data.push(buffer & 255);
  return data;
}

export function encodeSweep(a, b, width, height, onProgress = () => {}) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      width > 900 || height > 900 || a.length !== width * height * 4 || b.length !== a.length) {
    throw new Error('Invalid GIF dimensions.');
  }
  const { palette, left, right } = paletteFor(a, b);
  const out = [];
  const word = x => out.push(x & 255, x >> 8);
  const text = str => { for (const c of str) out.push(c.charCodeAt(0)); };
  text('GIF89a');
  word(width); word(height);
  out.push(247, 0, 0, ...palette, 33, 255, 11);
  text('NETSCAPE2.0');
  out.push(3, 1, 0, 0, 0);
  const steps = 44, r = Math.round(Math.min(width, height) / 32);
  let last = 0;
  for (let f = 0; f < 2 * steps; f++) {
    const edge = Math.round(width * (1 - Math.cos(Math.PI * f / steps)) / 2);
    // Only send the band between successive divider positions, plus its handle.
    const x0 = f === 0 ? 0 : Math.max(0, Math.min(last, edge) - r - 2);
    const x1 = f === 0 ? width : Math.min(width, Math.max(last, edge) + r + 2);
    const patch = new Uint8Array((x1 - x0) * height);
    let p = 0;
    for (let y = 0; y < height; y++) {
      for (let x = x0; x < x1; x++) {
        const dx = Math.abs(x - edge), dy = Math.abs(y - (height >> 1));
        let color = (x < edge ? left : right)[y * width + x];
        if (edge > 0 && edge < width) {
          if (x === edge || x + 1 === edge) color = 0;
          if (dx * dx + dy * dy <= r * r) {
            color = r >= 5 && dy < r * .35 && Math.abs(dx + dy - r * .5) < 1.4 ? 1 : 0;
          }
        }
        patch[p++] = color;
      }
    }
    out.push(33, 249, 4, 4);
    word(f % steps === 0 ? 54 : 5);
    out.push(0, 0, 44);
    word(x0); word(0); word(x1 - x0); word(height);
    out.push(0, 8);
    const data = compressed(patch);
    for (let i = 0; i < data.length; i += 255) {
      const part = data.slice(i, i + 255);
      out.push(part.length, ...part);
    }
    out.push(0);
    last = edge;
    if ((f + 1) % 4 === 0) onProgress(Math.round((f + 1) / (2 * steps) * 100));
  }
  out.push(59);
  return new Uint8Array(out);
}
