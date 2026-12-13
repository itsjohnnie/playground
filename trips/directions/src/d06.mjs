// 06 · Editorial — travel-magazine issue
import { page, W, H, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
export default function () {
  const m = flat({ w: 820, h: 430, kind: 'robinson', pad: 4, detail: true });
  const sel = T(trips, 'jap');
  const sorted = trips.slice().sort((a, b) => a.all - b.all);
  const pins = sorted.map((t, i) => { const [x, y] = m.pt(t); const s = t.id === sel.id; return `<g transform="translate(${x},${y})"><circle r="${s ? 11 : 8}" fill="${s ? '#d9381e' : '#111'}"/><text y="3.2" text-anchor="middle" font-size="${s ? 10 : 8.5}" font-family="Inter" font-weight="600" fill="#f4f1ea">${String(i + 1).padStart(2, '0')}</text></g>`; }).join('');
  const body = `
  <div class="mast"><span>Vol. I — Nº 1</span><b>The Crew Review</b><span>Summer 2027 · The Travel Issue</span></div>
  <div class="hed"><h1>Eleven of us.<br>Eighteen places.<br><em>One summer.</em></h1>
  <p class="dek">A field guide to every trip on the table — from a $54k week of cenotes in Tulum to a $199k overwater fantasy in the Maldives. Read, argue, vote.</p></div>
  <div class="map"><svg width="820" height="430" viewBox="0 0 820 430"><path d="${m.grat}" fill="none" stroke="#d8d2c4" stroke-width=".6"/><path d="${m.land}" fill="#e6e0d2" stroke="#111" stroke-width=".5"/>${pins}</svg>
  <div class="cap"><b>Fig. 1</b> Every destination in this issue, numbered from least to most expensive, flights included.</div></div>
  <aside class="toc"><div class="th"><span>In this issue</span><span class="sw"><b>All-in</b> / Land</span></div>
  <ol>${sorted.map((t, i) => `<li class="${t.id === sel.id ? 's' : ''}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${t.name}<small>${t.country}</small></span><span class="p">${k(t.all)}</span></li>`).join('')}</ol></aside>
  <div class="feat"><div class="kick">Cover story · Nº 15</div><h2>Tokyo → Kyoto</h2><p><span class="dc">T</span>welve nights, two bullet trains, one ryokan with a private onsen big enough for all of us. The kids feed deer in Nara; the adults eat their way through Nishiki market.</p>
  <div class="facts"><div><span>Land</span><b>${k(sel.land)}</b></div><div><span>All-in</span><b>${k(sel.all)}</b></div><div><span>Per couple</span><b>~$46k</b></div></div>
  <blockquote>“If we’re going big, this is the one.”<cite>— Tommy</cite></blockquote></div>
  <div class="foot"><div class="rng"><span>Budget</span><div class="r"><i></i></div><span>$50k</span><span>—</span><span>$200k</span></div><div class="by">${crew.map((c) => c.name).join(' · ')}</div></div>`;
  return page({ title: 'Editorial', fonts: ['Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,500;1,9..144,300;1,9..144,500', 'Inter:wght@400;500;600'], css: `
  body{background:#f4f1ea;color:#111;font-family:Inter,sans-serif}
  .mast{position:absolute;left:48px;right:48px;top:26px;display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #111;padding-bottom:10px;font-size:12px;letter-spacing:.04em}.mast b{font:500 30px Fraunces;letter-spacing:-.01em}
  .hed{position:absolute;left:48px;top:96px;width:560px}
  h1{font:300 62px/0.98 Fraunces;letter-spacing:-.035em}h1 em{font-style:italic;color:#d9381e}
  .dek{font:300 italic 18px/1.45 Fraunces;margin-top:16px;color:#333;width:500px}
  .map{position:absolute;left:30px;top:410px}
  .cap{font-size:11px;color:#555;margin:6px 0 0 18px;width:500px}.cap b{color:#111;margin-right:6px}
  .toc{position:absolute;right:48px;top:96px;width:300px;border-left:1px solid #111;padding-left:20px}
  .th{display:flex;justify-content:space-between;font-size:11px;text-transform:uppercase;letter-spacing:.12em;padding-bottom:8px;border-bottom:1px solid #111}.sw{color:#888}.sw b{color:#111}
  .toc ol{list-style:none}.toc li{display:grid;grid-template-columns:28px 1fr auto;align-items:baseline;padding:4.5px 0;border-bottom:1px solid #d8d2c4;font-size:13px}
  .toc .n{font-size:10px;font-weight:600;color:#888}.toc .t small{display:block;font-size:10px;color:#888;margin-top:1px}.toc .p{font:500 15px Fraunces}
  .toc li.s{color:#d9381e}.toc li.s .n,.toc li.s small{color:#d9381e}
  .feat{position:absolute;left:660px;top:96px;width:400px}
  .kick{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#d9381e;font-weight:600}
  .feat h2{font:500 46px/1 Fraunces;letter-spacing:-.03em;margin:8px 0 12px}
  .feat p{font:300 16px/1.55 Fraunces;color:#222}.dc{float:left;font:500 56px/0.8 Fraunces;margin:6px 8px 0 0;color:#d9381e}
  .facts{display:flex;gap:28px;margin-top:16px;padding:12px 0;border-top:1px solid #111;border-bottom:1px solid #111}.facts span{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:#888}.facts b{font:500 26px Fraunces}
  blockquote{font:300 italic 22px/1.3 Fraunces;margin-top:16px}cite{display:block;font:500 11px Inter;font-style:normal;letter-spacing:.1em;text-transform:uppercase;margin-top:6px;color:#888}
  .foot{position:absolute;left:870px;bottom:34px;width:190px;font-size:11px}
  .rng{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:500}.rng>span:first-child{width:100%;text-transform:uppercase;letter-spacing:.12em;color:#888}.r{width:100%;height:2px;background:#111;position:relative;margin:6px 0}.r::before,.r::after{content:'';position:absolute;top:-5px;width:2px;height:12px;background:#111}.r::after{right:0}
  .by{margin-top:14px;color:#888;line-height:1.5}
  `, body });
}
