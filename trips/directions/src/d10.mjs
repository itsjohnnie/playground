// 10 · Swiss Dots — dot-matrix map + budget strip chart
import { page, W, H, T } from './common.mjs';
import { flat, dots } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
export default function () {
  const MW = 1040, MH = 500;
  const m = flat({ w: MW, h: MH, kind: 'ne', pad: 0 });
  const pts = dots(m, 8)(MW, MH);
  const sel = T(trips, 'cpt');
  const pins = trips.map((t) => { const [x, y] = m.pt(t); const s = t.id === sel.id; const r = 3 + (t.all - 50) / 150 * 9; return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${s ? '#ff2d20' : '#111'}" ${s ? '' : 'fill-opacity=".85"'}/>${s ? `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="#ff2d20" stroke-width="1.5"/>` : ''}`; }).join('') + ['jap','ken','ama','pat','tul','ice','haw'].map((id)=>{const t=T(trips,id);const [x,y]=m.pt(t);const r=3+(t.all-50)/150*9;return `<text x="${x+r+5}" y="${y+4}" font-size="11" fill="#111" font-weight="500">${t.name.split(' ')[0].replace('Masai','Masai Mara')} ${k(t.all)}</text>`}).join('') + (()=>{const [x,y]=m.pt(sel);return `<text x="${x+22}" y="${y+4}" font-size="12" fill="#ff2d20" font-weight="600">Cape Town ${k(sel.all)}</text>`})();
  const X = (v) => 40 + (v - 50) / 150 * 1280;
  const sorted = trips.slice().sort((a, b) => a.all - b.all);
  const strip = sorted.map((t, i) => { const s = t.id === sel.id; const y = 10 + (i % 6) * 12.5; return `<g><line x1="${X(t.land)}" x2="${X(t.all)}" y1="${y}" y2="${y}" stroke="${s ? '#ff2d20' : '#111'}" stroke-width="${s ? 2.5 : 1.2}"/><circle cx="${X(t.land)}" cy="${y}" r="3.5" fill="#fff" stroke="${s ? '#ff2d20' : '#111'}" stroke-width="1.5"/><circle cx="${X(t.all)}" cy="${y}" r="3.5" fill="${s ? '#ff2d20' : '#111'}"/><text x="${X(t.all) + 7}" y="${y + 3.5}" paint-order="stroke" stroke="#fff" stroke-width="3" font-size="10" font-weight="${s ? 600 : 400}" fill="${s ? '#ff2d20' : '#555'}">${t.code}</text></g>`; }).join('');
  const ticks = [50, 75, 100, 125, 150, 175, 200].map((v) => `<line x1="${X(v)}" x2="${X(v)}" y1="0" y2="82" stroke="#e5e5e5"/><text x="${X(v)}" y="98" text-anchor="middle" font-size="11" fill="#111">$${v}k</text>`).join('');
  const body = `
  <div class="top"><div class="wm">Crew<br>Trips<br>2027</div>
  <div class="stat"><b>18</b><span>Destinations</span></div><div class="stat"><b>11</b><span>Travellers<br>8 adults · 3 kids</span></div><div class="stat"><b>4</b><span>Households<br>one host</span></div><div class="stat"><b>$50–200k</b><span>Total budget<br>flights in / out</span></div></div>
  <svg class="map" width="${MW}" height="${MH}"><g fill="#d4d4d4">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1"/>`).join('')}</g>${pins}</svg>
  <aside class="det"><div class="n">11</div><div class="lab">Selected</div><h2>Cape Town &amp; Winelands</h2><div class="cty">South Africa · 10 nights</div>
  <table><tr><td>Land only</td><td>${k(sel.land)}</td></tr><tr><td>Flights × 11</td><td>+$53k</td></tr><tr class="t"><td>All-in</td><td>${k(sel.all)}</td></tr><tr><td>Per household</td><td>$36k</td></tr></table>
  <div class="vt">${crew.map((c, i) => `<div><span>${c.name}</span><i class="${i < 2 ? 'y' : i === 2 ? 'no' : ''}">${i < 2 ? 'Yes' : i === 2 ? 'No' : '—'}</i></div>`).join('')}</div></aside>
  <div class="strip"><div class="sl"><span>Budget scale</span><span><i class="o"></i>Land only <i class="f"></i>With flights</span></div><svg width="1360" height="104">${ticks}${strip}</svg></div>`;
  return page({ title: 'Swiss Dots', fonts: ['Inter+Tight:wght@400;500;600;700'], css: `
  body{background:#fff;color:#111;font-family:'Inter Tight',sans-serif}
  .top{position:absolute;left:40px;right:40px;top:32px;display:grid;grid-template-columns:2fr 1fr 1fr 1fr 1.4fr;border-top:3px solid #111;padding-top:12px}
  .wm{font-weight:700;font-size:22px;line-height:1}.stat b{display:block;font-weight:600;font-size:40px;letter-spacing:-.03em;line-height:1}.stat span{display:block;font-size:12px;color:#666;margin-top:6px;line-height:1.35}
  .map{position:absolute;left:30px;top:170px}
  .det{position:absolute;right:40px;top:170px;width:300px;border-top:3px solid #ff2d20;padding-top:10px}
  .n{font-weight:700;font-size:96px;line-height:.9;letter-spacing:-.05em;color:#ff2d20}.lab{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:#666;margin-top:8px}
  .det h2{font-weight:600;font-size:28px;letter-spacing:-.02em;line-height:1.05;margin-top:4px}.cty{font-size:13px;color:#666;margin-top:4px}
  table{width:100%;border-collapse:collapse;margin-top:16px;font-size:14px}td{padding:7px 0;border-bottom:1px solid #e5e5e5}td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:500}tr.t td{font-weight:700;border-bottom:2px solid #111;font-size:16px}
  .vt{margin-top:16px;font-size:13px}.vt div{display:flex;justify-content:space-between;padding:5px 0}.vt i{font-style:normal;font-weight:600;color:#999}.vt .y{color:#111}.vt .no{color:#ff2d20}
  .strip{position:absolute;left:40px;right:40px;bottom:26px;border-top:1px solid #111;padding-top:8px}.sl{display:flex;justify-content:space-between;font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:#666;margin-bottom:4px}
  .sl i{display:inline-block;width:8px;height:8px;border-radius:50%;margin:0 6px 0 14px}.sl .o{border:1.5px solid #111}.sl .f{background:#111}
  .strip svg{margin-left:-40px}
  `, body });
}
