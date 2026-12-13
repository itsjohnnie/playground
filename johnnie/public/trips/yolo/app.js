// Summer 2027: the trip picker.
// Every household opens its own link (…/trips/yolo/#k=<key>). The key is kept on
// the device and sent to two Supabase functions; the host's key also returns prices.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { W, H, LAND, project } from './land.js';

const app = document.getElementById('app');
const KEY_STORE = 'trip27.key';
const MODE_STORE = 'trip27.mode';
const DESK = matchMedia('(min-width: 960px)');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

// ── state ────────────────────────────────────────────
const S = {
  key: null, board: null, mode: localStorage.getItem(MODE_STORE) || 'map',
  sel: null, deckAt: 0, deckIds: [], busy: false, dragging: false,
};

// ── helpers ──────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const photo = (o) => `photos/${encodeURIComponent(o.id)}.jpg`;
const thumb = (o) => `thumbs/${encodeURIComponent(o.id)}.jpg`;
const money = (r, est) => (r ? `${est ? '~' : ''}$${r[0]}${r[1] ? '–' + r[1] : ''}k` : '');
const top = (r) => (r ? r[r.length - 1] : 0);
const ON = { restaurant: 'Restaurant', chef: 'Chef', nanny: 'Nanny', spa: 'Spa' };
const ICON = {
  x: '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M5 5l12 12M17 5L5 17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  heart: '<svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20s-8.5-5.2-8.5-11A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.5 3c0 5.8-8.5 11-8.5 11z" fill="currentColor"/></svg>',
  lock: '<svg width="11" height="13" viewBox="0 0 11 13" aria-hidden="true"><rect x=".75" y="5.25" width="9.5" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.75 5.25V3.5a2.75 2.75 0 0 1 5.5 0v1.75" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
};
const onlyYou = '<span class="only">' + ICON.lock + ' Only you see this</span>';
const me = () => S.board.me;
const isHost = () => !!S.board?.me?.host;
const opts = () => S.board.options;
const byId = (id) => opts().find((o) => o.id === id);
const hh = () => S.board.households;
const vote = (hid, oid) => S.board.votes?.[hid]?.[oid] || null;
const myVote = (oid) => vote(me().id, oid);
const yesFrom = (o) => hh().filter((h) => vote(h.id, o.id) === 'yes');
const pair = (h) => `${esc(h.a)} &amp; ${esc(h.b)}`;

let toastT;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200);
}

// ── api ──────────────────────────────────────────────
async function rpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, ...(SUPABASE_ANON_KEY.startsWith('eyJ') ? { Authorization: `Bearer ${SUPABASE_ANON_KEY}` } : {}) },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.message || res.statusText); err.status = res.status; err.code = body.code; throw err;
  }
  return res.json();
}
const loadBoard = () => rpc('trip27_board', { p_key: S.key });
const sendVote = (oid, v) => rpc('trip27_vote', { p_key: S.key, p_option: oid, p_vote: v });

// ── boot ─────────────────────────────────────────────
function readKey() {
  const m = location.hash.match(/[#&]k=([0-9a-f-]{36})/i);
  if (m) {
    localStorage.setItem(KEY_STORE, m[1].toLowerCase());
    history.replaceState(null, '', location.pathname + location.search); // keep the key out of the address bar
  }
  return localStorage.getItem(KEY_STORE);
}

function screen(title, body) { app.innerHTML = `<div class="note"><h1>${title}</h1><p>${body}</p></div>`; }

async function boot() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return screen('Almost ready', 'The trip isn’t connected to its database yet. Johnnie will send you a link once it is.');
  S.key = readKey();
  if (!S.key) return screen('Summer 2027', 'Open the link Johnnie sent you. Each household has its own.');
  try {
    S.board = await loadBoard();
  } catch (e) {
    if (e.code === '28000' || e.status === 400) {
      localStorage.removeItem(KEY_STORE);
      return screen('That link didn’t work', 'Ask Johnnie for your household’s link and open it again on this phone.');
    }
    return screen('Couldn’t load the beaches', 'Check your connection and reload the page.');
  }
  if (!['map', 'swipe', 'answers'].includes(S.mode)) S.mode = 'map';
  S.sel = opts()[0]?.id;
  resetDeck();
  render();
  setInterval(refresh, 30000);
  addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refresh());
  DESK.addEventListener('change', render);
  new ResizeObserver(() => S.mode === 'map' && layoutPins()).observe(document.body);
}

