// 09 · Riso — two-ink risograph zine
import { page, W, H, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
export default function () {
  const m = flat({ w: 1000, h: 560, kind: 'ne', pad: 0 });
  const sel = T(trips, 'gre');
  const [sx, sy] = m.pt(sel);
  const pins = trips.map((t) => { const [x, y] = m.pt(t); const s = t.id === sel.id; return `<g transform="translate(${x},${y})"><circle r="${s ? 16 : 7}" fill="#ff48b0"/>${s ? '<circle r="26" fill="none" stroke="#ff48b0" stroke-width="3"/>' : ''}</g>`; }).join('');
  const cheap = trips.filter((t) => t.all < 100), mid = trips.filter((t) => t.all >= 100 && t.all < 150), big = trips.filter((t) => t.all >= 150);
  const body = `
  <svg width="0" height="0" style="position:absolute"><defs><pattern id="ht" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3.5" cy="3.5" r="2.4" fill="#0078bf"/></pattern><pattern id="ht2" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(75)"><circle cx="2.5" cy="2.5" r="1.3" fill="#ff48b0"/></pattern>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs></svg>
  <div class="paper"></div>
  <svg class="m" width="1000" height="560"><g style="mix-blend-mode:multiply"><path d="${m.land}" fill="url(#ht)" transform="translate(2,-2)"/><path d="${m.land}" fill="none" stroke="#0078bf" stroke-width="2"/></g><g style="mix-blend-mode:multiply" transform="translate(-3,3)">${pins}</g>
  <g style="mix-blend-mode:multiply"><circle cx="${sx}" cy="${sy}" r="140" fill="url(#ht2)" opacity=".7"/></g></svg>
  <h1 class="a">GO</h1><h1 class="b">SOME<br>WHERE</h1><h1 class="c">TO—<br>GETHER</h1>
  <div class="issue">ZINE Nº 01 · CREW OF ELEVEN · SUMMER '27</div>
  <div class="tix">
    <div class="tk sel"><div class="tl"><span>★ PICK OF THE WEEK</span><span>PAS</span></div><h2>PAROS<br>+ NAXOS</h2><div class="tb"><div><small>NIGHTS</small>10</div><div><small>LAND</small>${k(sel.land)}</div><div><small>ALL-IN</small>${k(sel.all)}</div></div><div class="vote">${crew.map((c) => `<span>${c.short}</span>`).join('')}</div></div>
  </div>
  <div class="tiers"><div><b>UNDER $100K</b>${cheap.map((t) => t.code).join(' · ')}</div><div><b>$100–150K</b>${mid.map((t) => t.code).join(' · ')}</div><div><b>$150–200K</b>${big.map((t) => t.code).join(' · ')}</div></div>
  <div class="ctl"><span class="on">✈ + FLIGHTS</span><span>LAND ONLY</span><span class="r">$50K ━━━━━━━ $200K</span></div>
  <div class="grain"></div>`;
  return page({ title: 'Riso', fonts: ['Archivo+Black', 'Space+Grotesk:wght@500;700'], css: `
  body{background:#f3efe4;font-family:'Space Grotesk',sans-serif;color:#0078bf}
  .paper{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 20%,#fbf8f0,#efe9da)}
  .m{position:absolute;left:400px;top:150px}
  h1{position:absolute;font-family:'Archivo Black';font-weight:400;letter-spacing:-.04em;line-height:.82;mix-blend-mode:multiply}
  h1.a{left:36px;top:26px;font-size:250px;color:#ff48b0}
  h1.b{left:42px;top:300px;font-size:120px;color:#0078bf}
  h1.c{left:48px;top:560px;font-size:120px;color:#ff48b0;transform:translate(3px,-2px)}
  .issue{position:absolute;right:40px;top:40px;font-weight:700;font-size:13px;letter-spacing:.1em;border:2px solid #0078bf;padding:8px 12px;mix-blend-mode:multiply}
  .tix{position:absolute;right:46px;top:100px;z-index:4}
  .tk{width:320px;padding:16px 18px;background:#ff48b0;color:#f3efe4;transform:rotate(2deg);box-shadow:6px 6px 0 #0078bf;position:relative;z-index:4;-webkit-mask:radial-gradient(circle 9px at 0 62%,transparent 98%,#000) ,radial-gradient(circle 9px at 100% 62%,transparent 98%,#000);-webkit-mask-composite:source-in;mask-composite:intersect}
  .tl{display:flex;justify-content:space-between;font-weight:700;font-size:12px;letter-spacing:.1em}
  .tk h2{font:400 52px/.9 'Archivo Black';letter-spacing:-.03em;margin:12px 0 14px;color:#f3efe4}
  .tb{display:grid;grid-template-columns:repeat(3,1fr);border-top:2px dashed #f3efe4;padding-top:10px;font:400 24px 'Archivo Black'}.tb small{display:block;font:700 10px 'Space Grotesk';letter-spacing:.12em}
  .vote{display:flex;gap:6px;margin-top:12px}.vote span{border:2px solid #f3efe4;border-radius:99px;padding:2px 8px;font-weight:700;font-size:11px}
  .tiers{position:absolute;left:440px;right:40px;bottom:96px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px;font-size:13px;font-weight:500;line-height:1.5;mix-blend-mode:multiply}.tiers div{border-top:3px solid #0078bf;padding-top:8px}.tiers b{display:block;font:400 18px 'Archivo Black';color:#ff48b0}
  .ctl{position:absolute;left:440px;right:40px;bottom:36px;display:flex;gap:10px;font-weight:700;font-size:13px;letter-spacing:.06em;mix-blend-mode:multiply}.ctl span{border:2px solid #0078bf;padding:8px 14px}.ctl .on{background:#0078bf;color:#f3efe4}.ctl .r{margin-left:auto;border-color:#ff48b0;color:#ff48b0}
  .grain{position:absolute;inset:0;filter:url(#grain);background:#7a6a50;opacity:.18;pointer-events:none}
  `, body });
}
