// v2 · 05 — Cyanotype: the whole surface is a sun-print; photos are exposed onto it
import { page, W, H } from './common2.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k, T, img } from './data2.mjs';
export default function () {
  const sel = T('pat');
  const MW = 900, MH = 470;
  const m = flat({ w: MW, h: MH, kind: 'ne', pad: 0 });
  const prints = ['ice', 'bal', 'kyo', 'ken'];
  const pins = trips.map((t) => { let [x, y] = m.pt(t); x = Math.max(10, x); const s = t.id === sel.id; return s
    ? `<g transform="translate(${x},${y})"><circle r="13" class="sr"/><circle r="4" class="sd"/></g><text x="${x + 22}" y="${y + 5}" class="sl">Torres del Paine · ${k(sel.all)}</text>`
    : `<g transform="translate(${x},${y})"><path d="M-5,0H5M0,-5V5" class="pp"/></g>`; }).join('');
  const defs = `<svg width="0" height="0" style="position:absolute"><defs>
    <filter id="cyan" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .5 .2 0 0 .3 .5 .2 0 0 .3 .5 .2 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0.02 0.93"/><feFuncG type="table" tableValues="0.16 0.96"/><feFuncB type="table" tableValues="0.38 0.99"/></feComponentTransfer></filter>
    <filter id="edge"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0"/></filter></defs></svg>`;
  const print = (t, w, h, cls = '') => `<svg class="print ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g filter="url(#edge)"><rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="oklch(0.93 0.02 245)"/><image href="${img(t)}" x="6" y="6" width="${w - 12}" height="${h - 12}" preserveAspectRatio="xMidYMid slice" filter="url(#cyan)"/></g></svg>`;
  const body = `
  <div class="grainl"></div>
  <header><h2>Eleven of us, exposed to the sun</h2><p>Fifteen prints from the summer-2027 shortlist. Hosted by Johnnie &amp; Danny.</p></header>
  <svg class="map" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}"><path class="grat" d="${m.grat}"/><path class="land" d="${m.land}"/>${pins}</svg>
  <section class="strip">${prints.map((id) => { const t = T(id); return `<figure>${print(t, 170, 118)}<figcaption>${t.name}<span>${k(t.all)}</span></figcaption></figure>`; }).join('')}<div class="more">+ 10 more prints</div></section>
  <aside class="sheet">
    ${print(sel, 440, 360, 'hero')}
    <div class="label">
      <p class="no">Print 09 of 15 · ${sel.country}</p>
      <h1>${sel.place}</h1>
      <p class="ln">Ten nights on an estancia at the edge of the park. Horses for the kids, glacier boats, and the towers going pink at sunrise from the porch.</p>
      <table><tr><td>Land only</td><td>${k(sel.land)}</td></tr><tr><td>With flights for eleven</td><td>${k(sel.all)}</td></tr></table>
      <p class="vt"><b>Gonza &amp; Lau</b> voted for this one. Johnnie &amp; Danny and Tommy &amp; Gabby picked Japan; Bruno &amp; Sabella haven’t voted.</p>
      <div class="act"><button class="go">Vote for Patagonia</button><span class="tg"><b>With flights</b> / Land only</span></div>
    </div>
  </aside>`;
  return page({ title: 'Cyanotype', defs, fonts: ['Libre+Caslon+Display', 'Libre+Caslon+Text:ital,wght@0,400;0,700;1,400', 'Hanken+Grotesk:wght@400;500;600'], css: `
  :root{--prussian:oklch(0.33 0.11 258);--deep:oklch(0.27 0.1 260);--line:oklch(0.86 0.05 240);--paper:oklch(0.95 0.015 240);--soft:oklch(0.83 0.04 245)}
  body{background:var(--prussian);color:var(--paper);font-family:'Hanken Grotesk',sans-serif}
  .grainl{position:absolute;inset:0;filter:url(#grain);background:#fff;opacity:1;pointer-events:none;mix-blend-mode:soft-light;z-index:5}
  header{position:absolute;left:48px;top:36px;width:820px;display:flex;gap:28px;align-items:baseline}
  h2{font:400 34px/1 'Libre Caslon Display';letter-spacing:-.005em;white-space:nowrap}
  header p{font-size:16px;color:var(--soft);line-height:1.4}
  .map{position:absolute;left:24px;top:100px}
  .grat{fill:none;stroke:var(--line);stroke-width:.5;opacity:.25}
  .land{fill:oklch(0.4 0.1 256);stroke:var(--line);stroke-width:.8}
  .pp{stroke:var(--paper);stroke-width:1.6}
  .sr{fill:none;stroke:var(--paper);stroke-width:1.5}.sd{fill:var(--paper)}
  .sl{fill:var(--paper);font:italic 400 16px 'Libre Caslon Text'}
  .strip{position:absolute;left:48px;top:676px;display:flex;gap:20px;align-items:flex-end}
  .strip figure{width:170px}.strip figcaption{display:flex;justify-content:space-between;font-size:13px;margin-top:6px}.strip figcaption span{color:var(--soft)}
  .more{font:italic 400 16px 'Libre Caslon Text';color:var(--soft);padding-bottom:30px}
  .print{display:block}
  .sheet{position:absolute;right:40px;top:36px;width:460px;background:var(--paper);color:var(--deep);padding:10px;box-shadow:0 24px 50px oklch(0.15 0.08 260 / .55)}
  .print.hero{margin:0 auto}
  .label{padding:18px 18px 16px}
  .no{font-size:13px;color:oklch(0.45 0.08 258)}
  h1{font:400 40px/1.05 'Libre Caslon Display';margin:6px 0 10px;letter-spacing:-.01em}
  .ln{font:400 16px/1.5 'Libre Caslon Text';color:oklch(0.3 0.08 260)}
  table{width:100%;border-collapse:collapse;margin-top:16px;font-size:16px}td{padding:8px 0;border-top:1px solid oklch(0.33 0.11 258 / .3)}td+td{text-align:right;font:700 22px 'Libre Caslon Text';font-variant-numeric:tabular-nums}
  .vt{margin-top:13px;font-size:13px;line-height:1.45;color:oklch(0.38 0.08 258)}.vt b{color:var(--deep);font-weight:600}
  .act{display:flex;align-items:center;gap:13px;margin-top:16px}button{font:600 16px 'Hanken Grotesk';padding:11px 18px;border-radius:999px;border:0;background:var(--deep);color:var(--paper)}.tg{font-size:13px;color:oklch(0.45 0.08 258)}.tg b{color:var(--deep)}
  `, body });
}
