// v2 · 06 — Contact Sheet: every trip a frame on a strip of film; votes in grease pencil
import { page } from './common2.mjs';
import { opts, crew, k, img, yes } from './data3.mjs';
export default function () {
  const sel = opts.find((o) => o.prop.startsWith('Caldera villa, Oia'));
  const FW = 128, FH = 78, PER = 6;
  const crops = [['50% 50%', 1], ['20% 60%', 1.35], ['80% 35%', 1.55]];
  const seen = {};
  const strips = [];
  for (let i = 0; i < opts.length; i += PER) strips.push(opts.slice(i, i + PER));
  const ini = { j: 'J', t: 'T', g: 'G', b: 'B' };
  const frame = (o) => {
    const y = yes(o), s = o === sel;
    const who = Object.entries(o.votes).filter(([, v]) => v === 'y').map(([h]) => ini[h]).join('');
    const c = crops[(seen[o.dest] = (seen[o.dest] ?? -1) + 1) % 3];
    return `<div class="fr${s ? ' sel' : ''}"><span class="ph"><img src="${img(o)}" alt="" style="object-position:${c[0]};transform:scale(${c[1]});transform-origin:${c[0]}"></span>${s ? '<svg class="box" viewBox="0 0 150 100" preserveAspectRatio="none"><path d="M4,8 L146,3 L144,95 L6,97 Z M2,12 L14,5"/></svg>' : ''}<span class="no">${String(o.n).padStart(2, '0')}</span>
      ${y >= 2 ? `<svg class="ring" viewBox="0 0 150 108"><path d="M75,6 C128,4 146,30 143,56 C140,88 104,103 70,102 C30,101 6,84 7,54 C8,26 34,9 82,8" /></svg>` : ''}
      ${who ? `<span class="gp">${who.split('').join(' ')}</span>` : ''}</div>`;
  };
  const sheet = strips.map((st, si) => `<div class="strip"><div class="edge">${st.map((o) => `<span>${o.n}<i>▸</i>${o.n}A</span>`).join('')}</div><div class="frames">${st.map(frame).join('')}${Array.from({ length: PER - st.length }, () => '<div class="fr blank"></div>').join('')}</div><div class="edge b">${st.map((o) => `<span>${o.d.name}</span>`).join('')}</div></div>`).join('');
  const body = `
  <section class="table">
    <header><h1>Contact sheet<span>32 frames · summer 2027</span></h1>
      <nav><span class="on">All 32</span><span>One house only</span><span>Under $150k</span><span>Circled</span></nav></header>
    <div class="sheet">${sheet}</div>
    <p class="key"><b>Grease pencil:</b> initials are who said yes; a ring means two households or more. ${crew.map((c) => `${c.a[0]} ${c.name}`).join(' · ')}</p>
  </section>
  <aside class="print">
    <div class="paper"><img src="${img(sel)}" alt="White houses and blue domes above the caldera at Oia, Santorini"></div>
    <div class="cap">
      <p class="fno">Frame ${sel.n} · ${sel.d.country}</p>
      <h2>${sel.prop}</h2>
      <p class="ln">A cliff house above the caldera with a plunge pool for the kids. Sunsets from the terrace, so we skip the crowds in the lanes.</p>
      <dl><div><dt>Land only</dt><dd>${k(sel.land)}</dd></div><div><dt>With flights</dt><dd>${k(sel.all)}</dd></div></dl>
      <p class="catch"><b>Catch</b> ${sel.cat}</p>
      <div class="act"><button class="go">Circle it</button><button>Cross it out</button></div>
    </div>
  </aside>`;
  return page({ title: 'Contact Sheet', fonts: ['Schibsted+Grotesk:wght@400;500;600;700', 'Reenie+Beanie'], css: `
  :root{--paper:oklch(0.965 0 0);--ink:oklch(0.18 0 0);--film:oklch(0.14 0.005 60);--edge:oklch(0.72 0.15 55);--grease:oklch(0.55 0.21 27);--soft:oklch(0.45 0 0)}
  body{background:var(--paper);color:var(--ink);font-family:'Schibsted Grotesk',sans-serif}
  .table{position:absolute;left:40px;top:28px;width:900px}
  header{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:16px}
  h1{font-size:30px;font-weight:700;letter-spacing:-.02em;display:flex;align-items:baseline;gap:14px}h1 span{font-size:15px;font-weight:400;color:var(--soft);letter-spacing:0}
  nav{display:flex;gap:4px;font-size:14px;font-weight:500}nav span{padding:7px 12px;border-radius:999px;color:var(--soft)}nav .on{background:var(--ink);color:var(--paper)}
  .sheet{display:flex;flex-direction:column;gap:10px}
  .strip{background:var(--film);padding:3px 10px;border-radius:2px;box-shadow:0 1px 0 oklch(0 0 0 / .2)}
  .strip:nth-child(odd){transform:rotate(-.25deg)}.strip:nth-child(even){transform:rotate(.2deg) translateX(4px)}
  .edge{display:grid;grid-template-columns:repeat(6,1fr);font:600 8.5px/12px 'Schibsted Grotesk';color:var(--edge);letter-spacing:.08em;background:radial-gradient(circle,oklch(0.96 0 0) 2.2px,transparent 2.6px) 0 50%/11px 12px repeat-x;padding:0 2px}
  .edge span{background:var(--film);width:fit-content;padding:0 4px}.edge i{font-style:normal;margin:0 3px}
  .edge.b span{font-weight:500;letter-spacing:.02em;color:oklch(0.62 0.1 55)}
  .frames{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:3px 0}
  .fr{position:relative;height:${FH}px}.ph{position:absolute;inset:0;overflow:hidden}.fr img{width:100%;height:100%;object-fit:cover;filter:saturate(.92) contrast(1.02)}.fr.blank{background:oklch(0.1 0 0)}
  .no{position:absolute;left:4px;top:3px;font:600 9px 'Schibsted Grotesk';color:oklch(1 0 0 / .85);text-shadow:0 1px 2px #000}
  .ring{position:absolute;inset:-9px -10px;width:calc(100% + 20px);height:calc(100% + 18px);overflow:visible;pointer-events:none}
  .ring path{fill:none;stroke:var(--grease);stroke-width:3.2;stroke-linecap:round;opacity:.92}
  .gp{position:absolute;right:5px;bottom:-1px;font:400 26px/1 'Reenie Beanie';color:oklch(0.97 0.02 30);text-shadow:0 0 3px var(--grease),0 0 1px var(--grease);transform:rotate(-6deg)}
  .box{position:absolute;inset:-7px;width:calc(100% + 14px);height:calc(100% + 14px);overflow:visible}.box path{fill:none;stroke:oklch(0.97 0.02 90);stroke-width:3.5;stroke-linejoin:round}
  .key{margin-top:16px;font-size:13px;color:var(--soft);max-width:80ch}.key b{color:var(--ink);font-weight:600}
  .print{position:absolute;right:40px;top:28px;width:428px}
  .paper{background:#fff;padding:12px 12px 12px;box-shadow:0 1px 2px oklch(0 0 0 / .12),0 18px 40px oklch(0 0 0 / .14);transform:rotate(.8deg)}
  .paper img{width:100%;height:300px;object-fit:cover}
  .cap{padding:24px 6px 0}
  .fno{font-size:13px;color:var(--soft)}
  h2{font-size:36px;font-weight:700;letter-spacing:-.025em;line-height:1.02;margin:6px 0 10px}
  .ln{font-size:16px;line-height:1.5;max-width:40ch}
  dl{display:grid;grid-template-columns:1fr 1fr;margin-top:18px;border-top:1.5px solid var(--ink)}dl div{padding-top:10px}dt{font-size:13px;color:var(--soft)}dd{font-size:32px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .catch{margin-top:14px;font-size:16px;padding:10px 12px;background:oklch(0.93 0 0)}.catch b{font-weight:600;margin-right:8px}
  .act{display:flex;gap:10px;margin-top:18px}button{font:600 16px 'Schibsted Grotesk';padding:12px 18px;border-radius:999px;border:0;background:none;box-shadow:inset 0 0 0 1.5px var(--ink)}button.go{background:var(--grease);color:#fff;box-shadow:none}
  `, body });
}
