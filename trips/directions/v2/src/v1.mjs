// v2 · 01 — Photo Constellation
import { page, W, H, spread } from './common2.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k, T, img } from './data2.mjs';
export default function () {
  const MW = 860, MH = 450;
  const m = flat({ w: MW, h: MH, kind: 'ne', pad: 0 });
  const sel = T('kyo');
  const votes = { j: 'kyo', t: 'kyo', g: 'san', b: null };
  const R = 21;
  const pts = spread(trips.map((t) => { const [x, y] = m.pt(t); return { t, x, y }; }), R * 2 + 6).map((o) => ({ ...o, bx: Math.min(MW - 36, Math.max(36, o.bx)) }));
  const defs = `<clipPath id="c" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>`;
  const pins = pts.map(({ t, x, y, bx, by }) => {
    const s = t.id === sel.id, r = s ? 30 : R;
    const moved = Math.hypot(bx - x, by - y) > 3;
    return `<g class="pin${s ? ' sel' : ''}">${moved ? `<line x1="${x}" y1="${y}" x2="${bx}" y2="${by}"/>` : ''}<circle class="dot" cx="${x}" cy="${y}" r="2.5"/>
      <circle class="ring" cx="${bx}" cy="${by}" r="${r + (s ? 4 : 2)}"/>
      <image href="${img(t)}" x="${bx - r}" y="${by - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#c)"/></g>`;
  }).join('');
  // price line
  const X0 = 0, X1 = 860, X = (v) => X0 + (v - 50) / 150 * (X1 - X0);
  const lanes = [];
  const strip = trips.slice().sort((a, b) => a.all - b.all).map((t) => {
    const x = X(t.all); let lane = 0;
    while ((lanes[lane] ?? -99) > x - 30) lane++;
    lanes[lane] = x;
    const s = t.id === sel.id;
    return `<g class="sp${s ? ' sel' : ''}" transform="translate(${x.toFixed(1)},${66 - lane * 31})"><line y1="15" y2="${34 + lane * 31}"/><circle r="${s ? 16 : 14}" class="ring"/>${s ? `<text class="sl" y="-24" text-anchor="middle">${k(t.all)}</text>` : ''}<image href="${img(t)}" x="-13" y="-13" width="26" height="26" preserveAspectRatio="xMidYMid slice" clip-path="url(#c)"/></g>`;
  }).join('');
  const ticks = [50, 100, 150, 200].map((v) => `<text x="${X(v)}" y="124" text-anchor="${v === 50 ? 'start' : v === 200 ? 'end' : 'middle'}">$${v}k</text>`).join('');
  const body = `
  <svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>
  <main class="left">
    <header>
      <div class="mark">Eleven of us</div>
      <p class="intro">Fifteen trips for summer 2027. Johnnie and Danny are hosting, so pick the one that makes you grin.</p>
    </header>
    <svg class="map" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}">
      <path class="grat" d="${m.grat}"/><path class="land" d="${m.land}"/>${pins}
    </svg>
    <section class="price">
      <div class="ph"><h2>Total for all eleven</h2><div class="seg" role="radiogroup"><span class="on">With flights</span><span>Land only</span></div></div>
      <svg width="860" height="132" viewBox="0 0 860 132"><line class="axis" x1="0" x2="860" y1="100" y2="100"/>${strip}${ticks}</svg>
    </section>
    <section class="votes"><h2>Votes so far</h2><ul>${crew.map((c) => { const v = votes[c.id]; return `<li><span class="who">${c.name}${c.kids ? `<small> +${c.kids} kid${c.kids > 1 ? 's' : ''}</small>` : ''}</span>${v ? `<img src="${img(T(v))}" alt=""><span class="pick">${T(v).name}</span>` : '<span class="none">hasn’t picked</span>'}</li>`; }).join('')}</ul></section>
  </main>
  <aside class="hero">
    <img class="ph" src="${img(sel)}" alt="Lantern-lit lane in Higashiyama, Kyoto, with Yasaka pagoda at the end">
    <div class="band">
      <p class="where">${sel.place} · ${sel.nights} nights</p>
      <h1>${sel.name}</h1>
      <p class="line">${sel.line}</p>
      <dl><div><dt>Land only</dt><dd>${k(sel.land)}</dd></div><div><dt>With flights</dt><dd>${k(sel.all)}</dd></div></dl>
      <div class="act"><button class="go">Vote for Japan</button><button class="ghost">Next trip</button><span class="n">2 of 4 households</span></div>
    </div>
  </aside>`;
  const ink = 'oklch(0.27 0.045 222)';
  return page({ title: 'Photo Constellation', fonts: ['Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700'], defs: '', css: `
  :root{--ink:${ink};--land:oklch(0.345 0.05 212);--coast:oklch(0.44 0.05 205);--text:oklch(0.97 0.008 210);--soft:oklch(0.82 0.025 210);--sun:oklch(0.86 0.15 82);--sun-ink:oklch(0.26 0.06 70)}
  body{background:var(--ink);color:var(--text);font-family:'Bricolage Grotesque',sans-serif;font-optical-sizing:auto;-webkit-font-smoothing:antialiased}
  .left{position:absolute;left:44px;top:0;width:860px;height:900px}
  header{display:flex;align-items:baseline;gap:28px;padding-top:34px}
  .mark{font-size:26px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}
  .intro{font-size:15px;line-height:1.45;color:var(--soft);max-width:52ch}
  .map{display:block;margin-top:22px}
  .grat{fill:none;stroke:oklch(0.32 0.045 218);stroke-width:.6}
  .land{fill:var(--land);stroke:var(--coast);stroke-width:.6}
  .pin line{stroke:var(--soft);stroke-width:1;opacity:.6}.pin .dot{fill:var(--text)}
  .pin .ring{fill:var(--ink);stroke:var(--text);stroke-width:2}
  .pin.sel .ring{stroke:var(--sun);stroke-width:3}
  .price{margin-top:8px}
  .ph{display:flex;justify-content:space-between;align-items:center}
  h2{font-size:15px;font-weight:600;letter-spacing:-.005em}
  .seg{display:flex;gap:2px;padding:3px;border-radius:999px;background:oklch(0.32 0.045 218);font-size:13px;font-weight:500}
  .seg span{padding:6px 14px;border-radius:999px;color:var(--soft)}.seg .on{background:var(--text);color:var(--ink)}
  .price svg{margin-top:6px;overflow:visible}
  .axis{stroke:var(--coast);stroke-width:1}
  .sp line{stroke:var(--coast);stroke-width:1}.sp .ring{fill:var(--ink);stroke:var(--soft);stroke-width:1.5}.sp.sel .ring{stroke:var(--sun);stroke-width:3}
  .price text{fill:var(--soft);font-size:12px;font-weight:500;font-variant-numeric:tabular-nums}.price text.sl{fill:var(--sun);font-size:13px;font-weight:600}
  .votes{margin-top:14px}
  .votes ul{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:10px}
  .votes li{display:grid;grid-template-columns:22px 1fr;column-gap:8px;row-gap:4px;align-items:center;font-size:13.5px}
  .who{grid-column:1/-1;font-weight:600}.who small{font-weight:400;color:var(--soft);font-size:12.5px}
  .votes img{width:22px;height:22px;border-radius:50%;object-fit:cover;outline:1.5px solid var(--text)}
  .pick{color:var(--soft)}.none{grid-column:1/-1;color:var(--soft);font-style:italic}
  .hero{position:absolute;right:0;top:0;width:492px;height:900px;background:#000}
  .hero .ph{width:100%;height:100%;object-fit:cover}
  .band{position:absolute;left:0;right:0;bottom:0;padding:30px 36px 34px;background:var(--ink)}
  .where{font-size:15px;color:var(--soft)}
  h1{font-size:84px;line-height:.95;font-weight:700;letter-spacing:-.035em;margin:6px 0 14px}
  .line{font-size:17px;line-height:1.45;max-width:36ch}
  dl{display:grid;grid-template-columns:1fr 1fr;margin-top:22px;border-top:1px solid var(--coast)}
  dl div{padding-top:12px}dt{font-size:13px;color:var(--soft)}dd{font-size:34px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .act{display:flex;align-items:center;gap:10px;margin-top:22px}
  button{font:600 15px 'Bricolage Grotesque';border-radius:999px;padding:12px 20px;border:0;cursor:pointer}
  .go{background:var(--sun);color:var(--sun-ink)}.ghost{background:none;color:var(--text);box-shadow:inset 0 0 0 1.5px var(--coast)}
  .n{margin-left:auto;font-size:13px;color:var(--soft)}
  `, body });
}