async function refresh() {
  if (!S.board || S.dragging || S.busy || document.visibilityState !== 'visible') return;
  try {
    const b = await loadBoard();
    if (S.dragging || S.busy) return;
    const changed = JSON.stringify(b) !== JSON.stringify(S.board);
    S.board = b;
    if (changed && S.mode !== 'swipe') render();
  } catch { /* quiet: try again next time */ }
}

// ── voting ───────────────────────────────────────────
async function setVote(oid, v) {
  const prev = myVote(oid);
  if (prev === v) v = null; // tapping the active answer clears it
  S.board.votes[me().id] = { ...(S.board.votes[me().id] || {}) };
  if (v) S.board.votes[me().id][oid] = v; else delete S.board.votes[me().id][oid];
  S.busy = true;
  try { await sendVote(oid, v); }
  catch {
    if (prev) S.board.votes[me().id][oid] = prev; else delete S.board.votes[me().id][oid];
    toast('That didn’t save. Check your connection and try again.');
    render();
  } finally { S.busy = false; }
  return v;
}

// ── render ───────────────────────────────────────────
function header() {
  const n = opts().length;
  const modes = [['map', 'Map'], ['swipe', 'One by one'], ['answers', 'Answers']];
  return `<header class="topbar">
    <div class="mark">Summer 2027</div>
    ${S.mode === 'map' ? `<p class="intro">${n === 13 ? 'Thirteen' : n} beaches, ten nights, June 21 to July 1. Tap a photo to see who sleeps where.</p>` : ''}
    <div class="tools">
      <div class="mode" role="group" aria-label="View">${modes.map(([m, l]) => `<button data-mode="${m}" aria-pressed="${S.mode === m}">${l}</button>`).join('')}</div>
      ${isHost() ? '<button class="chip-btn" data-invite>Links</button>' : ''}
    </div>
  </header>`;
}

function render() {
  if (!S.board) return;
  const shell = S.mode === 'map' ? '' : S.mode === 'swipe' ? 'wide' : 'full';
  let main = header(), aside = '';
  if (S.mode === 'map') { main += mapView() + (isHost() ? strip() : ''); aside = detail(byId(S.sel)); }
  if (S.mode === 'swipe') { main += deckView(); aside = answersView(true); }
  if (S.mode === 'answers') { main += answersView(false); }
  // on phones the detail flows under the map; on desktop it is the side panel
  app.innerHTML = `<div class="shell ${shell}"><main>${main}${!DESK.matches && S.mode === 'map' ? aside : ''}</main>${DESK.matches || S.mode !== 'map' ? `<aside>${aside}</aside>` : ''}</div>`;
  if (S.mode === 'map') layoutPins();
  if (S.mode === 'swipe') bindDeck();
}

// map: land drawn to the measured width, photo pins as real buttons, pushed apart where they crowd
function mapView() { return `<div class="mapwrap" id="map"></div>`; }

function spread(items, minD, iters = 160) {
  const b = items.map((o) => ({ ...o, bx: o.x, by: o.y }));
  for (let n = 0; n < iters; n++) for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const dx = b[j].bx - b[i].bx, dy = b[j].by - b[i].by, d = Math.hypot(dx, dy) || 0.01;
    if (d < minD) { const p = (minD - d) / 2, ux = dx / d, uy = dy / d; b[i].bx -= ux * p; b[i].by -= uy * p; b[j].bx += ux * p; b[j].by += uy * p; }
  }
  return b;
}

