// 11 · Field Guide × Pixel RPG — documentary photo-plate meets cute side-scroller MMO
import { page, W, H, T } from './common.mjs';
import { flat } from './geo.mjs';
import * as d3 from 'd3-geo';
import { land } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
const biome = (lon, lat) => {
  if (lat > 60 || lat < -46) return ['#f4f8ff', '#b9c8e0'];
  if ((lat > 15 && lat < 32 && lon > -17 && lon < 58) || (lat > -31 && lat < -20 && lon > 118 && lon < 143) || (lat > 38 && lat < 47 && lon > 92 && lon < 115) || (lat > 27 && lat < 37 && lon > -117 && lon < -104)) return ['#f6cf6e', '#c99a3a'];
  if (Math.abs(lat) < 11) return ['#38b24a', '#217a33'];
  return ['#86d443', '#55a02b'];
};
const icon = { tul: '🐢', gua: '🦥', alg: '🏖️', mar: '🐪', ice: '🌋', ama: '🍋', gre: '⛵', swi: '🏔️', jap: '🦌', bal: '🐒', ken: '🦁', mal: '🐠', pat: '🐧', tci: '🐚', cpt: '🍷', nzl: '🥝', cro: '⚓', haw: '🌺' };
export default function () {
  const MW = 1000, MH = 500, S = 8;
  const m = flat({ w: MW, h: MH, kind: 'eq', pad: 6 });
  const cells = new Map();
  for (let y = 0; y < MH; y += S) for (let x = 0; x < MW; x += S) {
    const ll = m.proj.invert([x + S / 2, y + S / 2]);
    if (ll && d3.geoContains(land, ll)) cells.set(`${x},${y}`, ll);
  }
  let px = '';
  for (const [key, [lon, lat]] of cells) {
    const [x, y] = key.split(',').map(Number);
    const [top, side] = biome(lon, lat);
    const edge = !cells.has(`${x},${y + S}`);
    px += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${top}"/>`;
    if (edge) px += `<rect x="${x}" y="${y + S}" width="${S}" height="5" fill="#8a5a2b"/><rect x="${x}" y="${y + S + 5}" width="${S}" height="3" fill="#5e3a1a"/>`;
    if (!cells.has(`${x},${y - S}`)) px += `<rect x="${x}" y="${y}" width="${S}" height="2" fill="#ffffff66"/>`;
  }
  const sel = T(trips, 'ken');
  const pins = trips.map((t) => {
    const [x, y] = m.pt(t); const s = t.id === sel.id;
    return s ? '' : `<g transform="translate(${x},${y})"><ellipse cy="9" rx="9" ry="3" fill="#0004"/><circle r="10" fill="#fff" stroke="#3a2a1a" stroke-width="2"/><text y="4.5" text-anchor="middle" font-size="12">${icon[t.id]}</text><g transform="translate(0,-20)"><rect x="-17" y="-8" width="34" height="13" rx="3" fill="#2b3550" stroke="#fff" stroke-width="1"/><text y="2" text-anchor="middle" font-family="Silkscreen" font-size="8" fill="#ffe36e">LV${t.all}</text></g></g>`;
  }).join('');
  const [sx, sy] = m.pt(sel);
  const party = crew.map((c, i) => {
    const hype = [96, 88, 72, 40][i];
    return `<div class="pm"><div class="ava" style="--c:${c.color}">${c.name.split(' & ').map((n) => `<i>${n[0]}</i>`).join('')}${Array.from({ length: c.kids }, () => '<i class="kd">·</i>').join('')}</div>
    <div class="pi"><div class="pn"><b>${c.name}</b><span>${['HOST · LV 99', 'LV 41', 'LV 38', 'LV 36'][i]}</span></div>
    <div class="bar hp"><i style="width:${hype}%"></i><em>HYPE ${hype}/100</em></div><div class="bar mp"><i style="width:${[60, 80, 100, 70][i]}%"></i><em>PTO ${[6, 8, 10, 7][i]}/10 DAYS</em></div>
    <div class="ps">${i === 3 ? '<span class="w">… still choosing</span>' : '<span class="g">✔ accepted quest</span>'}${c.kids ? `<span class="kids">+${c.kids} little adventurer${c.kids > 1 ? 's' : ''}</span>` : ''}</div></div></div>`;
  }).join('');
  const body = `
  <div class="sky"><i class="cl a"></i><i class="cl b"></i><i class="cl c"></i></div>
  <header><div class="mark"><span class="frame"></span><b>The Crew Field Guide</b></div><div class="issue">Expedition Edition · Summer 2027 · 18 regions unlocked</div><div class="meso">🪙 <b>Budget</b> 50,000 — 200,000 <small>MESOS (USD)</small></div></header>
  <section class="plate">
    <div class="yf">
      <svg width="${MW}" height="${MH + 8}" viewBox="0 0 ${MW} ${MH + 8}">
        <defs><pattern id="wv" width="24" height="12" patternUnits="userSpaceOnUse"><rect x="2" y="5" width="6" height="2" fill="#ffffff40"/><rect x="14" y="10" width="4" height="2" fill="#ffffff30"/></pattern></defs>
        <rect width="${MW}" height="${MH + 8}" fill="#58b9ec"/><rect width="${MW}" height="${MH + 8}" fill="url(#wv)"/>
        ${px}${pins}
        <g transform="translate(${sx},${sy})"><circle r="26" fill="none" stroke="#ffe36e" stroke-width="3" stroke-dasharray="6 5"/><circle r="15" fill="#fff" stroke="#3a2a1a" stroke-width="3"/><text y="7" text-anchor="middle" font-size="18">🦁</text>
        <g transform="translate(0,-48)"><path d="M-16,-16 h32 a6,6 0 0 1 6,6 v18 a6,6 0 0 1 -6,6 h-10 l-6,8 l-6,-8 h-10 a6,6 0 0 1 -6,-6 v-18 a6,6 0 0 1 6,-6z" fill="#ffe36e" stroke="#3a2a1a" stroke-width="2.5"/><text y="7" text-anchor="middle" font-family="Silkscreen" font-weight="700" font-size="20" fill="#3a2a1a">!</text></g></g>
      </svg>
    </div>
    <div class="cap"><span class="pl">PLATE 11</span><p><b>Masai Mara, Kenya.</b> Each July nearly two million wildebeest and zebra cross the Mara River. Our 11-person party would watch from a tented camp, then sail on to Zanzibar's spice coast. <em>Map: pixel survey of 18 candidate regions. Badge = all-in cost in $k.</em></p></div>
  </section>
  <aside class="quest">
    <div class="tb"><span>📜 QUEST</span><span class="x">✕</span></div>
    <div class="qb">
      <div class="lvl">Recommended Lv. <b>${sel.all}</b><span>· all-in</span></div>
      <h2>The Great Migration</h2>
      <div class="npc"><div class="np">🧭</div><p>“Adventurers! The herds are moving north. Will your party of eleven follow them across the savanna?”</p></div>
      <div class="req"><div class="rh">REQUIREMENTS</div><div><span>Party size</span><b>11 ✔</b></div><div><span>Days off</span><b>10 nights</b></div><div><span>Mesos · land only</span><b>${k(sel.land)}</b></div><div><span>Mesos · with flights</span><b class="y">${k(sel.all)}</b></div></div>
      <div class="rh">REWARDS</div>
      <div class="inv">${['🦁', '🦒', '⛺', '🐢', '🌅', '📸', '🍍', '✈️'].map((e, i) => `<div class="slot${i === 0 ? ' rare' : ''}">${e}</div>`).join('')}</div>
      <div class="exp">+12,400 EXP · <i>"memories the kids keep forever"</i></div>
      <div class="btns"><button class="ok">Accept</button><button>Later</button></div>
    </div>
  </aside>
  <section class="partyw"><div class="tb"><span>⚔ PARTY · 4 households · 11 adventurers</span><span>3 / 4 READY</span></div><div class="pg">${party}</div></section>
  <footer><div class="lv"><span>LV</span><b>2027</b></div><div class="ex"><i></i><em>EXPEDITION PLANNING 74%</em></div>
  <div class="keys"><span class="on"><kbd>F</kbd>✈ With flights</span><span><kbd>L</kbd>Land only</span><span><kbd>M</kbd>World map</span><span><kbd>Q</kbd>Quest log 18</span></div></footer>`;
  return page({ title: 'Field Guide × Pixel RPG', fonts: ['Silkscreen:wght@400;700', 'Nunito:wght@600;700;800;900', 'Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,700;1,8..60,400'], css: `
  body{font-family:Nunito,sans-serif;color:#2b2416;background:#bfe8ff}
  .sky{position:absolute;inset:0;background:linear-gradient(#7fd0ff,#d6f1ff 60%,#fff6d8)}
  .cl{position:absolute;height:22px;background:#fff;border-radius:2px;box-shadow:16px -12px 0 -2px #fff,36px 0 0 #fff,8px 8px 0 #e3f3ff,44px 8px 0 #e3f3ff}.cl.a{left:420px;top:18px;width:60px}.cl.b{left:1180px;top:40px;width:80px}.cl.c{left:40px;top:830px;width:50px;opacity:.6}
  header{position:absolute;left:24px;right:24px;top:14px;height:44px;display:flex;align-items:center;gap:24px}
  .mark{display:flex;align-items:center;gap:10px}.frame{width:18px;height:26px;border:5px solid #ffcc00;background:#fff}.mark b{font:700 24px 'Source Serif 4';letter-spacing:-.01em;color:#111}
  .issue{font:italic 400 15px 'Source Serif 4';color:#334}
  .meso{margin-left:auto;background:#2b3550;color:#fff;border:2px solid #fff;outline:2px solid #2b3550;border-radius:8px;padding:6px 12px;font-weight:800;font-size:14px}.meso b{color:#ffe36e;margin-right:4px}.meso small{font:400 9px Silkscreen;color:#9fb0d8;margin-left:6px}
  .plate{position:absolute;left:24px;top:70px;width:1036px}
  .yf{border:16px solid #ffcc00;background:#ffcc00;box-shadow:0 10px 30px #0003;line-height:0}
  .cap{display:flex;gap:14px;margin-top:10px;align-items:flex-start}.pl{flex:none;font:700 11px Silkscreen;background:#111;color:#ffcc00;padding:4px 8px}
  .cap p{font:400 14px/1.45 'Source Serif 4';color:#222}.cap em{color:#666;font-size:12.5px}
  .tb{display:flex;justify-content:space-between;align-items:center;font:700 11px Silkscreen;color:#fff;background:linear-gradient(#5d7bc4,#3b5598);padding:7px 10px;border-bottom:2px solid #22345f;letter-spacing:.04em}.x{background:#d94b4b;border:1.5px solid #fff;border-radius:4px;padding:0 5px}
  .quest{position:absolute;right:24px;top:70px;width:356px;background:#f7f2e2;border:3px solid #22345f;border-radius:12px;overflow:hidden;box-shadow:0 0 0 2px #fff inset,6px 6px 0 #22345f55}
  .qb{padding:14px 16px}
  .lvl{font:700 10px Silkscreen;color:#7a5a20}.lvl b{font-size:14px;color:#d94b4b}.lvl span{margin-left:6px;color:#998}
  .quest h2{font:700 30px/1.05 'Source Serif 4';margin:6px 0 10px;color:#1a1a1a}
  .npc{display:flex;gap:10px;align-items:flex-start}.np{flex:none;width:44px;height:44px;border-radius:10px;background:#ffe9a8;border:2px solid #3a2a1a;display:grid;place-items:center;font-size:24px}
  .npc p{position:relative;background:#fff;border:2px solid #3a2a1a;border-radius:10px;padding:8px 10px;font-weight:700;font-size:13px;line-height:1.35}
  .rh{font:700 10px Silkscreen;color:#3b5598;margin:12px 0 6px;letter-spacing:.06em}
  .req div:not(.rh){display:flex;justify-content:space-between;font-weight:700;font-size:13.5px;padding:4px 8px;background:#fff;border:1.5px solid #e0d6b8;margin-top:-1.5px}.req b{color:#2e7d32}.req .y{color:#d94b4b;font-size:15px}
  .inv{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.slot{aspect-ratio:1;display:grid;place-items:center;font-size:18px;background:linear-gradient(#4a5a85,#2b3550);border:2px solid #1a2240;border-radius:6px;box-shadow:inset 0 0 0 1px #8ea0d0}.slot.rare{box-shadow:inset 0 0 0 2px #ffcc00,0 0 8px #ffcc00}
  .exp{margin-top:8px;font-weight:800;font-size:12.5px;color:#7a5a20}.exp i{font:italic 400 13px 'Source Serif 4';color:#555}
  .btns{display:flex;gap:8px;margin-top:12px}.btns button{flex:1;font:800 15px Nunito;padding:9px;border-radius:10px;border:2.5px solid #3a2a1a;background:#fff;box-shadow:0 4px 0 #3a2a1a}.btns .ok{flex:2;background:linear-gradient(#ffe36e,#ffbf1f)}
  .partyw{left:24px;right:24px;width:auto;top:676px;background:#f7f2e2;border:3px solid #22345f;border-radius:12px;overflow:hidden;position:absolute}
  .pg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px}
  .pm{display:flex;gap:8px;background:#fff;border:2px solid #d8ccaa;border-radius:10px;padding:8px}
  .ava{display:flex;flex-wrap:wrap;width:44px;gap:2px;align-content:flex-start}.ava i{width:20px;height:20px;border-radius:5px;background:var(--c);border:2px solid #3a2a1a;color:#fff;font:700 9px Silkscreen;font-style:normal;display:grid;place-items:center}.ava .kd{width:13px;height:13px;background:#ffcc00;margin-top:3px}
  .pi{flex:1;min-width:0}.pn{display:flex;justify-content:space-between;align-items:baseline}.pn b{font-size:13px;font-weight:900}.pn span{font:400 8px Silkscreen;color:#7a5a20}
  .bar{position:relative;height:12px;border:1.5px solid #3a2a1a;border-radius:4px;background:#333;margin-top:4px;overflow:hidden}.bar i{position:absolute;inset:0 auto 0 0}.hp i{background:linear-gradient(#ff8a8a,#e03b3b)}.mp i{background:linear-gradient(#8ab8ff,#3b6fe0)}.bar em{position:relative;display:block;text-align:center;font:400 7.5px/9px Silkscreen;color:#fff;font-style:normal;text-shadow:0 1px 0 #000}
  .ps{display:flex;gap:6px;margin-top:5px;font-size:11px;font-weight:800}.ps .g{color:#2e7d32}.ps .w{color:#b26a00}.ps .kids{color:#888;font-weight:700}
  footer{position:absolute;left:0;right:0;bottom:0;height:46px;display:flex;align-items:center;gap:14px;padding:0 24px;background:linear-gradient(#3b4c7e,#1e2a4d);border-top:2px solid #8ea0d0}
  .lv{display:flex;align-items:baseline;gap:4px;color:#ffe36e}.lv span{font:400 10px Silkscreen}.lv b{font:700 20px Silkscreen}
  .ex{position:relative;flex:1;height:14px;border:1.5px solid #000;background:#222;border-radius:3px;overflow:hidden}.ex i{position:absolute;inset:0 26% 0 0;background:linear-gradient(#fff38a,#e0b100)}.ex em{position:relative;display:block;text-align:center;font:400 8px/11px Silkscreen;color:#fff;font-style:normal;text-shadow:0 1px 0 #000}
  .keys{display:flex;gap:6px}.keys span{display:flex;align-items:center;gap:6px;color:#dfe6ff;font-weight:800;font-size:12px;padding:4px 10px 4px 4px;border:1.5px solid #8ea0d0;border-radius:6px;background:#ffffff10}.keys .on{background:#ffe36e;color:#2b2416;border-color:#fff}kbd{font:700 9px Silkscreen;background:#1a2240;color:#fff;border-radius:3px;padding:3px 5px}
  `, body });
}
