// v2 · 02 — Duotone Posters: every trip is a two-ink travel poster
import { page, W, H } from './common2.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k, T, img } from './data2.mjs';
// two inks per poster: [shadow, light] in sRGB 0..1 for the SVG duotone filter + CSS oklch for type
const inks = {
  mar: ['#2e0b07', '#d98a52', 'oklch(0.9 0.08 70)'], san: ['#0a1f45', '#9fbcf0', 'oklch(0.95 0.03 255)'], kyo: ['#2a0816', '#e48c7c', 'oklch(0.84 0.09 30)'],
  ken: ['#221004', '#e3a54e', 'oklch(0.87 0.12 75)'], ice: ['#082420', '#86d1b1', 'oklch(0.93 0.06 165)'], pat: ['#101a31', '#9db6d6', 'oklch(0.92 0.03 245)'],
  mal: ['#002e37', '#6fd3cc', 'oklch(0.91 0.08 185)'],
};
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3));
const filt = (id) => { const [a, b] = inks[id].map(hex); return `<filter id="d-${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${a[0]} ${b[0]}"/><feFuncG type="table" tableValues="${a[1]} ${b[1]}"/><feFuncB type="table" tableValues="${a[2]} ${b[2]}"/></feComponentTransfer></filter>`; };
export default function () {
  const sel = T('mar');
  const m = flat({ w: 560, h: 290, kind: 'ne', pad: 0 });
  const row = ['mar', 'ice', 'san', 'pat', 'kyo', 'ken', 'mal'];
  const posters = row.map((id, i) => {
    const t = T(id); const s = id === sel.id; const [, light, ty] = inks[id]; const dark = inks[id][0];
    return `<figure class="po${s ? ' sel' : ''}" style="--bg:${dark};--ty:${ty}">
      <svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice"><image href="${img(t)}" width="200" height="280" preserveAspectRatio="xMidYMid slice" filter="url(#d-${id})"/></svg>
      <figcaption><span class="pn">${t.name}</span><span class="pp">${k(t.all)}</span></figcaption></figure>`;
  }).join('');
  const pins = trips.map((t) => { let [x, y] = m.pt(t); x = Math.max(6, x); const s = t.id === sel.id; return `<circle cx="${x}" cy="${y}" r="${s ? 7 : 3.5}" class="${s ? 's' : ''}"/>`; }).join('');
  const [sx, sy] = m.pt(sel);
  const defs = `<svg width="0" height="0" style="position:absolute"><defs>${Object.keys(inks).map(filt).join('')}</defs></svg>`;
  const body = `
  <section class="big">
    <svg class="bp" viewBox="0 0 760 900" preserveAspectRatio="xMidYMid slice"><image href="${img(sel)}" width="760" height="900" preserveAspectRatio="xMidYMid slice" filter="url(#d-mar)"/></svg>
    <div class="bt">
      <p class="kick">Morocco · eight nights</p>
      <h1>Marrakech</h1>
      <p class="sub">A seven-room riad all to ourselves, then two nights under desert stars.</p>
    </div>
    <div class="cost"><div><span>Land only</span><b>${k(sel.land)}</b></div><div><span>With flights, eleven of us</span><b>${k(sel.all)}</b></div></div>
  </section>
  <section class="side">
    <header><div class="mark">Eleven of us<span>Summer 2027</span></div><div class="seg"><span class="on">With flights</span><span>Land only</span></div></header>
    <div class="mapw"><svg width="560" height="290" viewBox="0 0 560 290"><path class="land" d="${m.land}"/><g class="pins">${pins}</g><text x="${sx + 12}" y="${sy + 4}" class="lab">Marrakech</text></svg></div>
    <div class="range"><span>$50k</span><div class="r"><i></i></div><span>$200k</span><em>15 trips fit</em></div>
    <div class="votes">${crew.map((c, i) => `<div><b>${c.name}</b><span>${['Marrakech', 'Japan', 'Marrakech', '—'][i]}</span></div>`).join('')}</div>
  </section>
  <section class="rail"><div class="rh"><h2>More posters</h2><span>Sorted by what’s cheapest</span></div><div class="row">${posters}</div></section>`;
  return page({ title: 'Duotone Posters', defs, fonts: ['Big+Shoulders+Display:wght@700;800;900', 'Familjen+Grotesk:wght@400;500;600;700'], css: `
  :root{--clay:oklch(0.43 0.13 35);--clay-d:oklch(0.27 0.08 32);--sand-t:oklch(0.9 0.08 70);--ink:oklch(0.2 0.03 40);--off:oklch(0.97 0.005 60)}
  body{background:var(--off);color:var(--ink);font-family:'Familjen Grotesk',sans-serif}
  .big{position:absolute;left:0;top:0;width:760px;height:900px;background:#2e0b07;overflow:hidden}
  .bp{position:absolute;inset:0;width:100%;height:100%}.big::after{content:'';position:absolute;left:0;right:0;bottom:140px;height:420px;background:linear-gradient(to top,#2e0b07 0%,#2e0b07cc 35%,#2e0b0700 100%)}.bt{z-index:1}
  .bt{position:absolute;left:48px;bottom:170px;color:var(--sand-t)}
  .kick{font-size:16px;font-weight:600}
  h1{font:900 96px/.9 'Big Shoulders Display';letter-spacing:0;text-transform:uppercase;margin-top:6px;color:var(--sand-t)}
  .sub{font-size:21px;line-height:1.4;max-width:30ch;margin-top:12px;font-weight:500}
  .cost{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:1fr 1.3fr;background:#2e0b07;color:var(--sand-t)}
  .cost div{padding:22px 48px 28px}.cost div+div{border-left:1px solid oklch(0.86 0.11 65 / .3)}
  .cost span{font-size:13px;font-weight:500}.cost b{display:block;font:800 64px/1 'Big Shoulders Display';margin-top:6px;font-variant-numeric:tabular-nums}
  .side{position:absolute;left:800px;top:40px;width:600px}
  header{display:flex;justify-content:space-between;align-items:center}
  .mark{font:800 30px/1 'Big Shoulders Display';text-transform:uppercase}.mark span{display:block;font:500 13px 'Familjen Grotesk';text-transform:none;color:oklch(0.45 0.03 40);margin-top:4px}
  .seg{display:flex;border:1.5px solid var(--ink);border-radius:999px;font-size:13px;font-weight:600;overflow:hidden}.seg span{padding:8px 16px}.seg .on{background:var(--ink);color:var(--off)}
  .mapw{margin-top:26px;padding:4px 0}
  .land{fill:oklch(0.9 0.02 60)}
  .pins circle{fill:var(--ink)}.pins .s{fill:var(--clay);stroke:var(--off);stroke-width:2}
  .lab{font:800 18px 'Big Shoulders Display';text-transform:uppercase;fill:var(--clay)}
  .range{display:flex;align-items:center;gap:12px;margin-top:18px;font-size:13px;font-weight:600}.r{flex:1;height:4px;background:var(--ink);border-radius:2px;position:relative}.r::before,.r::after{content:'';position:absolute;top:-8px;width:20px;height:20px;border-radius:50%;background:var(--off);border:2px solid var(--ink)}.r::before{left:-10px}.r::after{right:-10px}.range em{font-style:normal;color:oklch(0.45 0.03 40);font-weight:500;margin-left:6px}
  .votes{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:22px;padding-top:16px;border-top:1.5px solid var(--ink);font-size:13px}.votes b{display:block;font-weight:600}.votes span{font:800 22px 'Big Shoulders Display';text-transform:uppercase;color:var(--clay)}
  .rail{position:absolute;left:800px;right:0;bottom:36px}
  .rh{display:flex;align-items:baseline;gap:13px;margin-bottom:12px}h2{font:800 22px 'Big Shoulders Display';text-transform:uppercase}.rh span{font-size:13px;color:oklch(0.45 0.03 40)}
  .row{display:flex;gap:12px;overflow:hidden;padding:6px 0 6px 6px;margin-left:-6px}
  .po{flex:none;width:128px;height:224px;position:relative;background:var(--bg);overflow:hidden}
  .po svg{position:absolute;inset:0;width:100%;height:100%}
  .po figcaption{position:absolute;left:0;right:0;bottom:0;padding:10px 10px 10px;background:var(--bg);color:var(--ty)}
  .pn{display:block;font:800 22px/1 'Big Shoulders Display';text-transform:uppercase}.pp{font-size:13px;font-weight:600}
  .po.sel{outline:3px solid var(--clay);outline-offset:3px}
  `, body });
}
