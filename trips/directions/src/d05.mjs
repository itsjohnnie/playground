// 05 · Postcards — sunny, pinned postcards with string
import { page, W, H, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
const scenes = {
  tul: ['#ffd36e', '#ff8fa3', '#18c4c9', '#0e9aa7'], jap: ['#ffe1e8', '#ffb3c7', '#e85d75', '#3d2c4e'], ice: ['#cfe8ff', '#9cc7f0', '#5c7fa8', '#2b3f5c'], ama: ['#ffcf8f', '#ff9f6e', '#2a7fd4', '#155ea8'], ken: ['#ffd27a', '#f4a13c', '#c56b2d', '#5b3a1e'], mal: ['#bff5ff', '#7ee3f0', '#1ec2d6', '#0b97b0'], pat: ['#e5f1ff', '#b6cde8', '#6a8db3', '#3b5375'],
};
export default function () {
  const m = flat({ w: W, h: 760, kind: 'ne', pad: 0, extent: [[-40, 120], [W + 40, 900]] });
  const sel = T(trips, 'mal');
  const cards = [
    ['tul', 60, 520, -6], ['ice', 330, 108, 4], ['ama', 610, 150, -3], ['jap', 1130, 150, 5], ['ken', 760, 560, 3], ['mal', 1010, 430, -4], ['pat', 330, 600, 6],
  ];
  const string = cards.map(([id, x, y]) => { const [px, py] = m.pt(T(trips, id)); return `<path d="M${x + 110},${y + 8} Q${(x + 110 + px) / 2},${Math.max(y, py) + 40} ${px},${py}" stroke="#c2410c" stroke-width="1.3" fill="none" opacity=".6"/>`; }).join('');
  const pins = trips.map((t) => { const [x, y] = m.pt(t); return `<g transform="translate(${x},${y})"><circle r="9" fill="#fff" stroke="#1e293b" stroke-width="2.5"/><circle r="4" fill="#ff5a36"/></g>`; }).join('');
  const card = ([id, x, y, r]) => { const t = T(trips, id); const c = scenes[id]; const s = id === sel.id; return `<div class="pc ${s ? 'sel' : ''}" style="left:${x}px;top:${y}px;transform:rotate(${r}deg)"><i class="pin"></i><div class="ph" style="background:linear-gradient(${c[0]},${c[1]} 55%,${c[2]} 56%,${c[3]})"><span class="sun"></span><span class="hill" style="background:${c[3]}"></span><b>Greetings from</b><h4>${t.name.split(' ')[0].replace('Masai', 'Kenya')}</h4></div><div class="meta"><span>${t.nights} nights</span><strong>${k(t.all)}</strong></div>${s ? `<div class="votes">${crew.map((c, i) => `<i style="background:${c.color}">${i < 4 ? '♥' : ''}</i>`).join('')}<em>everyone ♥ this</em></div>` : ''}</div>`; };
  const body = `
  <svg class="m" width="${W}" height="${H}"><defs><pattern id="w" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0,10 Q10,4 20,10 T40,10" fill="none" stroke="#ffffff55" stroke-width="1.5"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#w)"/><path d="${m.land}" fill="#d4e8a3" stroke="#1e293b" stroke-width="7" stroke-linejoin="round" opacity=".12" transform="translate(4,6)"/><path d="${m.land}" fill="#fff3c4" stroke="#1e293b" stroke-width="2" stroke-linejoin="round"/>${string}${pins}</svg>
  <header><div class="logo">Wish you were <em>here!</em></div>
  <nav><span class="on">Map</span><span>All 18 trips</span><span>Shortlist ♥ 5</span></nav>
  <div class="crew">${crew.map((c) => `<span style="--c:${c.color}">${c.short}${c.kids ? `<sup>+${c.kids}</sup>` : ''}</span>`).join('')}</div></header>
  ${cards.map(card).join('')}
  <div class="bar"><div class="b1"><span>💸 Budget</span><div class="sl"><i></i><b style="left:0"></b><b style="left:100%"></b></div><strong>$50k – $200k</strong></div><div class="tg"><span class="on">✈️ With flights</span><span>🏝️ Just the trip</span></div><div class="sh">🎲 Surprise us</div></div>`;
  return page({ title: 'Postcards', fonts: ['Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800', 'Pacifico'], css: `
  body{background:#6cc7f2;font-family:'Bricolage Grotesque',sans-serif;color:#1e293b}
  .m{position:absolute;inset:0}
  header{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:30px;padding:24px 40px}
  .logo{font:800 30px 'Bricolage Grotesque';letter-spacing:-.03em;color:#fff;text-shadow:3px 3px 0 #1e293b}.logo em{font-family:Pacifico;font-weight:400;color:#ffd84d}
  nav{display:flex;gap:6px;background:#fff;border:2.5px solid #1e293b;border-radius:99px;padding:4px;box-shadow:3px 3px 0 #1e293b}nav span{padding:8px 16px;border-radius:99px;font-weight:700;font-size:14px}nav .on{background:#1e293b;color:#fff}
  .crew{margin-left:auto;display:flex;gap:8px}.crew span{position:relative;width:48px;height:48px;border-radius:50%;background:var(--c);border:2.5px solid #1e293b;display:grid;place-items:center;color:#fff;font-weight:800;font-size:13px;box-shadow:3px 3px 0 #1e293b}.crew sup{position:absolute;right:-6px;top:-6px;background:#ffd84d;color:#1e293b;border:2px solid #1e293b;border-radius:99px;font-size:10px;padding:1px 4px}
  .pc{position:absolute;width:220px;background:#fff;padding:10px 10px 12px;border-radius:6px;box-shadow:0 14px 24px #1e293b33,0 2px 0 #1e293b22;border:2px solid #1e293b}
  .pc.sel{width:260px;z-index:3;box-shadow:8px 8px 0 #1e293b}
  .pin{position:absolute;left:50%;top:-10px;width:20px;height:20px;border-radius:50%;background:#ff5a36;border:2.5px solid #1e293b;transform:translateX(-50%);box-shadow:inset -3px -3px 0 #0002}
  .ph{height:120px;border-radius:3px;position:relative;overflow:hidden;padding:12px;color:#fff}.pc.sel .ph{height:150px}
  .sun{position:absolute;right:18px;top:14px;width:30px;height:30px;border-radius:50%;background:#fff6}
  .hill{position:absolute;left:-10px;right:30%;bottom:-20px;height:60px;border-radius:50%;opacity:.6}
  .ph b{position:relative;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;text-shadow:0 1px 2px #0005}.ph h4{position:relative;font:400 30px Pacifico;line-height:1.2;text-shadow:2px 2px 0 #1e293b88}
  .meta{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-weight:700;font-size:14px}.meta span{color:#64748b}.meta strong{background:#ffd84d;border:2px solid #1e293b;border-radius:99px;padding:2px 10px}
  .votes{display:flex;align-items:center;gap:4px;margin-top:8px;border-top:2px dashed #e2e8f0;padding-top:8px}.votes i{width:22px;height:22px;border-radius:50%;color:#fff;display:grid;place-items:center;font-style:normal;font-size:11px;border:2px solid #1e293b}.votes em{font-style:normal;font-size:13px;font-weight:700;margin-left:6px;color:#e11d48}
  .bar{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);display:flex;gap:12px;align-items:center;background:#fff;border:2.5px solid #1e293b;border-radius:22px;padding:10px 12px;box-shadow:5px 5px 0 #1e293b;font-weight:700;font-size:14px;z-index:5;white-space:nowrap}
  .b1{display:flex;align-items:center;gap:12px;padding:0 8px}.sl{position:relative;width:200px;height:8px;border-radius:9px;background:#e2e8f0;border:2px solid #1e293b}.sl i{position:absolute;inset:0;background:#ff5a36;border-radius:9px}.sl b{position:absolute;top:50%;width:22px;height:22px;border-radius:50%;background:#ffd84d;border:2.5px solid #1e293b;transform:translate(-50%,-50%)}
  .tg{display:flex;background:#f1f5f9;border-radius:14px;padding:3px}.tg span{padding:8px 12px;border-radius:11px}.tg .on{background:#1e293b;color:#fff}
  .sh{padding:10px 14px;border-radius:14px;background:#ff5a36;color:#fff;border:2px solid #1e293b}
  `, body });
}
