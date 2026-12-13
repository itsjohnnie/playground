// v2 · 03 — Field Guide × Pixel RPG: a documentary photo plate inside a game client
import { page, W, H } from './common2.mjs';
import { flat } from './geo.mjs';
import * as d3 from 'd3-geo';
import { land } from './geo.mjs';
import { trips, crew, k, T, img } from './data2.mjs';
const biome = (lon, lat) => {
  if (lat > 60 || lat < -46) return 'oklch(0.95 0.015 240)';
  if ((lat > 15 && lat < 32 && lon > -17 && lon < 58) || (lat > -31 && lat < -20 && lon > 118 && lon < 143) || (lat > 38 && lat < 47 && lon > 92 && lon < 115) || (lat > 27 && lat < 37 && lon > -117 && lon < -104)) return 'oklch(0.82 0.11 82)';
  if (Math.abs(lat) < 11) return 'oklch(0.6 0.15 145)';
  return 'oklch(0.76 0.16 130)';
};
export default function () {
  const sel = T('ken');
  const MW = 372, MH = 190, S = 6;
  const m = flat({ w: MW, h: MH, kind: 'eq', pad: 2 });
  const cells = new Set(); let px = '';
  for (let y = 0; y < MH; y += S) for (let x = 0; x < MW; x += S) { const ll = m.proj.invert([x + S / 2, y + S / 2]); if (ll && d3.geoContains(land, ll)) { cells.add(`${x},${y}`); px += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${biome(...ll)}"/>`; } }
  for (const c of cells) { const [x, y] = c.split(',').map(Number); if (!cells.has(`${x},${y + S}`)) px += `<rect x="${x}" y="${y + S}" width="${S}" height="3" fill="oklch(0.45 0.08 55)"/>`; }
  const mm = trips.map((t) => { const [x, y] = m.pt(t); const s = t.id === sel.id; return s ? `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="oklch(0.88 0.17 95)" stroke="oklch(0.2 0.03 260)" stroke-width="2"/><rect x="${x - 2}" y="${y - 20}" width="4" height="9" fill="oklch(0.88 0.17 95)"/>` : `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="oklch(0.98 0 0)" stroke="oklch(0.2 0.03 260)" stroke-width="1.5"/>`; }).join('');
  const log = trips.slice().sort((a, b) => a.all - b.all).map((t) => `<li class="${t.id === sel.id ? 'on' : ''}"><span class="lv">Lv ${t.all}</span><span class="qn">${t.name}</span><span class="qd">${t.nights}n</span></li>`).join('');
  const party = crew.map((c, i) => { const hype = [96, 90, 74, 41][i], pto = [6, 8, 10, 7][i]; return `<div class="pm"><div class="pn"><b>${c.name}</b><span>${i === 0 ? 'Host' : ''}${c.kids ? `${i === 0 ? ' · ' : ''}+${c.kids} kid${c.kids > 1 ? 's' : ''}` : ''}</span></div>
    <div class="bar hp"><i style="width:${hype}%"></i><em>Hype ${hype}</em></div><div class="bar mp"><i style="width:${pto * 10}%"></i><em>Days off ${pto}/10</em></div>
    <div class="st ${i === 3 ? 'w' : 'g'}">${i === 3 ? 'Still deciding' : 'Accepted this quest'}</div></div>`; }).join('');
  const loot = [['Legendary', 'The river crossing, from the riverbank'], ['Epic', 'A night in a tented camp'], ['Rare', 'Dhow sail at sunset, Zanzibar'], ['Rare', 'Spice farm walk with the kids'], ['Common', 'Too many photos of zebras']];
  const body = `
  <div class="client">
    <header><div class="mark"><i></i>The Crew Field Guide</div><div class="meso">Budget <b>50,000 – 200,000</b> mesos (USD)</div></header>
    <section class="plate">
      <div class="frame"><img src="${img(sel)}" alt="Safari vehicle parked in long grass at sunset, acacia trees on the horizon, Masai Mara"></div>
      <div class="cap"><span class="pl">Plate 14</span><p><b>Masai Mara, Kenya.</b> Each summer close to two million wildebeest and zebra cross the Mara River. We’d follow them from a tented camp.</p></div>
    </section>
    <section class="quest win">
      <div class="tb">Quest</div>
      <div class="qb">
        <p class="req">Recommended level <b>${sel.all}</b> · ${sel.nights} nights</p>
        <h1>The Great Migration</h1>
        <p class="npc">“The herds are moving north. Will your party of eleven follow them across the savanna?”</p>
        <div class="cost"><div><span>Land only</span><b>${k(sel.land)}</b></div><div><span>With flights</span><b>${k(sel.all)}</b></div></div>
        <ul class="loot">${loot.map(([r, n]) => `<li class="${r.toLowerCase()}"><span>${r}</span>${n}</li>`).join('')}</ul>
        <div class="btns"><button class="ok">Accept quest</button><button>Later</button></div>
      </div>
    </section>
    <aside class="right">
      <section class="win mini"><div class="tb">World map</div><svg width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}" shape-rendering="crispEdges"><rect width="${MW}" height="${MH}" fill="oklch(0.62 0.11 235)"/>${px}${mm}</svg></section>
      <section class="win qlog"><div class="tb">Quest log · 15</div><ol>${log}</ol></section>
    </aside>
    <section class="party win"><div class="tb">Party · 4 households · 11 adventurers</div><div class="pg">${party}</div></section>
    <footer><span class="lvl">Lv <b>2027</b></span><div class="exp"><i></i><em>Planning 74%</em></div><div class="keys"><span class="on"><kbd>F</kbd>With flights</span><span><kbd>L</kbd>Land only</span></div></footer>
  </div>`;
  return page({ title: 'Field Guide × Pixel RPG', fonts: ['Pixelify+Sans:wght@400;500;600;700', 'Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400'], css: `
  :root{--bg:oklch(0.19 0.02 262);--win:oklch(0.27 0.055 262);--win-hi:oklch(0.5 0.08 255);--win-lo:oklch(0.15 0.03 262);--tbar:oklch(0.4 0.1 258);--text:oklch(0.96 0.01 90);--soft:oklch(0.8 0.03 250);--gold:oklch(0.88 0.17 95);--plate:oklch(0.86 0.175 92)}
  body{background:var(--bg);color:var(--text);font-family:'Pixelify Sans',sans-serif;-webkit-font-smoothing:none}
  header{position:absolute;left:32px;right:32px;top:20px;display:flex;justify-content:space-between;align-items:center}
  .mark{display:flex;align-items:center;gap:12px;font:600 23px 'Source Serif 4';letter-spacing:-.01em;-webkit-font-smoothing:antialiased}.mark i{width:16px;height:22px;border:4px solid var(--plate)}
  .meso{font-size:15px;color:var(--soft)}.meso b{color:var(--gold);font-weight:600}
  .plate{position:absolute;left:32px;top:68px;width:720px}
  .frame{border:16px solid var(--plate);line-height:0}.frame img{width:100%;height:440px;object-fit:cover}
  .cap{display:flex;gap:14px;margin-top:12px;-webkit-font-smoothing:antialiased}
  .pl{flex:none;font:600 13px 'Pixelify Sans';background:var(--plate);color:oklch(0.2 0.03 90);padding:3px 8px;height:fit-content}
  .cap p{font:400 14.5px/1.45 'Source Serif 4';color:oklch(0.9 0.01 90);max-width:330px}
  .win{background:var(--win);border:2px solid var(--win-lo);box-shadow:inset 0 0 0 2px var(--win-hi);border-radius:6px;overflow:hidden}
  .tb{background:var(--tbar);padding:6px 12px;font-size:14px;font-weight:600;border-bottom:2px solid var(--win-lo)}
  .quest{position:absolute;left:478px;top:226px;width:388px;z-index:2;box-shadow:inset 0 0 0 2px var(--win-hi),0 18px 40px oklch(0 0 0 / .5)}
  .qb{padding:14px 16px 16px}
  .req{font-size:14px;color:var(--soft)}.req b{color:var(--gold)}
  h1{font:700 34px/1.05 'Source Serif 4';letter-spacing:-.015em;margin:4px 0 8px;-webkit-font-smoothing:antialiased}
  .npc{font:italic 400 16px/1.45 'Source Serif 4';color:oklch(0.9 0.02 90);-webkit-font-smoothing:antialiased}
  .cost{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.cost div{background:var(--win-lo);padding:8px 10px;border-radius:4px}.cost span{font-size:13px;color:var(--soft)}.cost b{display:block;font-size:28px;font-weight:600;color:var(--gold)}
  .loot{list-style:none;margin-top:12px;font-size:14px;line-height:1.25}.loot li{display:grid;grid-template-columns:86px 1fr;padding:3px 0}.loot span{font-weight:600}
  .legendary span{color:oklch(0.82 0.16 70)}.epic span{color:oklch(0.75 0.17 310)}.rare span{color:oklch(0.75 0.13 245)}.common span{color:oklch(0.8 0.01 250)}
  .btns{display:flex;gap:8px;margin-top:14px}button{font:600 16px 'Pixelify Sans';padding:9px 14px;border-radius:4px;border:2px solid var(--win-lo);background:var(--win-hi);color:var(--text);box-shadow:inset 0 -3px 0 oklch(0 0 0 / .3)}button.ok{flex:1;background:var(--gold);color:oklch(0.2 0.03 90)}
  .right{position:absolute;right:32px;top:68px;width:508px;display:flex;flex-direction:column;gap:14px}
  .mini{width:508px}.mini svg{display:block;margin:10px auto;width:484px;height:auto;image-rendering:pixelated}
  .qlog ol{list-style:none;padding:6px 8px;columns:2;column-gap:10px}.qlog li{display:grid;grid-template-columns:58px 1fr 30px;padding:4px 6px;font-size:14.5px;border-radius:3px}.qlog .lv{color:var(--gold)}.qlog .qd{color:var(--soft);text-align:right}.qlog li.on{background:var(--gold);color:oklch(0.2 0.03 90)}.qlog li.on .lv,.qlog li.on .qd{color:inherit}
  .party{position:absolute;left:32px;right:32px;top:694px}
  .pg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px}
  .pm{background:var(--win-lo);border-radius:4px;padding:8px 10px}.pn{display:flex;justify-content:space-between;font-size:15px}.pn span{color:var(--soft);font-size:13px}
  .bar{position:relative;height:14px;margin-top:5px;background:oklch(0.1 0.02 262);border-radius:2px;overflow:hidden}.bar i{position:absolute;inset:0 auto 0 0}.hp i{background:oklch(0.62 0.2 25)}.mp i{background:oklch(0.6 0.15 255)}.bar em{position:relative;display:block;font-style:normal;font-size:11px;line-height:14px;padding-left:6px}
  .st{font-size:13px;margin-top:6px}.st.g{color:oklch(0.82 0.15 145)}.st.w{color:var(--gold)}
  footer{position:absolute;left:0;right:0;bottom:0;height:44px;display:flex;align-items:center;gap:16px;padding:0 32px;background:var(--win);border-top:2px solid var(--win-hi)}
  .lvl{font-size:14px;color:var(--gold)}.lvl b{font-size:20px}
  .exp{position:relative;flex:1;height:14px;background:oklch(0.1 0.02 262);border-radius:2px;overflow:hidden}.exp i{position:absolute;inset:0 26% 0 0;background:var(--gold)}.exp em{position:relative;display:block;text-align:center;font-size:11px;line-height:14px;font-style:normal;color:oklch(0.2 0.03 90)}
  .keys{display:flex;gap:6px}.keys span{display:flex;gap:6px;align-items:center;font-size:14px;padding:3px 10px 3px 3px;border:2px solid var(--win-hi);border-radius:4px}.keys .on{background:var(--gold);color:oklch(0.2 0.03 90);border-color:var(--gold)}kbd{font:600 12px 'Pixelify Sans';background:var(--win-lo);color:var(--text);padding:1px 6px;border-radius:2px}
  `, body });
}
