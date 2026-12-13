// 01 · Departures — split-flap airport board
import { page, W, H, lift, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
const flap = (s, n, cls = '') => [...String(s).toUpperCase().padEnd(n, ' ').slice(0, n)].map((c) => `<i class="f ${cls}">${c === ' ' ? '&nbsp;' : c}</i>`).join('');
export default function () {
  const m = flat({ w: 740, h: 380, kind: 'eq', pad: 6 });
  const sel = T(trips, 'jap');
  const rows = trips.slice().sort((a, b) => a.all - b.all).filter((t) => !['gua','alg','ama'].includes(t.id)).slice(0, 13);
  const status = (t) => t.id === 'jap' ? ['BOARDING', 'go'] : t.all > 190 ? ['OVER CAP', 'no'] : t.land < 70 ? ['ON TIME', 'ok'] : ['VOTING', 'mid'];
  const pins = trips.map((t) => { const [x, y] = m.pt(t); const s = t.id === sel.id; return `<g transform="translate(${x},${y})"><rect x="-4" y="-4" width="8" height="8" fill="${s ? '#ffd02e' : '#ffd02e88'}"/>${s ? '<rect x="-11" y="-11" width="22" height="22" fill="none" stroke="#ffd02e" stroke-width="1.5"/>' : ''}</g>`; }).join('');
  const [sx, sy] = m.pt(sel);
  const body = `
  <header><div class="logo">${flap('CREW', 4, 'y')}<span class="sep">·</span>${flap('11', 2, 'y')}</div><div class="title">${flap('DEPARTURES 2027', 15)}</div><div class="clock">${flap('JUL 04', 6, 'y')}</div></header>
  <main>
    <section class="map">
      <div class="lbl">ROUTE MAP · 18 DESTINATIONS</div>
      <svg width="740" height="380" viewBox="0 0 740 380"><path d="${m.grat}" fill="none" stroke="#1c1c1c"/><path d="${m.land}" fill="#1b1b1b" stroke="#2e2e2e" stroke-width=".8"/>
      ${pins}
      <g transform="translate(${sx - 150},${sy - 74})"><rect width="150" height="46" fill="#0b0b0b" stroke="#ffd02e"/><text x="10" y="19" fill="#ffd02e" font-size="12" font-family="JetBrains Mono" font-weight="700">TYO · GATE 09</text><text x="10" y="36" fill="#bbb" font-size="11" font-family="JetBrains Mono">${k(sel.all)} ALL-IN · 12N</text></g>
      </svg>
      <div class="now"><div class="nl">NOW BOARDING · GATE 09</div><div class="nb">${flap('TOKYO - KYOTO', 13, 'y')}</div>
        <div class="ng"><div><span>NIGHTS</span><b>12</b></div><div><span>LAND ONLY</span><b>${k(sel.land)}</b></div><div><span>WITH FLIGHTS</span><b>${k(sel.all)}</b></div><div><span>PER HOUSEHOLD</span><b>~$46K</b></div></div>
        <div class="nv">RYOKAN IN HAKONE · BULLET TRAIN · NARA DEER · TEAMLAB WITH THE KIDS</div></div>
      <div class="filters">
        <div class="f1"><span>BUDGET</span><div class="rail"><div class="fill"></div><b style="left:0"></b><b style="left:100%"></b></div><span class="y">$50K — $200K</span></div>
        <div class="tog"><span class="on">✈ FLIGHTS IN</span><span>LAND ONLY</span></div>
      </div>
    </section>
    <section class="board">
      <div class="th"><span style="width:70px">CODE</span><span style="width:300px">DESTINATION</span><span style="width:46px">NTS</span><span style="width:96px">ALL-IN</span><span>STATUS</span></div>
      ${rows.map((t) => { const [st, c] = status(t); return `<div class="row ${t.id === sel.id ? 'sel' : ''}"><span>${flap(t.code, 3, 'y')}</span><span>${flap(t.name.replace('→', '-').replace('&', '+'), 15)}</span><span>${flap(String(t.nights).padStart(2, '0'), 2)}</span><span>${flap(('$' + t.all + 'K').padStart(5,' '), 5, 'y')}</span><span class="st ${c}">${st}</span></div>`; }).join('')}
      <div class="crew">${crew.map((c) => `<div><i class="dot" style="background:${c.color}"></i>${c.name.toUpperCase()}${c.kids ? ` <em>+${c.kids} KID${c.kids > 1 ? 'S' : ''}</em>` : ''}<span class="ok">✓ VOTED</span></div>`).join('')}</div>
    </section>
  </main>`;
  return page({ title: 'Departures', fonts: ['JetBrains+Mono:wght@400;700;800'], css: `
  body{background:#070707;color:#ddd;font-family:'JetBrains Mono',monospace}
  header{display:flex;align-items:center;justify-content:space-between;padding:26px 40px;border-bottom:1px solid #1d1d1d}
  .f{display:inline-flex;align-items:center;justify-content:center;width:26px;height:36px;margin-right:3px;background:linear-gradient(#232323 0 49%,#000 49% 51%,#1a1a1a 51%);border-radius:3px;font-style:normal;font-weight:800;font-size:22px;color:#f2f2f2;box-shadow:inset 0 1px 0 #333}
  .f.y{color:#ffd02e}
  .sep{color:#555;margin:0 8px}
  main{display:grid;grid-template-columns:800px 1fr;gap:0;height:${H - 89}px}
  .map{padding:24px 20px 20px 40px;border-right:1px solid #1d1d1d;position:relative}
  .lbl,.th{font-size:11px;letter-spacing:.14em;color:#777}
  .lbl{margin-bottom:10px}
  .filters{display:flex;gap:28px;align-items:center;margin-top:14px;font-size:12px;letter-spacing:.1em}
  .f1{display:flex;align-items:center;gap:14px;color:#888}.y{color:#ffd02e}
  .rail{position:relative;width:260px;height:4px;background:#222}.fill{position:absolute;inset:0;background:#ffd02e}.rail b{position:absolute;top:-6px;width:4px;height:16px;background:#fff;transform:translateX(-2px)}
  .tog{display:flex;border:1px solid #333}.tog span{padding:8px 12px;color:#777}.tog .on{background:#ffd02e;color:#000;font-weight:700}
  .now{margin-top:18px;border:1px solid #2a2a2a;padding:18px 20px;background:#0c0c0c}.nl{font-size:11px;letter-spacing:.16em;color:#ffd02e;margin-bottom:10px}.ng{display:grid;grid-template-columns:repeat(4,1fr);margin-top:14px;border-top:1px solid #222;padding-top:12px}.ng span{display:block;font-size:10px;letter-spacing:.14em;color:#666}.ng b{font-size:20px;color:#f2f2f2}.nv{margin-top:12px;font-size:11px;letter-spacing:.08em;color:#888}
  .board{padding:24px 30px}
  .th{display:flex;padding:0 0 10px;border-bottom:1px solid #222}.th span{display:inline-block}
  .row{display:flex;align-items:center;gap:0;padding:6px 0;border-bottom:1px solid #141414}
  .row .f{width:15px;height:24px;font-size:13px;margin-right:2px}
  .row>span{white-space:nowrap}.row>span:nth-child(1){width:70px}.row>span:nth-child(2){width:300px}.row>span:nth-child(3){width:46px}.row>span:nth-child(4){width:100px}
  .row.sel{background:#ffd02e14;outline:1px solid #ffd02e55;outline-offset:2px}
  .st{font-size:12px;font-weight:700;letter-spacing:.08em}.st.ok{color:#4ade80}.st.mid{color:#aaa}.st.no{color:#ff5252}.st.go{color:#000;background:#ffd02e;padding:4px 7px;animation:b 1s infinite}
  .crew{margin-top:22px;display:grid;grid-template-columns:1fr 1fr;gap:10px 18px;font-size:11px;letter-spacing:.06em;color:#bbb}
  .crew div{display:flex;align-items:center;gap:8px;padding:10px;border:1px solid #1d1d1d}.crew em{color:#777;font-style:normal}.crew .ok{margin-left:auto;color:#4ade80}
  .dot{width:8px;height:8px;border-radius:50%;display:inline-block}
  `, body });
}
