// 04 · Passport — trips as visa stamps
import { page, W, H, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
const inks = ['#1d4fa8', '#a8231d', '#1f7a4a', '#6b2a8f', '#b5651d', '#0f6c7a'];
export default function () {
  const m = flat({ w: 560, h: 300, kind: 'ne', pad: 4 });
  const sel = T(trips, 'mar');
  const pins = trips.map((t, i) => { const [x, y] = m.pt(t); const s = t.id === sel.id; return `<g transform="translate(${x},${y})"><circle r="${s ? 9 : 5}" fill="none" stroke="${inks[i % 6]}" stroke-width="${s ? 2 : 1.4}"/><circle r="1.6" fill="${inks[i % 6]}"/></g>`; }).join('');
  const shapes = ['circle', 'rect', 'oval', 'hex', 'rect', 'circle', 'oval', 'rect', 'hex'];
  const picks = ['tul', 'jap', 'ice', 'gre', 'ken', 'bal', 'swi', 'pat', 'cro'];
  const stamps = picks.map((id, i) => { const t = T(trips, id); const sh = shapes[i]; const c = inks[i % 6]; const rot = [-8, 6, -3, 9, -12, 4, -6, 11, -2][i]; return `<div class="stamp ${sh}" style="--c:${c};transform:rotate(${rot}deg)"><div class="in"><small>${t.code} · ${t.country.split(' ')[0].toUpperCase()}</small><b>${t.name.split(' ')[0].replace(',', '').toUpperCase()}</b><span>${t.nights} NIGHTS · ${k(t.all)}</span></div></div>`; }).join('');
  const body = `
  <div class="desk"></div>
  <div class="book">
    <div class="pg l">
      <div class="hd"><span>REPÚBLICA DEL CREW</span><span>PAGE 06</span></div>
      <h2>Travel Log · Summer 2027</h2>
      <div class="mapbox"><svg width="560" height="300" viewBox="0 0 560 300"><path d="${m.land}" fill="#d9e3d6" stroke="#7d9a88" stroke-width=".6"/>${pins}</svg></div>
      <div class="holders"><div class="hl">HOLDERS · 11</div>${crew.map((c) => `<div class="h"><div class="ph" style="--c:${c.color}">${c.short}</div><div><b>${c.name.toUpperCase()}</b><span>${2 + c.kids} TRAVELLERS${c.kids ? ` · ${c.kids} MINOR${c.kids > 1 ? 'S' : ''}` : ''}</span></div></div>`).join('')}</div>
      <div class="filt"><span>VALID FOR</span><b>$50,000 — $200,000</b><span class="sw"><i class="on">✈ incl. flights</i><i>land only</i></span></div>
      <div class="mrz">P&lt;CRW&lt;&lt;SUMMER&lt;2027&lt;&lt;ELEVEN&lt;TRAVELLERS&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</div>
    </div>
    <div class="spine"></div>
    <div class="pg r">
      <div class="hd"><span>VISAS / VISAS</span><span>PAGE 07</span></div>
      <div class="grid">${stamps}</div>
      <div class="feat">
        <div class="big"><div class="in"><small>ENTRY GRANTED</small><b>MARRAKECH</b><span>& ATLAS MOUNTAINS</span><em>★ RAK ★</em></div></div>
        <div class="info"><div class="t">Marrakech &amp; Atlas</div><p>Take over a 7-room riad in the medina, cooking class, two nights in an Agafay desert camp with camels for the kids.</p>
        <div class="nums"><div><span>LAND</span><b>${k(sel.land)}</b></div><div><span>ALL-IN</span><b>${k(sel.all)}</b></div><div><span>VOTES</span><b>3/4</b></div></div></div>
        <div class="approved">APPROVED</div>
      </div>
    </div>
  </div>`;
  return page({ title: 'Passport', fonts: ['Space+Mono:wght@400;700', 'Oswald:wght@500;700', 'Libre+Caslon+Text:ital@0;1'], css: `
  body{background:#1f2e26;font-family:'Space Mono',monospace;color:#2b2f3a}
  .desk{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#2f4639,#142019)}
  .book{position:absolute;left:60px;top:50px;width:1320px;height:800px;display:flex;filter:drop-shadow(0 30px 40px #0009)}
  .pg{flex:1;padding:34px 40px;background:#f3eee0;position:relative;overflow:hidden}
  .pg::before{content:'';position:absolute;inset:0;background:repeating-radial-gradient(circle at 30% 120%,transparent 0 14px,#8fb3a018 14px 15px),repeating-radial-gradient(circle at 80% -20%,transparent 0 18px,#c7a3b318 18px 19px);pointer-events:none}
  .pg.l{border-radius:14px 0 0 14px}.pg.r{border-radius:0 14px 14px 0}
  .spine{width:6px;background:linear-gradient(90deg,#c9c0a8,#f3eee0,#c9c0a8)}
  .hd{display:flex;justify-content:space-between;font-size:11px;letter-spacing:.2em;color:#7a8a80;position:relative}
  h2{font-family:'Libre Caslon Text';font-style:italic;font-weight:400;font-size:30px;margin:10px 0 14px;color:#1f3d57;position:relative}
  .mapbox{position:relative;border:1px solid #b8c7bb;padding:8px;background:#eef1e4}
  .holders{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px;position:relative}.hl{grid-column:1/-1;font-size:11px;letter-spacing:.2em;color:#7a8a80}
  .h{display:flex;gap:10px;align-items:center}.ph{width:40px;height:50px;background:linear-gradient(#ddd,#bbb);border:1px solid #999;display:grid;place-items:center;font:700 11px Oswald;color:#fff;background:var(--c);filter:grayscale(.6) contrast(.9)}
  .h b{display:block;font-size:11px}.h span{font-size:10px;color:#7a8a80}
  .filt{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:11px;position:relative}.filt span{color:#7a8a80;letter-spacing:.15em}.filt b{font-family:Oswald;font-size:18px;color:#1f3d57}
  .sw{margin-left:auto;display:flex;border:1px solid #1f3d57}.sw i{font-style:normal;padding:5px 9px;letter-spacing:0}.sw .on{background:#1f3d57;color:#f3eee0}
  .mrz{position:absolute;left:40px;right:40px;bottom:26px;font-size:15px;letter-spacing:.24em;color:#3a3f4a;white-space:nowrap;overflow:hidden}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 14px;margin-top:16px;position:relative}
  .stamp{--c:#1d4fa8;height:112px;display:grid;place-items:center;color:var(--c);opacity:.85;mix-blend-mode:multiply}
  .stamp .in{text-align:center;padding:10px 14px;border:2.5px solid var(--c);outline:1px solid var(--c);outline-offset:3px;width:180px;font-family:Oswald}
  .stamp.circle .in,.stamp.oval .in{border-radius:50%;width:150px;height:104px;display:flex;flex-direction:column;justify-content:center}.stamp.oval .in{width:190px;height:92px}
  .stamp.hex .in{border-style:dashed;border-radius:14px;outline-style:solid}
  .stamp small{display:block;font-size:10px;letter-spacing:.12em}.stamp b{display:block;font-size:22px;letter-spacing:.06em;line-height:1.05}.stamp span{font-size:10px;letter-spacing:.08em}
  .feat{position:relative;margin-top:20px;display:flex;gap:22px;align-items:center;padding:18px;border:1px dashed #a8231d66;background:#a8231d08}
  .big{transform:rotate(-7deg);color:#a8231d}.big .in{width:200px;height:200px;border-radius:50%;border:4px double #a8231d;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Oswald;text-align:center}
  .big small{font-size:11px;letter-spacing:.2em}.big b{font-size:32px;letter-spacing:.04em}.big span{font-size:11px;letter-spacing:.1em}.big em{font-style:normal;margin-top:6px;font-size:13px;letter-spacing:.2em}
  .info{flex:1}.info .t{font-family:'Libre Caslon Text';font-size:24px;color:#1f3d57}.info p{font-size:12px;line-height:1.6;margin:8px 0 12px;color:#4a4f5a}
  .nums{display:flex;gap:24px}.nums span{display:block;font-size:10px;letter-spacing:.2em;color:#7a8a80}.nums b{font-family:Oswald;font-size:28px;color:#a8231d}
  .approved{position:absolute;right:24px;bottom:-14px;transform:rotate(12deg);font:700 26px Oswald;letter-spacing:.2em;color:#1f7a4a;border:3px solid #1f7a4a;padding:2px 12px;opacity:.85;mix-blend-mode:multiply}
  `, body });
}