function layoutPins() {
  const el = document.getElementById('map');
  if (!el) return;
  const w = el.clientWidth, s = w / W, h = Math.round(H * s);
  const R = w > 700 ? 22 : w > 480 ? 17 : 14, RS = Math.round(R * 1.4);
  const pts = spread(opts().map((o) => { const [x, y] = project(o.lon, o.lat); return { o, x: x * s, y: y * s }; }), R * 2 + 6)
    .map((p) => ({ ...p, bx: Math.min(w - R - 2, Math.max(R + 2, p.bx)), by: Math.min(h - R - 2, Math.max(R + 2, p.by)) }));
  const lines = pts.map((p) => (Math.hypot(p.bx - p.x, p.by - p.y) > 3 ? `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${p.bx.toFixed(1)}" y2="${p.by.toFixed(1)}"/>` : '') + `<circle class="dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2"/>`).join('');
  const pins = pts.map(({ o, bx, by }) => {
    const r = o.id === S.sel ? RS : R, mv = myVote(o.id);
    return `<button class="pin" data-sel="${esc(o.id)}" aria-current="${o.id === S.sel}" aria-label="${esc(o.name)}, ${esc(o.island)}${mv ? (mv === 'yes' ? ', you said yes' : ', you said no') : ''}" style="left:${bx.toFixed(1)}px;top:${by.toFixed(1)}px;width:${r * 2}px;height:${r * 2}px"><img src="${thumb(o)}" alt="" loading="lazy">${mv ? `<span class="mine ${mv === 'no' ? 'no' : ''}">${mv === 'yes' ? ICON.heart : ICON.x}</span>` : ''}</button>`;
  }).join('');
  el.innerHTML = `<svg class="landmap" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path class="land" transform="scale(${s.toFixed(5)})" d="${LAND}"/>${lines}</svg>${pins}`;
}

// host only: everything on one price line, with flights for all eleven
function strip() {
  const os = opts().filter((o) => o.price);
  if (!os.length) return '';
  const lo = Math.floor(Math.min(...os.map((o) => top(o.price.w))) / 50) * 50, hi = Math.ceil(Math.max(...os.map((o) => top(o.price.w))) / 50) * 50 || lo + 50;
  const VW = 1000, X = (v) => ((v - lo) / (hi - lo)) * VW, lanes = [];
  const dots = os.slice().sort((a, b) => top(a.price.w) - top(b.price.w)).map((o) => {
    const x = X(top(o.price.w)); let lane = 0; while ((lanes[lane] ?? -99) > x - 34) lane++; lanes[lane] = x;
    const s = o.id === S.sel, y = 74 - lane * 32;
    return `<g class="sp${s ? ' sel' : ''}" data-sel="${esc(o.id)}" transform="translate(${x.toFixed(1)},${y})"><title>${esc(o.name)}: ${money(o.price.w, o.price.wEst)}</title><line y1="15" y2="${100 - y}"/><circle r="${s ? 17 : 15}"/>${s ? `<text class="sl" y="-25" text-anchor="middle">${money(o.price.w, o.price.wEst)}</text>` : ''}<image href="${thumb(o)}" x="-14" y="-14" width="28" height="28" clip-path="circle(14px)" preserveAspectRatio="xMidYMid slice"/></g>`;
  }).join('');
  const ticks = [];
  for (let v = lo; v <= hi; v += 50) ticks.push(`<text x="${X(v)}" y="124" text-anchor="${v === lo ? 'start' : v === hi ? 'end' : 'middle'}">$${v}k</text>${v !== lo && v !== hi ? `<line class="tier" x1="${X(v)}" x2="${X(v)}" y1="0" y2="100"/>` : ''}`);
  return `<section class="strip"><div class="sh"><h2>Total for all eleven, with flights</h2>${onlyYou}</div><svg viewBox="-20 -40 ${VW + 40} 172" role="img" aria-label="Prices with flights, from $${lo}k to $${hi}k"><line class="axis" x1="0" x2="${VW}" y1="100" y2="100"/>${ticks.join('')}${dots}</svg></section>`;
}

