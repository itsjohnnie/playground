// 03 · Night Globe — cinematic 3D globe, glass cards
import { page, W, H, T } from './common.mjs';
import { globe } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
export default function () {
  const g = globe({ r: 380, cx: 860, cy: 470, rotate: [-8, -22] });
  const sel = T(trips, 'ama');
  const vis = trips.filter(g.visible);
  const [sx, sy] = g.pt(sel);
  const pins = vis.map((t) => { const [x, y] = g.pt(t); const s = t.id === sel.id; return `<g transform="translate(${x},${y})">${s ? '<circle r="26" fill="url(#halo)"/><circle r="12" fill="none" stroke="#ffe7b3" stroke-width="1"/>' : '<circle r="10" fill="url(#halo)" opacity=".7"/>'}<circle r="${s ? 5 : 3.2}" fill="#ffe7b3"/></g>`; }).join('');
  const labels = ['ice', 'tul', 'pat', 'cpt', 'ken', 'mar'].map((id) => T(trips, id)).filter(g.visible).map((t) => { const [x, y] = g.pt(t); return `<g transform="translate(${x + 10},${y + 4})"><text font-size="12" fill="#cfd8ff" font-family="Inter" opacity=".8">${t.name.split(' ')[0]} <tspan fill="#ffe7b3">${k(t.all)}</tspan></text></g>`; }).join('');
  const hist = Array.from({ length: 15 }, (_, i) => trips.filter((t) => t.all >= 50 + i * 10 && t.all < 60 + i * 10).length);
  const body = `
  <div class="stars"></div>
  <svg class="g" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs><radialGradient id="sea" cx="40%" cy="35%"><stop offset="0" stop-color="#1a2b5c"/><stop offset=".7" stop-color="#0b1330"/><stop offset="1" stop-color="#050916"/></radialGradient>
    <radialGradient id="atm" cx="50%" cy="50%" r="50%"><stop offset=".86" stop-color="#4a7dff" stop-opacity="0"/><stop offset=".93" stop-color="#4a7dff" stop-opacity=".35"/><stop offset="1" stop-color="#4a7dff" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="shade" cx="30%" cy="25%" r="80%"><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></radialGradient></defs>
    <circle cx="860" cy="470" r="440" fill="url(#atm)"/>
    <path d="${g.sphere}" fill="url(#sea)"/>
    <path d="${g.grat}" fill="none" stroke="#3a5bb0" stroke-opacity=".18" stroke-width=".6"/>
    <path d="${g.land}" fill="#23345f" stroke="#5f7fd6" stroke-opacity=".5" stroke-width=".6"/>
    <path d="${g.sphere}" fill="url(#shade)"/>
    ${pins}${labels}
    <path d="M${sx},${sy} L${sx + 70},${sy - 110} L${sx + 150},${sy - 110}" fill="none" stroke="#ffe7b3" stroke-opacity=".6"/>
  </svg>
  <div class="brand">CREW<span>/</span>11</div>
  <div class="hero"><div class="eyebrow">Summer 2027 · 8 adults · 3 kids</div><h1>Where to,<br><em>crew?</em></h1><p>Spin the globe. Every light is a trip you can afford — ${trips.length} of them, from $54k to $199k for all eleven of us.</p></div>
  <div class="card" style="left:${sx + 160}px;top:${sy - 200}px"><div class="img"></div><div class="c"><div class="row"><span class="tag">Italy · 9 nights</span><span class="heart">♥ 3</span></div><h3>Amalfi Coast</h3><p>Cliffside villa in Praiano with a pool, a boat for Capri day, nonna cooking class for the kids.</p><div class="pr"><div><span>Land</span><b>${k(sel.land)}</b></div><div><span>With flights</span><b>${k(sel.all)}</b></div><button>Open trip →</button></div></div></div>
  <div class="dock">
    <div class="hist"><div class="hl"><span>Budget · all-in</span><span class="v">$50k — $200k</span></div><div class="bars">${hist.map((n) => `<i style="height:${6 + n * 14}px"></i>`).join('')}</div><div class="rng"><b></b><b style="left:100%"></b></div><div class="ax"><span>$50k</span><span>$125k</span><span>$200k</span></div></div>
    <div class="seg"><span class="on">With flights</span><span>Land only</span></div>
    <div class="who">${crew.map((c) => `<span style="background:${c.color}">${c.short}</span>`).join('')}<em>4 households online</em></div>
  </div>
  <div class="hint">⟲ drag to spin · scroll to zoom</div>`;
  return page({ title: 'Night Globe', fonts: ['Instrument+Serif:ital@0;1', 'Inter:wght@400;500;600'], css: `
  body{background:radial-gradient(ellipse at 60% 50%,#0b1230 0%,#03050c 70%);color:#e8ecff;font-family:Inter,sans-serif}
  .stars{position:absolute;inset:0;background-image:radial-gradient(1px 1px at 10% 20%,#fff8,transparent),radial-gradient(1px 1px at 30% 80%,#fff6,transparent),radial-gradient(1px 1px at 70% 10%,#fff7,transparent),radial-gradient(1.5px 1.5px at 90% 60%,#fff8,transparent),radial-gradient(1px 1px at 50% 50%,#fff5,transparent),radial-gradient(1px 1px at 20% 60%,#fff6,transparent),radial-gradient(1px 1px at 85% 90%,#fff6,transparent);background-size:400px 300px}
  .g{position:absolute;inset:0}
  .brand{position:absolute;left:48px;top:36px;font-weight:600;letter-spacing:.2em;font-size:13px}.brand span{color:#ffcf7a;margin:0 4px}
  .hero{position:absolute;left:48px;top:170px;width:380px}
  .eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#8ea2e0}
  h1{font-family:'Instrument Serif';font-weight:400;font-size:104px;line-height:.92;margin:18px 0 22px;letter-spacing:-.02em}h1 em{color:#ffcf7a}
  .hero p{color:#aab6dd;font-size:16px;line-height:1.55}
  .card{position:absolute;width:330px;border-radius:20px;background:#121a3acc;backdrop-filter:blur(18px);border:1px solid #ffffff1f;overflow:hidden;box-shadow:0 30px 60px #0008}
  .img{height:120px;background:linear-gradient(180deg,#ffb37a 0%,#ff7f6e 40%,#2b4fa3 41%,#1c3577 100%);position:relative}
  .img::after{content:'';position:absolute;left:40px;bottom:30px;width:180px;height:60px;background:#5a3b4e;clip-path:polygon(0 100%,20% 30%,35% 50%,55% 0,80% 40%,100% 100%)}
  .c{padding:16px 18px 18px}.row{display:flex;justify-content:space-between;font-size:12px;color:#8ea2e0}.heart{color:#ff8a8a}
  .card h3{font-family:'Instrument Serif';font-weight:400;font-size:34px;margin:4px 0 6px}.card p{font-size:13px;color:#aab6dd;line-height:1.5}
  .pr{display:flex;gap:18px;align-items:end;margin-top:14px}.pr span{display:block;font-size:11px;color:#8ea2e0}.pr b{font-size:20px;font-weight:600}
  .pr button{margin-left:auto;border:0;border-radius:99px;background:#ffcf7a;color:#1b1406;font:600 13px Inter;padding:10px 14px}
  .dock{position:absolute;left:48px;bottom:40px;display:flex;gap:16px;align-items:end}
  .hist{width:340px;padding:16px 18px;border-radius:18px;background:#0e1531cc;border:1px solid #ffffff14;backdrop-filter:blur(10px)}
  .hl{display:flex;justify-content:space-between;font-size:12px;color:#8ea2e0}.hl .v{color:#ffcf7a}
  .bars{display:flex;align-items:end;gap:4px;height:64px;margin-top:10px}.bars i{flex:1;background:linear-gradient(#ffcf7a,#ff9a5c);border-radius:3px 3px 0 0;opacity:.85}
  .rng{position:relative;height:3px;background:#ffcf7a;margin-top:2px}.rng b{position:absolute;top:-7px;left:0;width:16px;height:16px;border-radius:50%;background:#fff;transform:translateX(-50%);box-shadow:0 2px 6px #0008}
  .ax{display:flex;justify-content:space-between;font-size:11px;color:#6d7fb8;margin-top:10px}
  .seg{display:flex;padding:4px;border-radius:99px;background:#0e1531cc;border:1px solid #ffffff14;font-size:13px}.seg span{padding:9px 14px;border-radius:99px;color:#8ea2e0}.seg .on{background:#ffffff1a;color:#fff}
  .who{display:flex;align-items:center;padding:6px 14px 6px 6px;border-radius:99px;background:#0e1531cc;border:1px solid #ffffff14}.who span{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:9px;letter-spacing:-.02em;font-weight:600;margin-right:-8px;border:2px solid #0e1531}.who em{font-style:normal;font-size:12px;color:#8ea2e0;margin-left:18px}
  .hint{position:absolute;right:48px;bottom:44px;font-size:12px;color:#6d7fb8;letter-spacing:.06em}
  `, body });
}
