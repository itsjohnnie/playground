// 02 · Explorer's Atlas — parchment, wax seals, field journal
import { page, W, H, lift, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
export default function () {
  const m = flat({ w: 980, h: 760, kind: 'patterson', pad: 30, detail: true });
  const sel = T(trips, 'pat');
  const pins = trips.map((t, i) => { const [x, y] = m.pt(t); const s = t.id === sel.id; const r = s ? 15 : 10; return `<g transform="translate(${x},${y})"><circle r="${r + 2}" fill="#5c1010" opacity=".35" cy="2"/><path d="M0,${-r} ${[...Array(12)].map((_, j) => { const a = (j / 12) * Math.PI * 2; const rr = j % 2 ? r : r * 0.88; return `L${(Math.sin(a) * rr).toFixed(1)},${(-Math.cos(a) * rr).toFixed(1)}`; }).join(' ')}Z" fill="${s ? '#9e1b1b' : '#8a2323'}"/><circle r="${r * 0.62}" fill="none" stroke="#c9504a" stroke-width="1"/><text y="${s ? 5 : 3.5}" text-anchor="middle" font-family="IM Fell English SC" font-size="${s ? 14 : 10}" fill="#f3d9c2">${i + 1}</text></g>`; }).join('');
  const [sx, sy] = m.pt(sel);
  const body = `
  <svg width="0" height="0" style="position:absolute"><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .18  0 0 0 .16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="rough"><feTurbulence baseFrequency=".04" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3"/></filter>
  <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><line y2="6" stroke="#8a6a3e" stroke-width=".5" opacity=".35"/></pattern></svg>
  <div class="sheet">
    <svg class="map" width="980" height="760" viewBox="0 0 980 760">
      <rect width="980" height="760" fill="url(#hatch)" opacity=".7"/>
      <path d="${m.grat}" fill="none" stroke="#7a5b34" stroke-width=".5" stroke-dasharray="2 3" opacity=".6"/>
      <path d="${m.land}" fill="none" stroke="#7a5b34" stroke-width="7" opacity=".12"/>
      <path d="${m.land}" fill="none" stroke="#7a5b34" stroke-width="3.5" opacity=".18"/>
      <path d="${m.land}" fill="#ecdcb4" stroke="#4a3520" stroke-width=".9" filter="url(#rough)"/>
      ${pins}
      <g transform="translate(90,610)" font-family="IM Fell English SC" fill="#4a3520"><circle r="52" fill="none" stroke="#4a3520" stroke-width=".8"/><circle r="44" fill="none" stroke="#4a3520" stroke-width=".4"/>${[0, 90, 180, 270].map((a) => `<path d="M0,-60 L7,0 L0,7 L-7,0Z" transform="rotate(${a})" fill="${a % 180 ? '#ecdcb4' : '#4a3520'}" stroke="#4a3520" stroke-width=".8"/>`).join('')}${[45, 135, 225, 315].map((a) => `<path d="M0,-36 L4,0 L-4,0Z" transform="rotate(${a})" fill="#8a2323"/>`).join('')}<text y="-66" text-anchor="middle" font-size="14">N</text></g>
      <g transform="translate(260,700)" font-family="IM Fell English" fill="#4a3520" font-size="12"><text>Leagues of the Purse</text><g transform="translate(0,10)">${[0, 1, 2, 3].map((i) => `<rect x="${i * 50}" width="50" height="7" fill="${i % 2 ? '#ecdcb4' : '#4a3520'}" stroke="#4a3520" stroke-width=".7"/>`).join('')}</g><text y="32" font-size="11">$50k</text><text x="92" y="32" font-size="11">$125k</text><text x="186" y="32" font-size="11">$200k</text></g>
    </svg>
    <div class="cartouche"><div class="sm">Being a True &amp; Faithful Chart of</div><h1>The Grand Crew Expedition</h1><div class="sm">of the Year MMXXVII · for Eleven Souls</div></div>
    <aside class="journal">
      <div class="tape"></div>
      <div class="no">Nº 13 — ${sel.country}</div>
      <h2>${sel.name}</h2>
      <p class="hand">Ten nights. Estancia near El Calafate, ice-trekking on Perito Moreno, asado every night. Kids ride horses. Gonza already said yes.</p>
      <div class="ledger"><div><span>Land &amp; lodging</span><b>${k(sel.land)}</b></div><div><span>With flights for 11</span><b>${k(sel.all)}</b></div><div><span>Per household</span><b>~$35k</b></div></div>
      <div class="votes">${crew.map((c, i) => `<span class="seal" style="--c:${c.color}">${c.short}</span>`).join('')}<em class="hand2">3 of 4 sealed</em></div>
    </aside>
    <ol class="index">${trips.slice(0, 18).map((t, i) => `<li class="${t.id === sel.id ? 's' : ''}"><span>${i + 1}.</span> ${t.name}<i></i>${k(t.all)}</li>`).join('')}</ol>
  </div>`;
  return page({ title: 'Atlas', fonts: ['IM+Fell+English:ital@0;1', 'IM+Fell+English+SC', 'Caveat:wght@500;700'], css: `
  body{background:#2a1f14}
  .sheet{position:absolute;inset:14px;background:radial-gradient(ellipse at 45% 45%,#f4e8c9 0%,#ead7a8 60%,#c9a86a 100%);border-radius:4px;box-shadow:inset 0 0 120px #8a6430aa,0 10px 40px #000;overflow:hidden}
  .sheet::after{content:'';position:absolute;inset:0;filter:url(#paper);background:#000;opacity:1;pointer-events:none;mix-blend-mode:multiply}
  .map{position:absolute;left:0;top:50px}
  .cartouche{position:absolute;left:40px;top:28px;padding:14px 26px;border:1.5px solid #4a3520;outline:1px solid #4a3520;outline-offset:4px;background:#f1e3bf;color:#4a3520;font-family:'IM Fell English',serif;text-align:center}
  .cartouche h1{font-family:'IM Fell English SC';font-weight:400;font-size:34px;line-height:1.1;margin:2px 0}.cartouche .sm{font-style:italic;font-size:14px}
  .journal{position:absolute;right:40px;top:40px;width:400px;padding:34px 30px 26px;background:#fbf5e4;transform:rotate(1.6deg);box-shadow:0 18px 40px #4a352066,0 2px 0 #d8c79c;color:#3b2a18;font-family:'IM Fell English',serif;background-image:repeating-linear-gradient(#fbf5e4 0 29px,#d9cfb5 29px 30px)}
  .tape{position:absolute;top:-14px;left:150px;width:110px;height:30px;background:#e8dcae99;transform:rotate(-3deg)}
  .no{font-family:'IM Fell English SC';color:#8a2323;font-size:15px}
  .journal h2{font-weight:400;font-size:44px;line-height:1;margin:4px 0 12px}
  .hand{font-family:Caveat;font-size:25px;line-height:30px;color:#1f3a6b}
  .ledger{margin-top:16px;border-top:1.5px solid #3b2a18}.ledger div{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px dotted #3b2a18;font-size:17px;font-style:italic}.ledger b{font-style:normal;font-family:'IM Fell English SC';font-size:20px;color:#8a2323}
  .votes{display:flex;align-items:center;gap:8px;margin-top:18px}.seal{width:42px;height:42px;border-radius:50%;background:var(--c);display:grid;place-items:center;color:#fff;font:700 11px 'IM Fell English SC';box-shadow:inset 0 0 0 3px #0002,0 2px 3px #0004;filter:saturate(.6) brightness(.8)}.seal:nth-child(4){opacity:.25}
  .hand2{font-family:Caveat;font-size:22px;color:#8a2323;margin-left:6px}
  .index{position:absolute;right:40px;top:520px;width:410px;columns:2;column-gap:18px;font-family:'IM Fell English';font-size:12.5px;color:#3b2a18;list-style:none}
  .index li{display:flex;gap:4px;padding:2px 0;white-space:nowrap}.index li i{flex:1;border-bottom:1px dotted #8a6a3e;margin:0 3px 4px}.index span{color:#8a2323;width:18px}.index li.s{color:#8a2323;font-style:italic}
  `, body });
}