function onsite(o) {
  return `<div class="onsite">${Object.entries(o.onsite || {}).map(([k, v]) => `<span class="${v === 'no' ? 'no' : ''}">${esc(ON[k] || k)}${v === 'ask' ? ' on request' : ''}</span>`).join('')}</div>`;
}
const onsiteText = (o) => Object.entries(o.onsite || {}).filter(([, v]) => v !== 'no').map(([k, v]) => (ON[k] || k) + (v === 'ask' ? ' on request' : '')).join(', ');
function whoSaid(o) {
  const ys = yesFrom(o).filter((h) => h.id !== me().id);
  return ys.length ? `${ys.map((h) => esc(h.a)).join(', ')} ${ys.length === 1 ? 'likes' : 'like'} this one.` : '';
}

function detail(o) {
  if (!o) return '';
  const mv = myVote(o.id), p = o.price;
  return `<article class="detail">
    <img class="hero" src="${photo(o)}" alt="${esc(o.caption || o.name)}">
    <div class="in">
      <p class="where">${esc(o.bay)}, ${esc(o.island)}</p>
      <h1>${esc(o.name)}</h1>
      <p class="line">${esc(o.line)}</p>
      ${p ? `<div class="money"><dl><div><dt>With flights</dt><dd>${money(p.w, p.wEst)}</dd></div><div><dt>Without flights</dt><dd>${money(p.wo, p.woEst)}</dd></div></dl>${p.note ? `<p>${esc(p.note)}</p>` : ''}${onlyYou}</div>` : ''}
      <h3>Where everyone sleeps</h3>
      <ul class="units">${hh().map((h) => `<li class="${h.id === me().id ? 'me' : ''}"><b>${pair(h)}</b><span>${esc(o.units?.[h.id] || '')}</span></li>`).join('')}</ul>
      <h3>On site</h3>${onsite(o)}
      ${o.catch ? `<h3>The catch</h3><p class="catch">${esc(o.catch)}</p>` : ''}
      ${whoSaid(o) ? `<p class="who">${whoSaid(o)}</p>` : ''}
    </div>
    <div class="act"><button class="no" data-vote="no" aria-pressed="${mv === 'no'}">Not for us</button><button class="yes" data-vote="yes" aria-pressed="${mv === 'yes'}">We’d love this</button></div>
  </article>`;
}

