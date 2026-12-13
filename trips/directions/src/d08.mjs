// 08 · Mission Control — data-dense ops console
import { page, W, H, T } from './common.mjs';
import { flat, dots } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
export default function () {
  const MW = 900, MH = 470;
  const m = flat({ w: MW, h: MH, kind: 'eq', pad: 0 });
  const pts = dots(m, 7)(MW, MH);
  const sel = T(trips, 'mal');
  const [sx, sy] = m.pt(sel);
  const pins = trips.map((t) => { const [x, y] = m.pt(t); const s = t.id === sel.id; const c = t.all > 180 ? '#ff4d4d' : t.all > 120 ? '#ffb020' : '#36f9a0'; return `<g transform="translate(${x},${y})"><circle r="${s ? 5 : 3.5}" fill="${c}"/><circle r="${s ? 14 : 8}" fill="none" stroke="${c}" opacity=".45"/>${s ? '' : `<text x="9" y="3" font-size="9" fill="${c}" opacity=".85">${t.code}</text>`}</g>`; }).join('');
  const sc = trips.map((t) => { const x = 20 + (t.land - 50) / 120 * 300, y = 150 - (t.all - 60) / 150 * 130; const s = t.id === sel.id; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s ? 5 : 3}" fill="${s ? '#ff4d4d' : '#36f9a0'}" ${s ? 'stroke="#fff"' : ''}/>`; }).join('');
  const buckets = [50, 75, 100, 125, 150, 175];
  const bars = buckets.map((b) => trips.filter((t) => t.all >= b && t.all < b + 25).length);
  const body = `
  <header><b>◉ CREW-11 / TRIP OPS</b><span>T-212 DAYS TO WHEELS UP</span><span>DATASET: 18 DESTINATIONS · 4 HOUSEHOLDS · 11 PAX</span><span class="live">● LIVE</span></header>
  <section class="p map"><div class="h"><span>GLOBAL SCAN</span><span>FILTER: $50K–$200K · FLIGHTS INCL.</span></div>
  <svg width="${MW}" height="${MH}"><g fill="#2b5a45">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
  <line x1="${sx}" y1="0" x2="${sx}" y2="${MH}" stroke="#ff4d4d" stroke-opacity=".35" stroke-dasharray="3 4"/><line x1="0" y1="${sy}" x2="${MW}" y2="${sy}" stroke="#ff4d4d" stroke-opacity=".35" stroke-dasharray="3 4"/>
  ${pins}<g transform="translate(${sx + 18},${sy + 18})"><rect width="170" height="54" fill="#0a0f0c" stroke="#ff4d4d"/><text x="10" y="18" font-size="11" fill="#ff4d4d" font-weight="700">LOCK ▸ MLE · MALDIVES</text><text x="10" y="34" font-size="10" fill="#9fb3a8">03.20N 73.50E</text><text x="10" y="47" font-size="10" fill="#9fb3a8">ALL-IN $199K · Δ CAP -$1K</text></g></svg>
  <div class="legend"><span><i style="background:#36f9a0"></i>&lt; $120K</span><span><i style="background:#ffb020"></i>$120–180K</span><span><i style="background:#ff4d4d"></i>&gt; $180K</span></div></section>
  <section class="p tgt"><div class="h"><span>TARGET</span><span>08 / 18</span></div><h2>MALDIVES<br>OVERWATER</h2>
  <div class="kv"><div><span>NIGHTS</span><b>08</b></div><div><span>LAND</span><b>${k(sel.land)}</b></div><div><span>ALL-IN</span><b class="r">${k(sel.all)}</b></div><div><span>PER PAX</span><b>$18.1K</b></div></div>
  <div class="cap"><div class="cl"><span>BUDGET UTILISATION</span><span>99.5%</span></div><div class="cb"><i style="width:99.5%"></i></div></div></section>
  <section class="p hist"><div class="h"><span>DISTRIBUTION · ALL-IN</span><span>N=18</span></div><div class="bars">${bars.map((n, i) => `<div><b style="height:${n * 22}px"></b><span>${buckets[i]}</span><em>${n}</em></div>`).join('')}</div></section>
  <section class="p sc"><div class="h"><span>LAND vs ALL-IN</span><span>FLIGHT DELTA</span></div><svg width="340" height="170"><path d="M20,150 H330 M20,10 V150" stroke="#1f3a2e"/><path d="M20,150 L320,10" stroke="#1f3a2e" stroke-dasharray="3 3"/>${sc}<text x="300" y="165" font-size="9" fill="#5d7a6c">LAND →</text><text x="24" y="18" font-size="9" fill="#5d7a6c">ALL-IN</text></svg></section>
  <section class="p short"><div class="h"><span>SHORTLIST · RANKED BY VOTES</span><span>TOP 5</span></div>${['jap','ama','ken','mal','pat'].map((id,i)=>{const t=T(trips,id);return `<div class="sr"><em>0${i+1}</em><span>${t.code} ${t.name.toUpperCase()}</span><b>${k(t.all)}</b><i>${'▮'.repeat(4-Math.floor(i/2))}${'▯'.repeat(Math.floor(i/2))}</i></div>`}).join('')}</section>
  <section class="p crew"><div class="h"><span>CREW STATUS</span><span>QUORUM 3/4</span></div>${crew.map((c, i) => `<div class="cr"><i style="background:${c.color}"></i><span>${c.name.toUpperCase()}</span><em>${2 + c.kids} PAX</em><b class="${i === 3 ? 'w' : 'g'}">${i === 3 ? 'PENDING' : 'GO'}</b></div>`).join('')}</section>`;
  return page({ title: 'Mission Control', fonts: ['JetBrains+Mono:wght@400;500;700'], css: `
  body{background:#050806;color:#cfe3d7;font-family:'JetBrains Mono',monospace;font-size:12px;background-image:linear-gradient(#0d1a13 1px,transparent 1px),linear-gradient(90deg,#0d1a13 1px,transparent 1px);background-size:24px 24px}
  header{position:absolute;left:24px;right:24px;top:18px;display:flex;gap:36px;padding:10px 14px;border:1px solid #1f3a2e;background:#050806;font-size:11px;letter-spacing:.08em;color:#5d7a6c}header b{color:#36f9a0}.live{margin-left:auto;color:#ff4d4d}
  .p{position:absolute;border:1px solid #1f3a2e;background:#070c09ee;padding:12px 14px}
  .h{display:flex;justify-content:space-between;font-size:10px;letter-spacing:.14em;color:#5d7a6c;margin-bottom:10px}
  .map{left:24px;top:70px;width:930px}.legend{display:flex;gap:18px;margin-top:8px;font-size:10px;color:#5d7a6c}.legend i{display:inline-block;width:8px;height:8px;margin-right:6px}
  .tgt{left:970px;top:70px;width:446px;height:300px}.tgt h2{font-size:34px;line-height:1;color:#fff;letter-spacing:-.01em}
  .kv{display:grid;grid-template-columns:repeat(4,1fr);margin-top:20px;border-top:1px solid #1f3a2e;padding-top:12px}.kv span{display:block;font-size:9px;letter-spacing:.14em;color:#5d7a6c}.kv b{font-size:20px;color:#36f9a0}.kv .r{color:#ff4d4d}
  .cap{margin-top:22px}.cl{display:flex;justify-content:space-between;font-size:10px;color:#5d7a6c;letter-spacing:.1em}.cb{height:10px;border:1px solid #1f3a2e;margin-top:6px;background:repeating-linear-gradient(90deg,#0d1a13 0 4px,transparent 4px 6px)}.cb i{display:block;height:100%;background:repeating-linear-gradient(90deg,#ff4d4d 0 4px,transparent 4px 6px)}
  .hist{left:970px;top:386px;width:446px;height:200px}.bars{display:flex;align-items:end;gap:12px;height:140px}.bars div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;height:100%;position:relative}.bars b{width:100%;background:linear-gradient(#36f9a0,#36f9a044)}.bars span{font-size:9px;color:#5d7a6c;margin-top:6px}.bars em{position:absolute;top:0;font-style:normal;color:#36f9a0;font-size:10px}
  .sc{left:24px;top:640px;width:372px;height:240px}
  .crew{left:412px;top:640px;width:542px;height:240px}.cr{display:grid;grid-template-columns:14px 1fr 70px 80px;align-items:center;padding:10px 0;border-bottom:1px solid #12241b}.cr i{width:8px;height:8px}.cr em{font-style:normal;color:#5d7a6c}.cr b{text-align:center;padding:3px 0;font-size:10px;letter-spacing:.14em}.cr .g{background:#36f9a022;color:#36f9a0;border:1px solid #36f9a066}.cr .w{background:#ffb02022;color:#ffb020;border:1px solid #ffb02066}
  .short{left:970px;top:602px;width:446px;height:278px}.sr{display:grid;grid-template-columns:28px 1fr 60px 50px;padding:9px 0;border-bottom:1px solid #12241b;align-items:center}.sr em{font-style:normal;color:#5d7a6c}.sr b{color:#36f9a0}.sr i{font-style:normal;color:#ffb020;letter-spacing:1px}
  `, body }) + `<style>.extra{}</style>`;
}
