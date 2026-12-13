// v2 · 10 — Clusters + Sheet: the map groups trips into counts; a list does the reading
import { page } from './common2.mjs';
import { flat, land50 } from './geo.mjs';
import { geoPath } from 'd3-geo';
import { opts, k, img, yes, D } from './data3.mjs';
function cluster(pts, R) {
  const cs = [];
  for (const p of pts) {
    const c = cs.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < R);
    if (c) { c.items.push(p); c.x = c.items.reduce((s, q) => s + q.x, 0) / c.items.length; c.y = c.items.reduce((s, q) => s + q.y, 0) / c.items.length; }
    else cs.push({ x: p.x, y: p.y, items: [p] });
  }
  return cs;
}
const CAP = 150;
export default function () {
  const m = flat({ w: 940, h: 600, kind: 'ne', extent: [[40, 150], [920, 610]] });
  const cs = cluster(opts.map((o) => { const [x, y] = m.pt(D[o.dest]); return { o, x, y }; }), 100);
  const eu = cs.reduce((a, b) => (b.items.length > a.items.length ? b : a));
  const bub = (c) => {
    const n = c.items.length, fit = c.items.filter((p) => p.o.all <= CAP).length, r = 18 + Math.sqrt(n) * 7, sel = c === eu;
    const ph = c.items.find((p) => p.o.all <= CAP)?.o ?? c.items[0].o;
    return `<g class="cl${sel ? ' sel' : ''}${fit ? '' : ' dim'}"><circle cx="${c.x}" cy="${c.y}" r="${r}" class="halo"/><image href="${img(ph)}" x="${c.x - r + 4}" y="${c.y - r + 4}" width="${(r - 4) * 2}" height="${(r - 4) * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cc)"/><circle cx="${c.x}" cy="${c.y}" r="${r - 4}" class="shade"/><text x="${c.x}" y="${c.y + 7}" text-anchor="middle" class="n">${n}</text>${fit < n ? `<text x="${c.x}" y="${c.y + r + 18}" text-anchor="middle" class="u">${fit ? `${fit} in budget` : 'over budget'}</text>` : ''}</g>`;
  };
  const items = eu.items.map((p) => p.o).sort((a, b) => a.all - b.all);
  const region = 'Europe & North Africa';
  const row = (o) => `<li class="${o.all > CAP ? 'over' : ''}"><img src="${img(o)}" alt=""><div><b>${o.prop}</b><span>${o.d.name}${yes(o) >= 2 ? ` · <em>${yes(o)} households yes</em>` : ''}</span></div><p><b>${k(o.all)}</b><span>${k(o.land)} land</span></p></li>`;
  // phone map: zoom on the selected cluster
  const pm = flat({ w: 300, h: 300, kind: 'eq' });
  pm.proj.fitExtent([[22, 150], [278, 300]], { type: 'MultiPoint', coordinates: [[-24, 65], [27, 30]] });
  const pp = geoPath(pm.proj).digits(1);
  const pcs = cluster(items.map((o) => { const [x, y] = pm.proj([D[o.dest].lon, D[o.dest].lat]); return { o, x, y }; }), 26);
  const pb = pcs.map((c) => `<g class="pc${c.items.every((p) => p.o.all > CAP) ? ' dim' : ''}"><circle cx="${c.x}" cy="${c.y}" r="15"/><text x="${c.x}" y="${c.y + 5}" text-anchor="middle">${c.items.length}</text></g>`).join('');
  const fitN = opts.filter((o) => o.all <= CAP).length;
  const body = `
  <svg width="0" height="0" style="position:absolute"><defs><clipPath id="cc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs></svg>
  <header><h1>${opts.length} trips, ${cs.length} circles</h1><p>Zoom in and the circles split. Set a budget and whatever is over it steps back.</p></header>
  <div class="filters"><div class="seg"><button class="on">With flights</button><button>Land only</button></div>
    <div class="range"><div class="trk"><i style="width:${(CAP - 50) / 150 * 100}%"></i><b style="left:${(CAP - 50) / 150 * 100}%"></b></div><span>Up to <b>${k(CAP)}</b></span></div>
    <span class="cnt">${fitN} of ${opts.length} fit</span></div>
  <svg class="map" width="960" height="660"><path d="${m.land}" class="land"/>${cs.map(bub).join('')}</svg>
  <section class="list"><h2>${region} <span>${items.length} options, cheapest first</span></h2><ol>${items.slice(0, 6).map(row).join('')}</ol></section>
  <div class="phone"><div class="scr">
    <div class="stat"><span>9:41</span></div>
    <svg width="300" height="330" class="pmap"><rect width="300" height="330" class="sea"/><path d="${pp(land50)}" class="pland"/>${pb}</svg>
    <div class="chips"><span class="on">Up to ${k(CAP)}</span><span>With flights</span><span>Beach</span></div>
    <div class="sheet"><i class="grab"></i><h3>${region}</h3><p class="sub">${items.filter((o) => o.all <= CAP).length} of ${items.length} in budget</p>
      <ol>${items.slice(0, 6).map(row).join('')}</ol></div>
  </div></div>`;
  return page({ title: 'Clusters + Sheet', fonts: ['Golos Text:wght@400;500;600;700'], css: `
  :root{--bg:oklch(0.985 0.004 260);--ink:oklch(0.2 0.03 262);--soft:oklch(0.45 0.03 262);--land:oklch(0.93 0.012 262);--co:oklch(0.48 0.2 262);--line:oklch(0.9 0.01 262)}
  body{background:var(--bg);color:var(--ink);font-family:'Golos Text',sans-serif;font-variant-numeric:tabular-nums}
  header{position:absolute;left:48px;top:40px;width:900px;display:flex;align-items:baseline;gap:28px}
  h1{font-size:40px;font-weight:700;letter-spacing:-.03em;white-space:nowrap}
  header p{font-size:16px;line-height:1.45;color:var(--soft);max-width:40ch}
  .filters{position:absolute;left:48px;top:112px;display:flex;align-items:center;gap:28px}
  .seg{display:flex;padding:3px;border-radius:999px;background:var(--land)}
  .seg button{font:500 14px 'Golos Text';border:0;background:none;padding:7px 14px;border-radius:999px;color:var(--soft)}.seg .on{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px oklch(0.2 0.03 262 / .15)}
  .range{display:flex;align-items:center;gap:14px;font-size:14px}.range b{font-weight:700}
  .trk{position:relative;width:240px;height:4px;border-radius:9px;background:var(--line)}.trk i{position:absolute;left:0;top:0;bottom:0;background:var(--co);border-radius:9px}
  .trk b{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:var(--bg);box-shadow:0 0 0 2px var(--co),0 2px 6px oklch(0.2 0.03 262 / .2)}
  .cnt{font-size:14px;font-weight:600;color:var(--co)}
  .map{position:absolute;left:0;top:0}
  .land{fill:var(--land)}
  .halo{fill:var(--bg);stroke:var(--line)}.cl.sel .halo{fill:var(--co);stroke:none}
  .shade{fill:oklch(0.2 0.03 262 / .38)}
  .n{font:700 19px 'Golos Text';fill:oklch(0.99 0 0)}
  .u{font:500 12.5px 'Golos Text';fill:var(--soft)}
  .cl.dim image{opacity:.35;filter:grayscale(1)}.cl.dim .shade{fill:oklch(0.5 0.01 262 / .4)}
  .list{position:absolute;left:48px;top:640px;width:880px}
  .list h2{font-size:18px;font-weight:700;display:flex;gap:12px;align-items:baseline;margin-bottom:10px}.list h2 span{font-size:14px;font-weight:400;color:var(--soft)}
  .list ol{display:grid;grid-template-columns:1fr 1fr;column-gap:36px}
  ol{list-style:none}
  li{display:grid;grid-template-columns:40px 1fr auto;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}
  li img{width:40px;height:40px;border-radius:8px;object-fit:cover}
  li b{display:block;font-size:14.5px;font-weight:600;line-height:1.25}li span{font-size:13px;color:var(--soft)}li em{font-style:normal;color:var(--co);font-weight:600}
  li p{text-align:right}li p b{font-size:15px}
  li.over{opacity:.45}
  .phone{position:absolute;left:1036px;top:36px;width:340px;height:828px;border-radius:52px;background:var(--ink);padding:10px}
  .scr{position:relative;width:320px;height:808px;border-radius:44px;overflow:hidden;background:oklch(0.9 0.02 240)}
  .stat{position:absolute;top:16px;left:34px;z-index:1;font-size:14px;font-weight:600}
  .pmap{position:absolute;left:10px;top:0}
  .sea{fill:oklch(0.9 0.025 240)}.pland{fill:var(--bg);stroke:oklch(0.82 0.02 240);stroke-width:.5}
  .pc circle{fill:var(--co);stroke:var(--bg);stroke-width:2.5}.pc text{font:700 14px 'Golos Text';fill:oklch(0.99 0 0)}.pc.dim circle{fill:oklch(0.62 0.02 262)}
  .chips{position:absolute;top:48px;left:14px;display:flex;gap:6px}
  .chips span{font-size:13px;font-weight:500;padding:6px 11px;border-radius:999px;background:var(--bg);box-shadow:0 1px 4px oklch(0.2 0.03 262 / .15)}.chips .on{background:var(--co);color:oklch(0.99 0 0)}
  .sheet{position:absolute;left:0;right:0;top:318px;bottom:0;background:var(--bg);border-radius:22px 22px 0 0;padding:10px 18px;box-shadow:0 -6px 20px oklch(0.2 0.03 262 / .12)}
  .grab{display:block;width:38px;height:5px;border-radius:9px;background:var(--line);margin:0 auto 10px}
  .sheet h3{font-size:20px;font-weight:700;letter-spacing:-.01em}.sub{font-size:13px;color:var(--soft);margin:2px 0 8px}
  .sheet li{grid-template-columns:44px 1fr auto;gap:10px}.sheet li img{width:44px;height:44px}
  .sheet li b{font-size:14px}.sheet li span{font-size:12.5px}.sheet li p b{font-size:14px}
  `, body });
}