// one by one
function resetDeck() {
  const os = opts();
  S.deckIds = [...os.filter((o) => !myVote(o.id)), ...os.filter((o) => myVote(o.id))].map((o) => o.id);
  const first = S.deckIds.findIndex((id) => !myVote(id));
  S.deckAt = first === -1 ? S.deckIds.length : first;
}
function cardHTML(o, cls) {
  const ys = whoSaid(o);
  return `<article class="card ${cls}" data-id="${esc(o.id)}" ${cls === 'top' ? '' : 'aria-hidden="true"'}>
    <img src="${photo(o)}" alt="${cls === 'top' ? esc(o.caption || o.name) : ''}" draggable="false">
    <div class="in">
      <p class="where">${esc(o.bay)}, ${esc(o.island)}</p>
      <h2>${esc(o.name)}</h2>
      <p class="line">${esc(o.line)}</p>
      <div class="room"><span>Your room</span><b>${esc(o.units?.[me().id] || '')}</b></div>
      <div class="room"><span>On site</span><b>${esc(onsiteText(o))}</b></div>
      ${o.price ? `<div class="room"><span>With flights ${ICON.lock}</span><b>${money(o.price.w, o.price.wEst)}</b></div>` : ''}
      ${ys ? `<div class="room"><span>So far</span><b>${ys}</b></div>` : ''}
    </div>
    ${cls === 'top' ? '<span class="stamp y">Yes</span><span class="stamp n">Not for us</span>' : ''}
  </article>`;
}
function deckView() {
  const ids = S.deckIds, n = ids.length, at = S.deckAt;
  const answered = opts().filter((o) => myVote(o.id)).length;
  const head = `<div class="cnt"><span>${Math.min(at + 1, n)} of ${n} · ${pair(me())}</span><button data-back ${at === 0 ? 'disabled' : ''}>Back</button></div><div class="prog"><i style="transform:scaleX(${(answered / n).toFixed(3)})"></i></div>`;
  if (at >= n) {
    const mine = opts().filter((o) => myVote(o.id) === 'yes');
    return `<section class="deck">${head}<div class="done"><h2>That’s all ${n}</h2><p>${mine.length ? `You said yes to ${mine.length}. You can change any answer later from the map.` : 'You didn’t say yes to any yet. Go through again, or open the map to look closer.'}</p>${mine.length ? `<ul>${mine.map((o) => `<li><img src="${thumb(o)}" alt="">${esc(o.name)}<span>${yesFrom(o).length} of ${hh().length} said yes</span></li>`).join('')}</ul>` : ''}<div class="row"><button data-again>Go through again</button><button class="go" data-mode="answers">See everyone’s answers</button></div></div></section>`;
  }
  const cards = ids.slice(at, at + 3).map((id, i) => cardHTML(byId(id), ['top', 'back', 'back2'][i])).reverse().join('');
  return `<section class="deck">${head}<div class="stack">${cards}</div><div class="btns"><button class="rb n" data-swipe="no" aria-label="Not for us">${ICON.x}</button><button class="rb y" data-swipe="yes" aria-label="We’d love this">${ICON.heart}</button></div></section>`;
}

