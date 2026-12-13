// 07 · Treasure Hunt — kid-friendly illustrated adventure map
import { page, W, H, lift, T } from './common.mjs';
import { flat } from './geo.mjs';
import { trips, crew, k } from './data.mjs';
const icon = { tul: '🐢', gua: '🦥', alg: '🏖️', mar: '🐪', ice: '🌋', ama: '🍝', gre: '⛵', swi: '🏔️', jap: '🦌', bal: '🐒', ken: '🦁', mal: '🐠', pat: '🐧', tci: '🏝️', cpt: '🐧', nzl: '🥝', cro: '⚓', haw: '🌺' };
export default function () {
  const m = flat({ w: 1000, h: 640, kind: 'ne', pad: 10 });
  const sel = T(trips, 'ken');
  const route = ['tul', 'pat', 'cpt', 'ken', 'mal', 'bal', 'jap'].map((id) => m.pt(T(trips, id)));
  const trail = route.slice(1).map((p, i) => lift(route[i], p, .18)).join(' ');
  const pins = trips.map((t) => { const [x, y] = m.pt(t); const s = t.id === sel.id; return `<g transform="translate(${x},${y})"><ellipse cy="${s ? 22 : 16}" rx="${s ? 16 : 10}" ry="4" fill="#0003"/><circle r="${s ? 24 : 16}" fill="${s ? '#ffcc00' : '#fff'}" stroke="#1d3b2a" stroke-width="3"/><text y="${s ? 9 : 6}" text-anchor="middle" font-size="${s ? 26 : 17}">${icon[t.id]}</text></g>`; }).join('');
  const [sx, sy] = m.pt(sel);
  const kidStars = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
  const body = `
  <div class="sea"></div>
  <svg class="m" width="1000" height="640" viewBox="0 0 1000 640"><path d="${m.land}" fill="#1d3b2a" transform="translate(5,7)"/><path d="${m.land}" fill="#9be36a" stroke="#1d3b2a" stroke-width="3" stroke-linejoin="round"/>
  <path d="${trail}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
  ${pins}<g transform="translate(${sx + 22},${sy - 46})"><path d="M0,0 v36" stroke="#1d3b2a" stroke-width="3"/><path d="M0,0 h28 l-6,8 l6,8 h-28z" fill="#ff4d6d" stroke="#1d3b2a" stroke-width="2.5"/></g>
  <g transform="translate(70,560)" font-family="Lilita One" font-size="18" fill="#fff" stroke="#1d3b2a" stroke-width="5" paint-order="stroke"><text>Here be sharks 🦈</text></g>
  <g transform="translate(560,600)" font-family="Lilita One" font-size="16" fill="#fff" stroke="#1d3b2a" stroke-width="5" paint-order="stroke"><text>Here be overwater villas ✨</text></g>
  </svg>
  <div class="ribbon"><span>The Big Crew Adventure</span></div>
  <div class="panel">
    <div class="badge">🦁 Trip #11</div>
    <h2>Safari + Beach!</h2><div class="sub">Masai Mara, Kenya → Zanzibar · 10 nights</div>
    <div class="ko"><div><b>Kid-o-meter</b><span class="st">${kidStars(5)}</span></div><div><b>Grown-up-o-meter</b><span class="st">${kidStars(4)}</span></div><div><b>Plane time</b><span class="st">🛫🛫🛫🛫</span></div></div>
    <ul><li>🦒 Real lions, zebras &amp; giraffes</li><li>⛺ Sleep in a tent that's a hotel</li><li>🐢 Swim with turtles in Zanzibar</li></ul>
    <div class="cost"><div class="c1"><span>Just the trip</span><b>${k(sel.land)}</b></div><div class="c2"><span>With all the planes</span><b>${k(sel.all)}</b></div></div>
    <div class="btns"><button class="y">⭐ I want this one!</button><button>Maybe</button></div>
  </div>
  <div class="crew">${crew.map((c) => `<div class="cc" style="--c:${c.color}"><div class="av">${c.name.split(' & ').map((n) => `<i>${n[0]}</i>`).join('')}${Array.from({ length: c.kids }, () => '<i class="kid">🧒</i>').join('')}</div><b>${c.name}</b><span>${c.id === 'b' ? '🤔 thinking' : '⭐ picked it!'}</span></div>`).join('')}</div>
  <div class="coins"><span>💰 Treasure chest</span><div class="track"><div class="fill"></div><i style="left:0">🪙</i><i style="left:100%">🪙</i></div><b>$50k → $200k</b></div>`;
  return page({ title: 'Treasure Hunt', fonts: ['Lilita+One', 'Baloo+2:wght@500;600;700;800'], css: `
  body{background:#38b6e0;font-family:'Baloo 2',sans-serif;color:#1d3b2a}
  .sea{position:absolute;inset:0;background:radial-gradient(circle at 20% 30%,#5fd0f0 0 2px,transparent 3px) 0 0/46px 46px,radial-gradient(circle at 70% 70%,#2aa3cf 0 2px,transparent 3px) 0 0/60px 60px}
  .m{position:absolute;left:10px;top:120px}
  .ribbon{position:absolute;left:40px;top:24px;background:#ff4d6d;color:#fff;font:400 40px 'Lilita One';padding:10px 34px;border:4px solid #1d3b2a;border-radius:16px;box-shadow:6px 6px 0 #1d3b2a;transform:rotate(-2deg)}
  .panel{position:absolute;right:36px;top:28px;width:390px;background:#fff8e1;border:4px solid #1d3b2a;border-radius:28px;padding:22px 24px;box-shadow:8px 8px 0 #1d3b2a}
  .badge{display:inline-block;background:#ffcc00;border:3px solid #1d3b2a;border-radius:99px;padding:2px 14px;font-weight:800}
  .panel h2{font:400 44px/1 'Lilita One';margin:10px 0 2px;color:#ff4d6d;text-shadow:3px 3px 0 #1d3b2a33}.sub{font-weight:600;color:#55705f}
  .ko{margin-top:12px;display:grid;gap:4px}.ko div{display:flex;justify-content:space-between;align-items:center;background:#fff;border:2.5px solid #1d3b2a;border-radius:14px;padding:4px 12px}.ko b{font-weight:700}.st{color:#ffb300;font-size:20px;letter-spacing:2px}
  .panel ul{list-style:none;margin:12px 0;font-weight:600;font-size:17px;line-height:1.6}
  .cost{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cost div{border:3px solid #1d3b2a;border-radius:16px;padding:6px 12px}.c1{background:#9be36a}.c2{background:#7fd6ff}.cost span{display:block;font-size:13px;font-weight:700}.cost b{font:400 32px 'Lilita One'}
  .btns{display:flex;gap:10px;margin-top:14px}.btns button{flex:1;font:800 18px 'Baloo 2';padding:10px;border:3px solid #1d3b2a;border-radius:16px;background:#fff;box-shadow:0 5px 0 #1d3b2a}.btns .y{flex:2;background:#ffcc00}
  .crew{position:absolute;left:40px;bottom:26px;display:flex;gap:12px}
  .cc{background:#fff;border:3px solid #1d3b2a;border-radius:20px;padding:8px 14px 8px 8px;display:flex;align-items:center;gap:10px;box-shadow:4px 4px 0 #1d3b2a;flex-wrap:wrap;width:226px}
  .av{display:flex}.av i{width:34px;height:34px;border-radius:50%;background:var(--c);border:2.5px solid #1d3b2a;display:grid;place-items:center;color:#fff;font:400 17px 'Lilita One';font-style:normal;margin-right:-6px}.av .kid{background:#ffcc00;font-size:16px;width:28px;height:28px;margin-top:6px}
  .cc b{font-size:15px;line-height:1.1;margin-left:4px}.cc span{width:100%;font-size:13px;font-weight:700;color:#55705f;margin-top:-6px}
  .coins{position:absolute;right:36px;bottom:30px;width:390px;display:flex;align-items:center;gap:12px;background:#fff;border:3px solid #1d3b2a;border-radius:20px;padding:12px 16px;box-shadow:4px 4px 0 #1d3b2a;font-weight:800}
  .track{position:relative;flex:1;height:12px;border-radius:9px;border:2.5px solid #1d3b2a;background:#eee}.fill{position:absolute;inset:0;border-radius:9px;background:#ffcc00}.track i{position:absolute;top:50%;transform:translate(-50%,-50%);font-style:normal;font-size:24px}
  .coins b{font:400 17px 'Lilita One'}
  `, body });
}
