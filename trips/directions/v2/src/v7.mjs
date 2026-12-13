// v2 · 07 — Taste Map: trips placed by mood, households drawn as the zones they like
import { page } from './common2.mjs';
import { opts, crew, k, img, yes } from './data3.mjs';
const P = { mal: [.06, .16], kau: [.33, .12], san: [.18, .5], bal: [.3, .33], yuc: [.36, .62], por: [.22, .78], mar: [.47, .88], ven: [.56, .76], kyo: [.66, .9], swi: [.62, .3], ice: [.8, .14], pat: [.92, .1], nzl: [.88, .42], ken: [.74, .27], cpt: [.6, .56] };
export default function () {
  const FX = 56, FY = 175, FW = 860, FH = 620;
  const sel = opts.find((o) => o.prop.startsWith('Ryokan'));
  const seen = {};
  const pos = opts.map((o) => {
    const i = (seen[o.dest] = (seen[o.dest] ?? -1) + 1);
    const [px, py] = P[o.dest];
    return { o, i, x: FX + px * FW + i * 30, y: FY + py * FH - (i % 2) * 12 };
  });
  const lab = Object.entries(Object.groupBy(pos, (p) => p.o.dest)).map(([d, ps]) => {
    const cx = (ps[0].x + ps.at(-1).x) / 2, by = Math.max(...ps.map((p) => p.y + (p.o === sel ? 26 : 17)));
    return `<text class="lb" x="${cx}" y="${by + 17}" text-anchor="middle">${ps[0].o.d.name}</text>`;
  }).join('');
  const dots = pos.map(({ o, x, y }) => {
    const s = o === sel, r = s ? 26 : 17;
    return `<g class="dt${s ? ' sel' : ''}"><circle cx="${x}" cy="${y}" r="${r + 2.5}" class="rim"/><image href="${img(o)}" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cc)"/></g>`;
  }).join('') + lab;
  const zone = (cx, cy, rx, ry, rot, label, lx, ly, host) => `<g class="zone${host ? ' host' : ''}"><ellipse cx="${FX + cx * FW}" cy="${FY + cy * FH}" rx="${rx * FW}" ry="${ry * FH}" transform="rotate(${rot} ${FX + cx * FW} ${FY + cy * FH})"/><text x="${FX + lx * FW}" y="${FY + ly * FH}">${label}</text></g>`;
  const zones = [
    zone(.2, .38, .2, .3, -12, 'Johnnie & Danny · host', .04, .02, true),
    zone(.62, .62, .22, .3, 18, 'Tommy & Gabby', .73, .98),
    zone(.36, .8, .22, .16, 0, 'Gonza & Lau', .17, 1.0),
    zone(.83, .25, .15, .24, -8, 'Bruno & Sabella', .78, -.02),
  ].join('');
  const fit = { j: ['Loves it', 'Culture, but a ryokan onsen is pure rest'], t: ['Loves it', 'Food, temples, bullet trains'], g: ['Likes it', 'Wants more beach'], b: ['Loves it', 'Day hikes around Hakone'] };
  const body = `
  <svg width="0" height="0" style="position:absolute"><defs><clipPath id="cc" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs></svg>
  <header><h1>What kind of summer?</h1><p>32 options placed by feel, not by map. The shaded zones are where each household said they’d be happiest.</p></header>
  <svg class="field" width="1440" height="900">
    <line x1="${FX}" x2="${FX + FW}" y1="${FY + FH / 2}" y2="${FY + FH / 2}" class="ax"/><line x1="${FX + FW / 2}" x2="${FX + FW / 2}" y1="${FY}" y2="${FY + FH}" class="ax"/>
    ${zones}${dots}
    <text x="${FX}" y="${FY + FH + 44}" class="al">← Do nothing</text><text x="${FX + FW}" y="${FY + FH + 44}" class="al" text-anchor="end">Do everything →</text>
    <text x="${FX - 22}" y="${FY + 8}" class="al" transform="rotate(-90 ${FX - 22} ${FY + 8})" text-anchor="end">Wild places</text><text x="${FX - 22}" y="${FY + FH}" class="al" transform="rotate(-90 ${FX - 22} ${FY + FH})" text-anchor="start">Towns &amp; tables</text>
  </svg>
  <aside class="card">
    <img src="${img(sel)}" alt="Lantern-lit lane in Higashiyama, Kyoto, with Yasaka pagoda">
    <div class="in">
      <p class="pl">${sel.d.country} · ${sel.d.nights} nights</p>
      <h2>${sel.prop}</h2>
      <dl><div><dt>Land only</dt><dd>${k(sel.land)}</dd></div><div><dt>With flights</dt><dd>${k(sel.all)}</dd></div></dl>
      <h3>Who it suits</h3>
      <ul>${crew.map((c) => `<li><b>${c.name}</b><span class="f ${fit[c.id][0] === 'Loves it' ? 'y' : 'm'}">${fit[c.id][0]}</span><em>${fit[c.id][1]}</em></li>`).join('')}</ul>
      <p class="catch"><b>Catch</b> ${sel.cat}: late June is humid, with short showers.</p>
    </div>
  </aside>`;
  return page({ title: 'Taste Map', fonts: ['Gloock', 'Onest:wght@400;500;600;700'], css: `
  :root{--bg:oklch(0.87 0.055 300);--ink:oklch(0.24 0.07 295);--soft:oklch(0.42 0.06 295);--zone:oklch(0.8 0.07 300);--host:oklch(0.93 0.11 95);--card:oklch(0.985 0.005 300)}
  body{background:var(--bg);color:var(--ink);font-family:Onest,sans-serif}
  header{position:absolute;left:56px;top:34px;width:860px;display:flex;align-items:baseline;gap:28px}
  h1{font:400 46px/1 Gloock;letter-spacing:-.01em;white-space:nowrap}
  header p{font-size:16px;line-height:1.45;color:var(--soft);max-width:44ch}
  .field{position:absolute;inset:0}
  .ax{stroke:var(--ink);stroke-opacity:.22;stroke-dasharray:2 5}
  .zone ellipse{fill:var(--zone);stroke:var(--ink);stroke-opacity:.35;stroke-width:1.2;stroke-dasharray:5 5}
  .zone.host ellipse{fill:var(--host);stroke-dasharray:none;stroke-opacity:.5}
  .zone text{font:600 14px Onest;fill:var(--ink)}
  .rim{fill:var(--card);stroke:var(--ink);stroke-width:1.5}
  .dt.sel .rim{stroke-width:3.5;fill:var(--ink)}
  .lb{font:500 12.5px Onest;fill:var(--ink)}
  .al{font:600 13px Onest;fill:var(--soft)}
  .card{position:absolute;right:40px;top:34px;width:400px;background:var(--card);border-radius:14px;overflow:hidden;box-shadow:0 24px 50px oklch(0.24 0.07 295 / .2)}
  .card img{width:100%;height:220px;object-fit:cover}
  .in{padding:20px 24px 22px}
  .pl{font-size:13px;color:var(--soft)}
  h2{font:400 30px/1.05 Gloock;margin:6px 0 14px}
  dl{display:grid;grid-template-columns:1fr 1fr;border-top:1.5px solid var(--ink)}dl div{padding-top:8px}dt{font-size:13px;color:var(--soft)}dd{font-size:28px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  h3{font-size:16px;font-weight:600;margin:18px 0 6px}
  ul{list-style:none}li{display:grid;grid-template-columns:1fr auto;padding:7px 0;border-top:1px solid oklch(0.24 0.07 295 / .12);font-size:14px}li b{font-weight:600}li em{grid-column:1/-1;font-style:normal;color:var(--soft);font-size:13px;margin-top:1px}
  .f{font-size:13px;font-weight:600;padding:2px 8px;border-radius:999px}.f.y{background:var(--ink);color:var(--card)}.f.m{box-shadow:inset 0 0 0 1.5px var(--ink)}
  .catch{margin-top:12px;font-size:14px;line-height:1.45;color:var(--soft)}.catch b{color:var(--ink);font-weight:600;margin-right:6px}
  `, body });
}