function bindDeck() {
  const card = app.querySelector('.card.top');
  if (!card) return;
  const sy = card.querySelector('.stamp.y'), sn = card.querySelector('.stamp.n');
  let x0 = 0, y0 = 0, dx = 0, id = null;
  const set = (x, t = '') => {
    card.style.transition = t;
    card.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`;
    sy.style.opacity = Math.max(0, Math.min(1, x / 90)); sn.style.opacity = Math.max(0, Math.min(1, -x / 90));
  };
  card.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; card.setPointerCapture(id); });
  card.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (!S.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - y0)) { S.dragging = true; card.classList.add('dragging'); }
    if (S.dragging) set(dx);
  });
  const end = (e) => {
    if (e.pointerId !== id) return; id = null;
    if (!S.dragging) return;
    S.dragging = false; card.classList.remove('dragging');
    if (Math.abs(dx) > 110) decide(dx > 0 ? 'yes' : 'no');
    else set(0, 'transform .35s var(--ease)');
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

let deciding = false;
async function decide(v) {
  if (deciding) return;
  const card = app.querySelector('.card.top');
  if (!card) return;
  deciding = true;
  const oid = card.dataset.id;
  if (!REDUCED.matches) {
    card.style.transition = 'transform .32s var(--ease), opacity .32s';
    card.style.transform = `translateX(${v === 'yes' ? 520 : -520}px) rotate(${v === 'yes' ? 18 : -18}deg)`;
    card.style.opacity = '0';
    await new Promise((r) => setTimeout(r, 260));
  }
  // record without toggling: the deck always sets, never clears
  if (myVote(oid) !== v) await setVote(oid, v);
  S.deckAt++;
  deciding = false;
  render();
}

// answers: who said yes to what; prices only for the host
function answersView(compact) {
  const rows = opts().slice().sort((a, b) => yesFrom(b).length - yesFrom(a).length || opts().indexOf(a) - opts().indexOf(b));
  const cell = (h, o) => { const v = vote(h.id, o.id); return `<td class="v">${v === 'yes' ? `<span class="y" title="Yes">${ICON.heart}</span>` : v === 'no' ? `<span class="n" title="Not for us">${ICON.x}</span>` : '<span class="q" title="No answer yet">·</span>'}</td>`; };
  const host = isHost();
  return `<section class="answers"><div class="th"><h2>Everyone’s answers</h2>${host ? onlyYou : ''}</div>
    <table class="tbl"><thead><tr><th></th><th></th>${hh().map((h) => `<th title="${pair(h)}">${esc(h.a[0] + h.b[0])}</th>`).join('')}${host ? '<th class="m">With flights</th><th class="m">Without</th>' : ''}</tr></thead>
    <tbody>${rows.map((o) => `<tr data-open="${esc(o.id)}" class="${compact && S.deckIds[S.deckAt] === o.id ? 'sel' : ''}"><td class="ph"><img src="${thumb(o)}" alt="" loading="lazy"></td><td class="nm">${esc(o.name)}<span>${esc(o.island)}</span></td>${hh().map((h) => cell(h, o)).join('')}${host && o.price ? `<td class="m">${money(o.price.w, o.price.wEst)}</td><td class="m s">${money(o.price.wo, o.price.woEst)}</td>` : ''}</tr>`).join('')}</tbody></table></section>`;
}

// invite links (host)
function invite() {
  const d = document.getElementById('invite');
  const base = location.origin + location.pathname;
  d.innerHTML = `<h2 id="invite-h">Links for everyone</h2><p>Each household gets its own link. Anyone with a link can answer for that household, so send each one privately.</p><ul>${hh().map((h) => `<li><b>${pair(h)}${h.id === me().id ? ' (you)' : ''}</b>${navigator.share ? `<button data-share="${esc(h.key)}" data-who="${esc(h.a)}">Share</button>` : ''}<button data-copy="${esc(h.key)}">Copy link</button></li>`).join('')}</ul><button class="close" data-close>Done</button>`;
  d.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) return d.close();
    const url = `${base}#k=${b.dataset.copy || b.dataset.share}`;
    if (b.dataset.share) { try { await navigator.share({ title: 'Summer 2027', text: `${b.dataset.who}, here’s where we might go next summer.`, url }); } catch { /* cancelled */ } return; }
    try { await navigator.clipboard.writeText(url); b.textContent = 'Copied'; b.classList.add('copied'); setTimeout(() => { b.textContent = 'Copy link'; b.classList.remove('copied'); }, 1800); }
    catch { prompt('Copy this link', url); }
  };
  d.showModal();
}

// ── events ───────────────────────────────────────────
app.addEventListener('click', async (e) => {
  const t = e.target.closest('button, [data-sel], [data-open]');
  if (!t || S.dragging) return;
  if (t.dataset.mode) { S.mode = t.dataset.mode; localStorage.setItem(MODE_STORE, S.mode); if (S.mode === 'swipe') resetDeck(); render(); scrollTo(0, 0); return; }
  if (t.dataset.invite !== undefined) return invite();
  if (t.dataset.sel) { S.sel = t.dataset.sel; render(); if (!DESK.matches) document.querySelector('.detail')?.scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth', block: 'start' }); return; }
  if (t.dataset.open) { S.sel = t.dataset.open; S.mode = 'map'; localStorage.setItem(MODE_STORE, 'map'); render(); return; }
  if (t.dataset.vote) { const v = await setVote(S.sel, t.dataset.vote); render(); if (v === 'yes') toast('Saved. Everyone can see you like this one.'); return; }
  if (t.dataset.swipe) return decide(t.dataset.swipe);
  if (t.dataset.back !== undefined) { S.deckAt = Math.max(0, S.deckAt - 1); render(); return; }
  if (t.dataset.again !== undefined) { S.deckIds = opts().map((o) => o.id); S.deckAt = 0; render(); return; }
});
addEventListener('keydown', (e) => {
  if (S.mode !== 'swipe' || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea')) return;
  if (e.key === 'ArrowRight') decide('yes');
  if (e.key === 'ArrowLeft') decide('no');
});

boot();
