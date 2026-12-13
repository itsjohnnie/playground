// v2 · 08 — Swipe: phone-first, one option at a time, matches when the group agrees
import { page } from './common2.mjs';
import { opts, crew, k, img, yes } from './data3.mjs';
export default function () {
  const find = (s) => opts.find((o) => o.prop.startsWith(s));
  const a = find('Caldera'), b = find('Ryokan'), c = opts.find((o) => o.dest === 'ken'), d = opts.find((o) => o.dest === 'bal');
  const done = 11, total = opts.length;
  const ini = (h) => h.a[0] + h.b[0];
  const card = (o, cls, extra = '') => `<article class="cd ${cls}"><img src="${img(o)}" alt="">
    <div class="sc"></div>${extra}
    <div class="tx"><p class="pl">${o.d.name === o.d.country ? o.d.place : o.d.name + ', ' + o.d.country} · ${o.d.nights} nights</p><h2>${o.prop}</h2>
    <p class="pr"><b>${k(o.land)}</b> land <span>·</span> <b>${k(o.all)}</b> with flights</p>
    <p class="ct">Catch: ${o.cat}</p></div></article>`;
  const bar = (n) => `<div class="prog"><i style="width:${(n / total) * 100}%"></i></div><p class="cnt">${n} of ${total}</p>`;
  const phone1 = `<div class="ph">
    <div class="top"><p class="me">Bruno &amp; Sabella</p>${bar(done)}</div>
    <div class="stack">${card(d, 'back2')}${card(c, 'back')}${card(a, 'front')}</div>
    <div class="acts"><button class="no" aria-label="Not for us">✕</button><button class="mb">Maybe</button><button class="ys" aria-label="We’d go">♥</button></div></div>`;
  const phone2 = `<div class="ph">
    <div class="top"><p class="me">Bruno &amp; Sabella</p>${bar(done + 1)}</div>
    <div class="stack">${card(d, 'back')}${card(b, 'front drag', '<p class="stamp">We’d go</p>')}</div>
    <div class="acts"><button class="no">✕</button><button class="mb">Maybe</button><button class="ys on">♥</button></div></div>`;
  const ms = opts.filter((o) => yes(o) >= 2).sort((x, y) => yes(y) - yes(x));
  const phone3 = `<div class="ph mt">
    <div class="hero"><img src="${img(b)}" alt=""><div class="sc"></div><p class="big">It’s a match.</p><p class="who">Three of four households said yes to <b>${b.prop}</b>.</p>
    <div class="faces">${crew.map((h) => `<span class="${b.votes[h.id] === 'y' ? '' : 'off'}">${ini(h)}</span>`).join('')}</div></div>
    <h3>Most liked so far</h3>
    <ol>${ms.map((o) => `<li><img src="${img(o)}" alt=""><div><b>${o.prop}</b><span>${o.d.name} · ${k(o.all)} all-in</span></div><em>${yes(o)}/4</em></li>`).join('')}</ol></div>`;
  const body = `
  <header><h1>One trip at a time.</h1><p>Each household swipes through all ${total} options on their phone, privately. When three of four households like the same place, it lands on the shortlist. Nobody sees a no.</p></header>
  <section class="row">
    <figure>${phone1}<figcaption>Swipe right if you’d go, left if not.</figcaption></figure>
    <figure>${phone2}<figcaption>Prices stay on the card. Nobody has to ask.</figcaption></figure>
    <figure>${phone3}<figcaption>The shortlist builds itself.</figcaption></figure>
  </section>`;
  return page({ title: 'Swipe', fonts: ['Rethink Sans:wght@400;500;600;700;800'], css: `
  :root{--bg:oklch(0.9 0.13 95);--ink:oklch(0.22 0.03 70);--soft:oklch(0.38 0.05 75);--wh:oklch(0.99 0.005 95);--no:oklch(0.6 0.2 25);--yes:oklch(0.55 0.15 150)}
  body{background:var(--bg);color:var(--ink);font-family:'Rethink Sans',sans-serif}
  header{position:absolute;left:64px;top:110px;width:330px}
  h1{font-size:64px;line-height:.98;font-weight:800;letter-spacing:-.035em}
  header p{margin-top:22px;font-size:17px;line-height:1.5;color:var(--soft)}
  .row{position:absolute;left:430px;top:48px;display:flex;gap:44px}
  figure{display:flex;flex-direction:column;align-items:center;gap:16px}
  figcaption{font-size:15px;font-weight:500;color:var(--soft);width:290px;text-align:center}
  .ph{width:290px;height:720px;border-radius:44px;background:var(--wh);box-shadow:0 0 0 9px var(--ink),0 30px 60px oklch(0.3 0.08 80 / .35);overflow:hidden;position:relative;display:flex;flex-direction:column;padding:22px 16px 18px}
  .top{padding:16px 4px 10px}.me{font-weight:700;font-size:15px}
  .prog{height:5px;border-radius:9px;background:oklch(0.9 0.02 90);margin-top:10px}.prog i{display:block;height:100%;border-radius:9px;background:var(--ink)}
  .cnt{font-size:12.5px;color:var(--soft);margin-top:6px}
  .stack{position:relative;flex:1}
  .cd{position:absolute;inset:0;border-radius:22px;overflow:hidden;background:var(--ink)}
  .cd img{width:100%;height:100%;object-fit:cover}
  .cd.back{transform:translateY(10px) scale(.95);opacity:.7}.cd.back2{transform:translateY(20px) scale(.9);opacity:.4}
  .cd.drag{transform:translate(34px,-6px) rotate(7deg);box-shadow:0 18px 30px oklch(0.2 0.03 70 / .35)}
  .sc{position:absolute;inset:0;background:linear-gradient(to top,oklch(0.15 0.02 70 / .92) 0%,oklch(0.15 0.02 70 / .5) 38%,transparent 62%)}
  .tx{position:absolute;left:18px;right:18px;bottom:16px;color:var(--wh)}
  .pl{font-size:13px;opacity:.85}
  .cd h2{font-size:25px;line-height:1.05;font-weight:800;letter-spacing:-.02em;margin:5px 0 8px}
  .pr{font-size:14px}.pr b{font-size:17px;font-weight:700}.pr span{opacity:.6}
  .ct{font-size:13px;margin-top:6px;opacity:.85}
  .stamp{position:absolute;top:26px;left:20px;transform:rotate(-12deg);font-weight:800;font-size:28px;color:var(--wh);background:var(--yes);padding:4px 14px;border-radius:10px}
  .acts{display:flex;justify-content:center;align-items:center;gap:18px;padding-top:16px}
  button{font:inherit;border:0;border-radius:999px;cursor:pointer}
  .no,.ys{width:58px;height:58px;font-size:24px;background:var(--wh);box-shadow:0 0 0 2px oklch(0.88 0.02 90)}
  .no{color:var(--no)}.ys{color:var(--yes)}.ys.on{background:var(--yes);color:var(--wh);box-shadow:none}
  .mb{height:44px;padding:0 20px;font-size:15px;font-weight:600;background:oklch(0.94 0.03 92);color:var(--ink)}
  .mt{padding:0}
  .hero{position:relative;height:330px;color:var(--wh)}.hero img{width:100%;height:100%;object-fit:cover}
  .big{position:absolute;left:20px;bottom:86px;font-size:38px;font-weight:800;letter-spacing:-.03em}
  .who{position:absolute;left:20px;right:20px;bottom:52px;font-size:14px;line-height:1.35}
  .faces{position:absolute;left:20px;bottom:16px;display:flex}
  .faces span.off{opacity:.45;background:var(--wh)}.faces span{width:30px;height:30px;border-radius:50%;background:var(--bg);color:var(--ink);font-size:11.5px;font-weight:700;display:grid;place-items:center;margin-right:4px;box-shadow:0 0 0 2px var(--ink)}
  .mt h3{font-size:15px;font-weight:700;padding:16px 20px 6px}
  ol{list-style:none;padding:0 20px}
  li{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:center;padding:9px 0;border-top:1px solid oklch(0.9 0.02 90)}
  li img{width:44px;height:44px;border-radius:10px;object-fit:cover}
  li b{display:block;font-size:14px;font-weight:600;line-height:1.2}li span{font-size:12.5px;color:var(--soft)}
  li em{font-style:normal;font-weight:700;font-size:14px}
  `, body });
}
