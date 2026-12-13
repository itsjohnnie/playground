export const W = 1440, H = 900;
export function page({ title, fonts = [], css = '', body, defs = '' }) {
  const f = fonts.length ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?${fonts.map((x) => 'family=' + x).join('&')}&display=swap" rel="stylesheet">` : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=1440"><title>${title}</title>${f}<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:${W}px;height:${H}px;overflow:hidden}img{display:block}h1,h2,h3{text-wrap:balance}p{text-wrap:pretty}${css}</style></head><body>${defs}${body}</body></html>`;
}
// spread overlapping markers: returns [{t,x,y,bx,by}] where bx,by is the bubble position
export function spread(items, minD, iters = 120) {
  const b = items.map((o) => ({ ...o, bx: o.x, by: o.y }));
  for (let n = 0; n < iters; n++) for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const dx = b[j].bx - b[i].bx, dy = b[j].by - b[i].by, d = Math.hypot(dx, dy) || 0.01;
    if (d < minD) { const p = (minD - d) / 2, ux = dx / d, uy = dy / d; b[i].bx -= ux * p; b[i].by -= uy * p; b[j].bx += ux * p; b[j].by += uy * p; }
  }
  return b;
}
