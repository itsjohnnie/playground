export const W = 1440, H = 900;
export function page({ title, fonts = [], css = '', body }) {
  const f = fonts.length ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?${fonts.map((x) => 'family=' + x).join('&')}&display=swap" rel="stylesheet">` : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1440"><title>${title}</title>${f}<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:${W}px;height:${H}px;overflow:hidden}${css}</style></head><body>${body}</body></html>`;
}
export const lift = (a, b, f = 0.22) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return `M${a[0]},${a[1]} Q${mx.toFixed(1)},${(my - d * f).toFixed(1)} ${b[0]},${b[1]}`;
};
export const T = (trips, id) => trips.find((t) => t.id === id);
