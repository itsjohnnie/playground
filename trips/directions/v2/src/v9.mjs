// v2 · 09 — Bookshelf: every option is a spine; pull one out to read it
import { page } from './common2.mjs';
import { opts, crew, k, img, yes } from './data3.mjs';
const REG = [['Islands & coast', ['mal', 'kau', 'san', 'bal', 'yuc', 'por', 'cpt']], ['Cities & culture', ['kyo', 'ven', 'mar']], ['Mountains & wild', ['swi', 'ice', 'pat', 'nzl', 'ken']]];
const HUE = { mal: 200, kau: 160, san: 230, bal: 140, yuc: 70, por: 30, cpt: 250, kyo: 15, ven: 55, mar: 45, swi: 180, ice: 210, pat: 260, nzl: 120, ken: 85 };
export default function () {
  const sel = opts.find((o) => o.prop.startsWith('Two villas'));
  const shelf = ([name, ds], si) => {
    const items = opts.filter((o) => ds.includes(o.dest)).sort((a, b) => a.all - b.all);
    return `<div class="sh"><p class="sn">${name}<span>${items.length}</span></p><div class="bk">${items.map((o, i) => {
      const h = HUE[o.dest], w = 40 + Math.round((o.all - 50) / 150 * 16), ht = 198 - ((i * 37 + si * 11) % 4) * 8, s = o === sel;
      const L = 0.32 + ((i + si) % 3) * 0.06;
      return `<div class="sp${s ? ' out' : ''}" style="--w:${w}px;--h:${ht}px;--c:oklch(${L} 0.07 ${h})"><b>${o.prop}</b><i>${k(o.all)}</i>${yes(o) >= 2 ? '<em></em>' : ''}</div>`;
    }).join('')}</div>${items.length < 12 ? '' : ''}<div class="ledge"></div></div>`;
  };
  const body = `
  <header><h1>The summer library</h1><p>${opts.length} options, shelved by kind of trip and ordered by price. Thicker spines cost more. A ribbon means two households already said yes.</p></header>
  <section class="wall">${REG.map(shelf).join('')}</section>
  <aside class="book">
    <div class="cover"><img src="${img(sel)}" alt="Whitewashed houses above the caldera, Cyclades"><div class="sc"></div><p class="t">${sel.prop}</p><p class="s">Cyclades, ${sel.d.country}</p></div>
    <div class="page">
      <p class="lead">${sel.d.line}</p>
      <dl><div><dt>Land only</dt><dd>${k(sel.land)}</dd></div><div><dt>With flights</dt><dd>${k(sel.all)}</dd></div><div><dt>Nights</dt><dd>${sel.d.nights}</dd></div></dl>
      <p class="ct"><b>The catch.</b> ${sel.cat}.</p>
      <p class="vt">${crew.filter((h) => sel.votes[h.id] === 'y').map((h) => h.name).join(', ')} want this one.</p>
      <div class="bt"><button class="p">Put it on our list</button><button>Back on the shelf</button></div>
    </div>
  </aside>`;
  return page({ title: 'Bookshelf', fonts: ['Young Serif', 'Albert Sans:wght@400;500;600;700'], css: `
  :root{--wall:oklch(0.3 0.05 160);--ink:oklch(0.96 0.015 150);--soft:oklch(0.8 0.03 155);--wood:oklch(0.52 0.08 60);--pg:oklch(0.97 0.008 160);--pink:oklch(0.22 0.03 160)}
  body{background:var(--wall);color:var(--ink);font-family:'Albert Sans',sans-serif}
  header{position:absolute;left:64px;top:44px;width:860px;display:flex;align-items:flex-end;gap:36px}
  h1{font:400 48px/1 'Young Serif';letter-spacing:-.02em;white-space:nowrap}
  header p{font-size:16px;line-height:1.45;color:var(--soft);max-width:46ch}
  .wall{position:absolute;left:64px;top:128px;width:860px;display:flex;flex-direction:column;gap:14px}
  .sn{font-size:14px;font-weight:600;color:var(--soft);margin-bottom:8px;display:flex;gap:10px}.sn span{opacity:.7;font-variant-numeric:tabular-nums}
  .bk{display:flex;align-items:flex-end;gap:3px;height:200px;padding-left:4px}
  .ledge{height:12px;background:var(--wood);border-radius:2px;box-shadow:0 8px 14px oklch(0.15 0.03 160 / .5)}
  .sp{position:relative;width:var(--w);height:var(--h);background:var(--c);border-radius:3px 3px 1px 1px;box-shadow:inset -3px 0 0 oklch(0 0 0 / .18),inset 2px 0 0 oklch(1 0 0 / .08);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:10px 0 9px}
  .sp b{writing-mode:vertical-rl;transform:rotate(180deg);font:400 12.5px/1.12 'Young Serif';color:oklch(0.97 0.01 90);text-align:right;max-height:calc(var(--h) - 44px);text-wrap:balance}
  .sp i{font-style:normal;font-size:11.5px;font-weight:600;color:oklch(0.97 0.01 90 / .85)}
  .sp em{position:absolute;top:-2px;right:6px;width:7px;height:26px;background:oklch(0.72 0.17 30);clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)}
  .sp.out{transform:translateY(-26px);outline:2px solid var(--ink);outline-offset:3px}
  .book{position:absolute;right:48px;top:44px;width:420px;background:var(--pg);color:var(--pink);border-radius:6px;overflow:hidden;box-shadow:0 30px 60px oklch(0.12 0.03 160 / .6)}
  .cover{position:relative;height:380px}.cover img{width:100%;height:100%;object-fit:cover}
  .sc{position:absolute;inset:0;background:linear-gradient(to top,oklch(0.15 0.03 160 / .85),transparent 55%)}
  .t{position:absolute;left:28px;bottom:50px;font:400 36px/1.05 'Young Serif';color:var(--pg)}
  .s{position:absolute;left:28px;bottom:22px;font-size:15px;color:oklch(0.9 0.02 150)}
  .page{padding:24px 28px}
  .lead{font:400 19px/1.4 'Young Serif'}
  dl{display:grid;grid-template-columns:1fr 1fr auto;gap:16px;margin:22px 0 18px;padding-top:12px;border-top:1px solid oklch(0.22 0.03 160 / .2)}
  dt{font-size:13px;color:oklch(0.42 0.03 160)}dd{font-size:26px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .ct,.vt{font-size:15px;line-height:1.45;color:oklch(0.35 0.03 160)}.ct b{color:var(--pink)}.vt{margin-top:8px}
  .bt{display:flex;gap:10px;margin-top:22px}
  button{font:600 15px 'Albert Sans';border:0;border-radius:999px;padding:12px 18px;background:oklch(0.92 0.015 160);color:var(--pink)}
  button.p{background:var(--wall);color:var(--pg)}
  `, body });
}
