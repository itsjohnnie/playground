// v2 · 04 — Departures: a real split-flap board next to a window onto the destination
import { page, W, H } from './common2.mjs';
import { trips, crew, k, T, img } from './data2.mjs';
const flap = (s, n, cls = '') => `<span class="fl ${cls}">${[...String(s).toUpperCase().padEnd(n, ' ').slice(0, n)].map((c) => `<i>${c === ' ' ? '' : c}</i>`).join('')}</span>`;
export default function () {
  const sel = T('san');
  const votes = { kyo: 2, san: 1 };
  const rows = trips.slice().sort((a, b) => a.all - b.all).map((t) => {
    const s = t.id === sel.id, v = votes[t.id] || 0;
    const ascii = t.name.replace('ʻ', "'").replace('á', 'A');
    return `<tr class="${s ? 'sel' : ''}"><td>${flap(t.code, 3)}</td><td>${flap(ascii, 11)}</td><td>${flap(String(t.nights).padStart(2, ' '), 2)}</td><td>${flap(('$' + t.land + 'K').padStart(5, ' '), 5)}</td><td>${flap(('$' + t.all + 'K').padStart(5, ' '), 5, 'hi')}</td><td class="rm"><span class="r">${s ? '<span class="lamp on"></span>Now showing · 1 vote' : v ? `<span class="lamp"></span>${v} vote${v > 1 ? 's' : ''}` : ''}</span></td></tr>`;
  }).join('');
  const body = `
  <section class="wall">
    <header><h2>Departures</h2><p>Summer 2027 · eleven passengers · from $50k to $200k all-in</p></header>
    <div class="board">
      <table><thead><tr><th>Code</th><th>Destination</th><th>Nights</th><th>Land</th><th>With flights</th><th>Remarks</th></tr></thead><tbody>${rows}</tbody></table>
    </div>
    <div class="crew">${crew.map((c, i) => `<div><b>${c.name}</b><span>${['Japan', 'Japan', 'Santorini', 'Not checked in'][i]}</span></div>`).join('')}</div>
  </section>
  <aside class="window">
    <img src="${img(sel)}" alt="White houses and blue domes stepping down the caldera at Oia, Santorini">
    <div class="sign">
      <p class="pl">${sel.place} · ${sel.country}</p>
      <h1>${sel.name}</h1>
      <p class="ln">${sel.line}</p>
      <dl><div><dt>Land only</dt><dd>${k(sel.land)}</dd></div><div><dt>With flights</dt><dd>${k(sel.all)}</dd></div><div><dt>Nights</dt><dd>${sel.nights}</dd></div></dl>
      <div class="act"><button class="go">Vote for Santorini</button><button class="gh">Next departure</button></div>
    </div>
  </aside>`;
  return page({ title: 'Departures', fonts: ['Barlow+Condensed:wght@500;600;700', 'Barlow:wght@400;500;600'], css: `
  :root{--wall:oklch(0.2 0.006 250);--board:oklch(0.13 0.004 250);--tile:oklch(0.24 0.004 250);--tile2:oklch(0.2 0.004 250);--char:oklch(0.95 0.01 95);--amber:oklch(0.84 0.15 75);--soft:oklch(0.76 0.01 250)}
  body{background:var(--wall);color:var(--char);font-family:Barlow,sans-serif}
  .wall{position:absolute;left:40px;top:0;width:860px;height:900px}
  header{display:flex;align-items:baseline;gap:22px;padding:34px 0 18px}
  h2{font:700 40px/1 'Barlow Condensed';letter-spacing:.005em}
  header p{color:var(--soft);font-size:16px}
  .board{background:var(--board);border-radius:6px;padding:13px 18px 10px;box-shadow:inset 0 1px 0 oklch(0.3 0.005 250),0 20px 40px oklch(0 0 0 / .45)}
  table{border-collapse:separate;border-spacing:0 2px;width:100%}
  th{font:600 13px 'Barlow';color:var(--soft);text-align:left;padding:0 0 4px;font-weight:500}
  td{padding:3px 13px 3px 0;vertical-align:middle;white-space:nowrap}
  .fl{display:inline-flex;gap:2px}
  .fl i{position:relative;width:20px;height:32px;display:grid;place-items:center;font:600 23px/1 'Barlow Condensed';font-style:normal;color:var(--char);border-radius:2.5px;background:linear-gradient(var(--tile) 0 50%,var(--tile2) 50%);box-shadow:inset 0 1px 0 oklch(0.32 0.005 250),0 1px 1px oklch(0 0 0 / .6)}
  .fl i::after{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:oklch(0.08 0 0)}
  .fl.hi i{color:var(--amber)}
  .rm{font:500 13px Barlow;color:var(--soft);width:150px}.rm .r{display:inline-flex;align-items:center;gap:8px}
  .lamp{width:8px;height:8px;border-radius:50%;background:oklch(0.4 0.01 250)}.lamp.on{background:var(--amber);box-shadow:0 0 10px var(--amber)}
  tr.sel .rm{color:var(--amber);font-weight:600}
  tr.sel td{background:oklch(0.84 0.15 75 / .13)}tr.sel td:first-child{border-radius:4px 0 0 4px;box-shadow:-10px 0 0 oklch(0.84 0.15 75 / .13)}tr.sel td:last-child{border-radius:0 4px 4px 0}tr.sel .fl i{color:var(--amber)}
  .crew{display:grid;grid-template-columns:repeat(4,1fr);gap:13px;margin-top:22px;font-size:13px}.crew b{display:block;font-weight:600}.crew span{color:var(--soft)}
  .window{position:absolute;right:0;top:0;width:500px;height:900px;background:#000}
  .window img{width:100%;height:470px;object-fit:cover}
  .sign{padding:28px 36px;background:oklch(0.97 0.005 95);color:oklch(0.18 0.01 250);height:430px}
  .pl{font-size:16px;color:oklch(0.42 0.01 250)}
  h1{font:700 76px/.95 'Barlow Condensed';letter-spacing:-.005em;margin:6px 0 10px}
  .ln{font-size:19px;line-height:1.45;max-width:38ch}
  dl{display:grid;grid-template-columns:1fr 1fr .6fr;margin-top:20px;border-top:1.5px solid oklch(0.18 0.01 250)}dl div{padding-top:10px}dt{font-size:13px;color:oklch(0.42 0.01 250)}dd{font:700 36px 'Barlow Condensed';font-variant-numeric:tabular-nums}
  .act{display:flex;gap:10px;margin-top:22px}button{font:600 16px Barlow;padding:12px 20px;border-radius:4px;border:0}.go{background:oklch(0.18 0.01 250);color:var(--amber)}.gh{background:none;box-shadow:inset 0 0 0 1.5px oklch(0.18 0.01 250)}
  `, body });
}
