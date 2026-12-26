const shapes = {
  mark: '<path fill="currentColor" stroke="none" d="M1 4a3 3 0 0 1 3-3h12L8 23H4a3 3 0 0 1-3-3zm22 0v16a3 3 0 0 1-3 3h-9l8-22h1a3 3 0 0 1 3 3"/>',
  split: '<path d="M12 2v20M8 5H3v14h5m8-14h5v14h-5"/>',
  blend: '<circle cx="8" cy="12" r="6.6"/><circle cx="16" cy="12" r="6.6"/>',
  diff: '<path d="m12 2 10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6"/>',
  star: '<path d="m12 2 3 6.4 7 .9-5.2 5 1.4 7-6.2-3.4-6.2 3.4 1.4-7L2 9.3l7-.9z"/>',
  fit: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  names: '<path d="M3 5v14h18V5zM7 9h10M7 14h5"/>',
  play: '<path fill="currentColor" stroke-width="1.5" d="M6 4v16l13-8z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  minus: '<path d="M5 12h14"/>', plus:'<path d="M5 12h14M12 5v14"/>',
  grip: '<path stroke-width="2.3" d="m8.5 7-5 5 5 5m7-10 5 5-5 5"/>',
  swap: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  replace: '<path d="M4 6h14m-3-3 3 3-3 3M20 18H6l3-3M6 18l3 3M4 11V6m16 7v5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.4"/><path d="m3 18 6-6 3 3 4-5 5 6"/>',
  load: '<path d="M3 15v5h18v-5M12 15V3m-5 5 5-5 5 5"/>',
  save: '<path d="M3 16v4h18v-4M12 3v12m-5-5 5 5 5-5"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  shield: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  edit:'<path d="M4 16 16 4l4 4-12 12H4zM13 7l4 4"/>',
  link: '<path d="M5 19 19 5M7 5h12v12"/>'
};
export const icon = key => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[key]}</svg>`;
