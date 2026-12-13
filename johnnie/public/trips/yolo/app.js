// Summer 2027: the trip picker.
// Every household opens its own link (…/trips/yolo/#k=<key>). The key is kept on
// the device and sent to two Supabase functions; the host's key also returns prices.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { W, H, LAND, project } from './land.js';
import { icon } from './icons.js';

const app = document.getElementById('app');
const KEY_STORE = 'trip27.key';
const MODE_STORE = 'trip27.mode';
const FILTER_STORE = 'trip27.filters';
const DESK = matchMedia('(min-width: 960px)');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s);

// ── vocabulary ───────────────────────────────────────
const KINDS = [['beach', 'Beach'], ['lake', 'Lake'], ['countryside', 'Countryside'], ['coast', 'Coast'], ['mountains', 'Mountains']];
const WHERE = ['Caribbean', 'Americas', 'Europe', 'Indian Ocean', 'Pacific', 'Asia'];
const TAGS = [['white_sand', 'White sand'], ['calm_water', 'Calm water'], ['kids_club', 'Kids club'], ['nanny', 'Babysitting'], ['pool', 'Pool'], ['villa', 'Whole house'], ['all_inclusive', 'All-inclusive']];
const QUICK = ['white_sand', 'calm_water', 'kids_club'];
const SHOW = [['all', 'Everything'], ['todo', 'Not answered'], ['ours', 'We said yes'], ['loved', 'Anyone said yes']];
const SORTS = [['suggested', 'Suggested'], ['loved', 'Most loved'], ['price', 'Lowest price']];
const KIND = Object.fromEntries(KINDS), TAG = Object.fromEntries(TAGS);
const ON = { restaurant: 'Restaurant', chef: 'Chef', nanny: 'Nanny', spa: 'Spa' };
const MODES = ['map', 'explore', 'swipe', 'answers'];

// ── state ────────────────────────────────────────────
const F0 = { kind: [], where: [], tags: [], show: 'all', max: 0, sort: 'suggested' };
const S = {
  key: null, board: null, mode: localStorage.getItem(MODE_STORE) || 'map',
  sel: null, open: null, deckAt: 0, deckIds: [], busy: false, dragging: false,
  view: { x: 0, y: 0, w: W }, pi: {}, f: loadFilters(),
};
function loadFilters() { try { return { ...F0, ...JSON.parse(localStorage.getItem(FILTER_STORE) || '{}') }; } catch { return { ...F0 }; } }
const saveFilters = () => localStorage.setItem(FILTER_STORE, JSON.stringify(S.f));

// ── helpers ──────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// A photo is either a local file ({src, th}) or a Wikimedia Commons file path ({f: 'e/e1/Name.jpg'}).
const CMS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
const cms = (f, w) => `${CMS}${f}/${w}px-${f.slice(f.lastIndexOf('/') + 1)}`;
const pic = (p) => (p.f ? { src: cms(p.f, 1280), th: cms(p.f, 330), by: p.by } : p);
const pics = (o) => (o.photos?.length ? o.photos.map(pic) : [{ src: `photos/${o.id}.jpg`, th: `thumbs/${o.id}.jpg` }]);
const thumb = (o) => pics(o)[0].th || pics(o)[0].src;
const money = (r, est) => (r ? `${est ? '~' : ''}$${r[0]}${r[1] ? '–' + r[1] : ''}k` : '');
const top = (r) => (r ? r[r.length - 1] : 0);
const onlyYou = `<span class="only">${icon('lock', 13, 2)} Only you see this</span>`;
const me = () => S.board.me;
const isHost = () => !!S.board?.me?.host;
const opts = () => S.board.options;
const byId = (id) => opts().find((o) => o.id === id);
const hh = () => S.board.households;
const vote = (hid, oid) => S.board.votes?.[hid]?.[oid] || null;
const myVote = (oid) => vote(me().id, oid);
const yesFrom = (o) => hh().filter((h) => vote(h.id, o.id) === 'yes');
const pair = (h) => `${esc(h.a)} &amp; ${esc(h.b)}`;
const ini = (h) => esc((h.a[0] || '') + (h.b[0] || ''));
const where = (o) => [...new Set([o.bay, o.island, o.country].filter(Boolean))].slice(0, 3).join(', ');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const lookUp = (o) => `https://www.google.com/search?q=${encodeURIComponent(`${o.name} ${o.island}`)}`;

// ── filters ──────────────────────────────────────────
function matches(o, f = S.f) {
  if (f.kind.length && !f.kind.includes(o.kind || 'beach')) return false;
  if (f.where.length && !f.where.includes(o.region)) return false;
  if (f.tags.some((t) => !(o.tags || []).includes(t))) return false;
  if (f.show === 'todo' && myVote(o.id)) return false;
  if (f.show === 'ours' && myVote(o.id) !== 'yes') return false;
  if (f.show === 'loved' && !yesFrom(o).length) return false;
  if (isHost() && f.max && o.price && top(o.price.w) > f.max) return false;
  return true;
}
function sorted(list) {
  const i = (o) => opts().indexOf(o);
  if (S.f.sort === 'loved') return list.sort((a, b) => yesFrom(b).length - yesFrom(a).length || i(a) - i(b));
  if (S.f.sort === 'price' && isHost()) return list.sort((a, b) => (top(a.price?.w) || 1e9) - (top(b.price?.w) || 1e9));
  return list;
}
const visible = () => sorted(opts().filter((o) => matches(o)));
const activeCount = () => S.f.kind.length + S.f.where.length + S.f.tags.length + (S.f.show !== 'all') + (isHost() && S.f.max ? 1 : 0);
function setFilter(fn) {
  fn(S.f); saveFilters();
  S.view = { x: 0, y: 0, w: W };
  const vis = visible();
  if (!vis.some((o) => o.id === S.sel)) S.sel = vis[0]?.id || null;
  resetDeck(); render({ keepScroll: true });
  if ($('#filters').open) filtersSheet(true);
}
const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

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
    if (e.code === '28000' || e.status === 400 || e.status === 403) {
      localStorage.removeItem(KEY_STORE);
      return screen('That link didn’t work', 'Ask Johnnie for your household’s link and open it again on this phone.');
    }
    return screen('Couldn’t load the places', 'Check your connection and reload the page.');
  }
  if (!MODES.includes(S.mode)) S.mode = 'map';
  S.sel = visible()[0]?.id || opts()[0]?.id;
  resetDeck();
  render();
  setInterval(refresh, 30000);
  addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refresh());
  DESK.addEventListener('change', () => render());
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w && S.mode === 'map') { w = innerWidth; layoutPins(); } });
}

async function refresh() {
  if (!S.board || S.dragging || S.busy || document.visibilityState !== 'visible') return;
  try {
    const b = await loadBoard();
    if (S.dragging || S.busy) return;
    const changed = JSON.stringify(b) !== JSON.stringify(S.board);
    S.board = b;
    if (changed && S.mode !== 'swipe') render({ keepScroll: true });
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
    toast('That didn’t save. Check your connection.');
    render({ keepScroll: true });
  } finally { S.busy = false; }
  return v;
}

// ── chrome ───────────────────────────────────────────
const TABS = [['map', 'map', 'Map'], ['explore', 'grid', 'Explore'], ['swipe', 'deck', 'One by one'], ['answers', 'answers', 'Answers']];
function topbar() {
  const left = visible().filter((o) => !myVote(o.id)).length;
  const answered = opts().filter((o) => myVote(o.id)).length;
  return `<header class="topbar">
    <nav class="nav" aria-label="Views"><div class="tabs">${TABS.map(([m, ic, l]) => `<button class="tab" data-mode="${m}" aria-current="${S.mode === m ? 'page' : 'false'}">${icon(ic, 22)}<span>${l}</span>${m === 'swipe' && left ? `<i class="badge" aria-label="${left} left">${left > 99 ? '99+' : left}</i>` : ''}</button>`).join('')}</div></nav>
    <div class="who"><span class="av">${ini(me())}</span><span><b>${pair(me())}</b>${isHost() ? 'Host' : `${answered} answered`}</span>
      ${isHost() ? `<button class="btn sm" data-invite>${icon('share', 17)} Links</button>` : ''}</div>
  </header>`;
}
function fbar() {
  const n = activeCount(), vis = visible().length;
  const chip = (on, attr, label) => `<button class="chip" ${attr} aria-pressed="${on}">${label}</button>`;
  return `<div class="fbar"><div class="fscroll">
      <button class="chip fbtn" data-filters aria-label="All filters${n ? `, ${n} on` : ''}">${icon('filters', 17)}<span>Filters</span>${n ? `<i>${n}</i>` : ''}</button>
      ${KINDS.map(([k, l]) => chip(S.f.kind.includes(k), `data-kind="${k}"`, l)).join('')}
      <span class="sep" aria-hidden="true"></span>
      ${QUICK.map((t) => chip(S.f.tags.includes(t), `data-tag="${t}"`, TAG[t])).join('')}
    </div>
    <div class="fend"><span class="count">${vis === opts().length ? plural(vis, 'place') : `${vis} of ${opts().length}`}</span>${n ? `<button class="link" data-clear>Clear</button>` : ''}
      ${isHost() ? `<button class="iconbtn ph-only" data-invite aria-label="Links for everyone">${icon('share', 20)}</button>` : `<span class="av ph-only" title="${pair(me())}">${ini(me())}</span>`}</div>
  </div>`;
}

function empty() {
  return `<div class="empty"><span class="big">${icon('search', 26)}</span><h2>Nothing matches</h2><p>Try fewer filters.</p><button class="btn" data-clear>Clear filters</button></div>`;
}

function render({ keepScroll } = {}) {
  if (!S.board) return;
  const y = scrollY, sc = $('.rail-row')?.scrollLeft, my = $('.main')?.scrollTop;
  const vis = visible();
  let main = '', side = '';
  if (!vis.length && S.mode !== 'answers') main = empty();
  else if (S.mode === 'map') {
    main = mapView() + (DESK.matches ? '' : rail(vis) + detail(byId(S.sel)));
    side = DESK.matches ? detail(byId(S.sel)) : '';
  } else if (S.mode === 'explore') main = explore(vis);
  else if (S.mode === 'swipe') { main = deckView(); side = DESK.matches ? answersView(true) : ''; }
  else main = answersView(false);
  app.innerHTML = `<div class="shell mode-${S.mode}${side ? ' has-side' : ''}">${topbar()}${fbar()}<main class="main">${main}</main>${side ? `<aside class="side">${side}</aside>` : ''}</div>`;
  if (S.mode === 'map' && vis.length) layoutPins();
  if (S.mode === 'swipe') bindDeck();
  if (keepScroll) {
    scrollTo(0, y);
    const r = $('.rail-row'); if (r && sc != null) r.scrollLeft = sc;
    const m = $('.main'); if (m && my != null) m.scrollTop = my;
  }
  if ($('#detail').open && S.open) openDetail(S.open, true);
}

// ── gallery ──────────────────────────────────────────
function gallery(o, cls = '') {
  const ps = pics(o);
  return `<div class="galw ${cls}" data-at="start"><div class="gal">${ps.map((p, i) => `<figure><img src="${esc(p.src)}" alt="${i ? '' : esc(o.caption || o.name)}" loading="${i ? 'lazy' : 'eager'}" decoding="async">${p.by ? `<figcaption>${esc(p.by)}</figcaption>` : ''}</figure>`).join('')}</div>
    ${ps.length > 1 ? `<span class="gn" aria-hidden="true">1 / ${ps.length}</span><button class="ga prev" data-gal="-1" aria-label="Previous photo">${icon('back', 20, 2)}</button><button class="ga next" data-gal="1" aria-label="Next photo">${icon('chevron', 20, 2)}</button>` : ''}</div>`;
}
document.addEventListener('scroll', (e) => {
  const g = e.target; if (!(g instanceof Element) || !g.classList.contains('gal')) return;
  const i = Math.round(g.scrollLeft / g.clientWidth), n = g.children.length, w = g.parentElement;
  const t = w.querySelector('.gn'); if (t) t.textContent = `${i + 1} / ${n}`;
  w.dataset.at = i === 0 ? 'start' : i === n - 1 ? 'end' : '';
}, true);

// ── map ──────────────────────────────────────────────
const MIN_W = 26; // tightest zoom, in base map units (about 9 degrees across)
function mapView() {
  const zoomed = S.view.w < W - 1;
  return `<section class="mapcard"><div class="mapwrap" id="map"></div>
    ${zoomed ? `<button class="mapbtn" data-world>${icon('globe', 17)} World</button>` : ''}</section>`;
}

function spread(items, minD, iters = 120) {
  const b = items.map((o) => ({ ...o, bx: o.x, by: o.y }));
  for (let n = 0; n < iters; n++) {
    let moved = false;
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const dx = b[j].bx - b[i].bx, dy = b[j].by - b[i].by, d = Math.hypot(dx, dy) || 0.01;
      if (d < minD) { moved = true; const p = (minD - d) / 2, ux = dx / d, uy = dy / d; b[i].bx -= ux * p; b[i].by -= uy * p; b[j].bx += ux * p; b[j].by += uy * p; }
    }
    if (!moved) break;
  }
  return b;
}

let groups = [];
function layoutPins() {
  const el = $('#map');
  if (!el) return;
  const w = el.clientWidth, h = Math.round(H * w / W), v = S.view, s = w / v.w;
  const R = w > 700 ? 22 : w > 480 ? 18 : 16, RS = Math.round(R * 1.35);
  const pts = visible().map((o) => { const [x, y] = project(o.lon, o.lat); return { o, x: (x - v.x) * s, y: (y - v.y) * s, bx0: x, by0: y }; })
    .filter((p) => p.x > -R && p.x < w + R && p.y > -R && p.y < h + R);
  // group pins that would overlap, unless we're already zoomed all the way in
  groups = [];
  const atMax = v.w <= MIN_W + 0.5, D = R * 2.1;
  for (const p of pts.slice().sort((a, b) => (b.o.id === S.sel) - (a.o.id === S.sel))) {
    const g = atMax ? null : groups.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < D);
    if (g) g.m.push(p); else groups.push({ x: p.x, y: p.y, m: [p] });
  }
  groups.forEach((g) => { g.x = g.m.reduce((a, p) => a + p.x, 0) / g.m.length; g.y = g.m.reduce((a, p) => a + p.y, 0) / g.m.length; });
  const laid = spread(groups.map((g, i) => ({ i, x: g.x, y: g.y })), R * 2 + 6)
    .map((p) => ({ ...p, bx: Math.min(w - R - 2, Math.max(R + 2, p.bx)), by: Math.min(h - R - 2, Math.max(R + 2, p.by)) }));
  const lines = laid.map((p) => (groups[p.i].m.length === 1 && Math.hypot(p.bx - p.x, p.by - p.y) > 3 ? `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${p.bx.toFixed(1)}" y2="${p.by.toFixed(1)}"/><circle class="dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2"/>` : '')).join('');
  const pins = laid.map(({ i, bx, by }) => {
    const g = groups[i], o = g.m[0].o, many = g.m.length > 1, cur = g.m.some((p) => p.o.id === S.sel);
    const r = !many && cur ? RS : R, mv = myVote(o.id);
    const style = `left:${bx.toFixed(1)}px;top:${by.toFixed(1)}px;width:${r * 2}px;height:${r * 2}px`;
    if (many) return `<button class="pin cl" data-zoom="${i}" aria-label="${g.m.length} places, zoom in" style="${style}"><img src="${esc(thumb(o))}" alt="" loading="lazy"><span class="n">${g.m.length}</span></button>`;
    return `<button class="pin" data-sel="${esc(o.id)}" aria-current="${cur}" aria-label="${esc(o.name)}, ${esc(o.island)}${mv ? (mv === 'yes' ? ', you said yes' : ', you said no') : ''}" style="${style}"><img src="${esc(thumb(o))}" alt="" loading="lazy">${mv === 'yes' ? `<span class="mine">${icon('heart', 10, 3)}</span>` : ''}</button>`;
  }).join('');
  el.style.height = h + 'px';
  el.innerHTML = `<svg class="landmap" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path class="land" transform="translate(${(-v.x * s).toFixed(2)},${(-v.y * s).toFixed(2)}) scale(${s.toFixed(5)})" d="${LAND}"/>${lines}</svg><div class="pins">${pins}</div>`;
}

function zoomTo(target) {
  const el = $('#map'); if (!el) return;
  const from = { ...S.view }, path = el.querySelector('.land'), pins = el.querySelector('.pins'), w = el.clientWidth;
  S.view = target;
  const done = () => { render({ keepScroll: true }); };
  if (REDUCED.matches || !path) return done();
  pins.classList.add('out');
  el.querySelectorAll('line, .dot').forEach((n) => n.remove());
  const t0 = performance.now(), T = 420, ease = (t) => 1 - Math.pow(1 - t, 4);
  const step = (now) => {
    const t = Math.min(1, (now - t0) / T), e = ease(t);
    const vw = from.w + (target.w - from.w) * e, vx = from.x + (target.x - from.x) * e, vy = from.y + (target.y - from.y) * e, s = w / vw;
    path.setAttribute('transform', `translate(${(-vx * s).toFixed(2)},${(-vy * s).toFixed(2)}) scale(${s.toFixed(5)})`);
    if (t < 1) requestAnimationFrame(step); else done();
  };
  requestAnimationFrame(step);
}
function zoomToGroup(g) {
  const xs = g.m.map((p) => p.bx0), ys = g.m.map((p) => p.by0);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const vw = Math.min(W, Math.max(MIN_W, (Math.max(...xs) - Math.min(...xs)) * 1.8, (Math.max(...ys) - Math.min(...ys)) * 1.8 * W / H));
  const vh = vw * H / W;
  zoomTo({ w: vw, x: Math.min(W - vw, Math.max(0, cx - vw / 2)), y: Math.min(H - vh, Math.max(0, cy - vh / 2)) });
}

// phone: every place in a swipeable row under the map, easier to hit than a pin
function rail(vis) {
  return `<section class="rail"><div class="rail-row" role="list">${vis.map((o) => {
    const mv = myVote(o.id);
    return `<button role="listitem" class="tile" data-sel="${esc(o.id)}" aria-current="${o.id === S.sel}"><span class="ph"><img src="${esc(thumb(o))}" alt="" loading="lazy">${mv ? `<i class="st ${mv}">${icon(mv === 'yes' ? 'heart' : 'x', 11, 3)}</i>` : ''}</span><b>${esc(o.name)}</b><span>${esc(o.island)}</span></button>`;
  }).join('')}</div></section>`;
}

// ── one place in full ────────────────────────────────
const tagChips = (o) => {
  const tags = (o.tags || []).filter((t) => TAG[t]).map((t) => `<span>${TAG[t]}</span>`);
  const on = Object.entries(o.onsite || {}).filter(([k]) => !(k === 'nanny' && o.tags?.includes('nanny'))).map(([k, v]) => `<span class="${v === 'no' ? 'no' : ''}">${esc(ON[k] || k)}${v === 'ask' ? ' on request' : ''}</span>`);
  return `<div class="chips">${[...tags, ...on].join('')}</div>`;
};
const likers = (o) => yesFrom(o).filter((h) => h.id !== me().id).map((h) => esc(h.a));
const row = (ic, label, value) => `<div class="row">${icon(ic, 20)}<span class="k">${label}</span><span class="v">${value}</span></div>`;
const hasUnits = (o) => Object.keys(o.units || {}).length > 0;

function detail(o, inDialog = false) {
  if (!o) return '';
  const mv = myVote(o.id), p = o.price, lk = likers(o);
  return `<article class="sheet${inDialog ? ' in-dialog' : ''}">
    ${inDialog ? `<button class="iconbtn close" data-close-detail aria-label="Close">${icon('x', 20, 2)}</button>` : '<div class="grab" aria-hidden="true"></div>'}
    ${gallery(o, 'hero')}
    <div class="in">
      <p class="where">${icon('pin', 15, 2)} ${esc(where(o))}${o.kind ? ` <span class="kind">${esc(KIND[o.kind] || '')}</span>` : ''}</p>
      <h2>${esc(o.name)}</h2>
      <p class="line">${esc(o.line)}</p>
      <div class="rows">
        ${hasUnits(o) ? row('bed', 'Your room', esc(o.units?.[me().id] || '')) : ''}
        ${row('users', 'Who likes it', lk.length ? lk.join(', ') : 'Nobody yet')}
        ${p ? row('plane', `With flights ${icon('lock', 12, 2)}`, money(p.w, p.wEst)) + row('lock', 'Without flights', money(p.wo, p.woEst)) : ''}
      </div>
      ${p?.note ? `<p class="hostnote">${icon('lock', 13, 2)} ${esc(p.note)}</p>` : ''}
      <h3>${icon('baby', 17)} What it has</h3>${tagChips(o)}
      ${o.catch ? `<h3>${icon('alert', 17)} The catch</h3><p class="catch">${esc(o.catch)}</p>` : ''}
      ${hasUnits(o) ? `<h3>${icon('bed', 17)} Where everyone sleeps</h3>
      <ul class="units">${hh().map((h) => `<li class="${h.id === me().id ? 'me' : ''}"><span class="av sm">${ini(h)}</span><b>${pair(h)}</b><span>${esc(o.units?.[h.id] || '')}</span></li>`).join('')}</ul>` : ''}
      <a class="ext" href="${lookUp(o)}" target="_blank" rel="noopener noreferrer">${icon('ext', 17)} More photos and the website</a>
    </div>
    <div class="act"><button class="no" data-vote="no" data-oid="${esc(o.id)}" aria-pressed="${mv === 'no'}">${icon('x', 20, 2)} Not for us</button><button class="yes" data-vote="yes" data-oid="${esc(o.id)}" aria-pressed="${mv === 'yes'}">${icon('heart', 20, 2)} Love it</button></div>
  </article>`;
}

function openDetail(id, keep) {
  const d = $('#detail'), o = byId(id); if (!o) return;
  const y = keep ? d.scrollTop : 0, gx = keep ? d.querySelector('.gal')?.scrollLeft : 0;
  S.open = id;
  d.innerHTML = detail(o, true);
  if (!d.open) d.showModal();
  d.scrollTop = y; const g = d.querySelector('.gal'); if (g && gx) g.scrollLeft = gx;
}

// ── explore ──────────────────────────────────────────
function explore(vis) {
  const host = isHost();
  return `<section class="explore"><div class="xhead"><h2>${plural(vis.length, 'place')}</h2>
      <label class="sortsel">${icon('sort', 16)}<select data-sort aria-label="Sort">${SORTS.filter(([k]) => k !== 'price' || host).map(([k, l]) => `<option value="${k}" ${S.f.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="grid">${vis.map((o) => {
      const mv = myVote(o.id), ys = yesFrom(o);
      return `<article class="xc">
        ${gallery(o)}
        <button class="like${mv === 'yes' ? ' on' : ''}" data-like="${esc(o.id)}" aria-pressed="${mv === 'yes'}" aria-label="${mv === 'yes' ? 'You love this. Tap to undo' : 'Love it'}">${icon('heart', 20, 2.2)}</button>
        <button class="xi" data-open="${esc(o.id)}"><span class="where">${esc(where(o))}</span><b>${esc(o.name)}</b>
          <span class="tags">${[KIND[o.kind], ...(o.tags || []).filter((t) => QUICK.includes(t)).map((t) => TAG[t])].filter(Boolean).join(' · ')}</span>
          <span class="meta">${ys.length ? `<span class="faces">${ys.map((h) => `<span class="face yes" title="${pair(h)}">${ini(h)}</span>`).join('')}</span>` : ''}${mv === 'no' ? '<span class="pass">You passed</span>' : ''}${host && o.price ? `<span class="pr">${icon('lock', 12, 2)} ${money(o.price.w, o.price.wEst)}</span>` : ''}</span></button>
      </article>`;
    }).join('')}</div></section>`;
}

// ── one by one ───────────────────────────────────────
function resetDeck() {
  const os = visible();
  S.deckIds = [...os.filter((o) => !myVote(o.id)), ...os.filter((o) => myVote(o.id))].map((o) => o.id);
  const first = S.deckIds.findIndex((id) => !myVote(id));
  S.deckAt = first === -1 ? S.deckIds.length : first;
}
function cardHTML(o, cls) {
  const lk = likers(o), ps = pics(o), at = S.pi[o.id] || 0;
  return `<article class="card ${cls}" data-id="${esc(o.id)}" ${cls === 'top' ? '' : 'aria-hidden="true"'}>
    <div class="cph"><img src="${esc(ps[at].src)}" alt="${cls === 'top' ? esc(o.caption || o.name) : ''}" draggable="false">
      ${ps.length > 1 ? `<div class="bars" aria-hidden="true">${ps.map((_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</div>` : ''}
      <div class="cap"><p>${icon('pin', 14, 2)} ${esc(where(o))}</p><h2>${esc(o.name)}</h2></div></div>
    <div class="in">
      <p class="line">${esc(o.line)}</p>
      <div class="rows">
        ${hasUnits(o) ? row('bed', 'Your room', esc(o.units?.[me().id] || '')) : ''}
        ${row('baby', 'Has', esc((o.tags || []).filter((t) => TAG[t]).slice(0, 3).map((t) => TAG[t]).join(', ')))}
        ${o.price ? row('plane', `With flights ${icon('lock', 12, 2)}`, money(o.price.w, o.price.wEst)) : ''}
        ${lk.length ? row('users', 'Who likes it', lk.join(', ')) : ''}
      </div>
    </div>
    ${cls === 'top' ? `<span class="stamp y">${icon('heart', 18, 2.2)} Yes</span><span class="stamp n">${icon('x', 18, 2.2)} Pass</span>` : ''}
  </article>`;
}
function deckView() {
  const ids = S.deckIds, n = ids.length, at = S.deckAt;
  const answered = ids.filter((id) => myVote(id)).length;
  const head = `<div class="dhead"><span>${Math.min(at + 1, n)} of ${n}</span><div class="prog"><i style="transform:scaleX(${n ? (answered / n).toFixed(3) : 0})"></i></div><span>${answered} answered</span></div>`;
  if (at >= n) {
    const mine = ids.map(byId).filter((o) => myVote(o.id) === 'yes');
    return `<section class="deck">${head}<div class="done"><span class="big">${icon('check', 28, 2)}</span><h2>That’s all ${n}</h2><p>${mine.length ? `You said yes to ${mine.length}. You can change any answer later.` : 'You didn’t say yes to any yet. Go again, or try other filters.'}</p>${mine.length ? `<ul>${mine.slice(0, 12).map((o) => `<li><img src="${esc(thumb(o))}" alt="">${esc(o.name)}<span>${yesFrom(o).length} of ${hh().length}</span></li>`).join('')}</ul>` : ''}<div class="two"><button class="btn" data-again>${icon('undo', 18)} Go again</button><button class="btn go" data-mode="answers">${icon('answers', 18)} Answers</button></div></div></section>`;
  }
  const cards = ids.slice(at, at + 3).map((id, i) => cardHTML(byId(id), ['top', 'back', 'back2'][i])).reverse().join('');
  return `<section class="deck">${head}<div class="stack">${cards}</div>
    <div class="btns"><button class="rb sm" data-back ${at === 0 ? 'disabled' : ''} aria-label="Back to the last one">${icon('undo', 20)}</button><button class="rb n" data-swipe="no" aria-label="Not for us">${icon('x', 28, 2.2)}</button><button class="rb y" data-swipe="yes" aria-label="Love it">${icon('heart', 28, 2.2)}</button><button class="rb sm" data-info aria-label="More about this place">${icon('chevron', 20)}</button></div></section>`;
}

function bindDeck() {
  const card = app.querySelector('.card.top');
  if (!card) return;
  const sy = card.querySelector('.stamp.y'), sn = card.querySelector('.stamp.n');
  let x0 = 0, y0 = 0, dx = 0, t0 = 0, id = null;
  const set = (x, t = '') => {
    card.style.transition = t;
    card.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`;
    sy.style.opacity = Math.max(0, Math.min(1, x / 90)); sn.style.opacity = Math.max(0, Math.min(1, -x / 90));
  };
  card.addEventListener('pointerdown', (e) => { if (e.button || id !== null) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = performance.now(); card.setPointerCapture(id); });
  card.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (!S.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - y0)) { S.dragging = true; card.classList.add('dragging'); }
    if (S.dragging) set(dx);
  });
  const end = (e) => {
    if (e.pointerId !== id) return; id = null;
    if (!S.dragging) {
      // a tap on the photo flips through the gallery: left third back, the rest forward
      const r = card.querySelector('.cph').getBoundingClientRect();
      if (e.type === 'pointerup' && e.clientY < r.bottom && Math.abs(e.clientX - x0) < 6) flip(card, e.clientX - r.left < r.width / 3 ? -1 : 1);
      return;
    }
    S.dragging = false; card.classList.remove('dragging');
    const fast = Math.abs(dx) / (performance.now() - t0) > 0.5 && Math.abs(dx) > 40; // a quick flick counts
    if (Math.abs(dx) > 110 || fast) decide(dx > 0 ? 'yes' : 'no');
    else set(0, 'transform .3s var(--ease)');
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}
function flip(card, d) {
  const o = byId(card.dataset.id), ps = pics(o), cur = S.pi[o.id] || 0, at = Math.max(0, Math.min(ps.length - 1, cur + d));
  if (at === cur) return;
  S.pi[o.id] = at;
  card.querySelector('.cph img').src = ps[at].src;
  card.querySelectorAll('.bars i').forEach((b, i) => b.classList.toggle('on', i === at));
}

let deciding = false;
async function decide(v) {
  if (deciding) return;
  const card = app.querySelector('.card.top');
  if (!card) return;
  deciding = true;
  const oid = card.dataset.id;
  if (!REDUCED.matches) {
    card.style.transition = 'transform .28s var(--ease), opacity .28s var(--ease)';
    card.style.transform = `translateX(${v === 'yes' ? 520 : -520}px) rotate(${v === 'yes' ? 18 : -18}deg)`;
    card.style.opacity = '0';
    await new Promise((r) => setTimeout(r, 220));
  }
  if (myVote(oid) !== v) await setVote(oid, v); // the deck always sets, never clears
  S.deckAt++;
  deciding = false;
  render();
}

// ── answers ──────────────────────────────────────────
function answersView(compact) {
  const host = isHost(), i = (o) => opts().indexOf(o);
  const any = (o) => hh().some((h) => vote(h.id, o.id));
  const vis = visible();
  const rows = vis.filter(any).sort((a, b) => yesFrom(b).length - yesFrom(a).length || i(a) - i(b));
  const rest = vis.length - rows.length;
  const lead = rows[0], leadN = lead ? yesFrom(lead).length : 0;
  const face = (h, o) => { const v = vote(h.id, o.id); return `<span class="face ${v || 'q'}" title="${pair(h)}: ${v === 'yes' ? 'yes' : v === 'no' ? 'not for us' : 'no answer yet'}">${v === 'yes' ? icon('heart', 12, 2.6) : v === 'no' ? icon('x', 12, 2.6) : ini(h)}</span>`; };
  const people = hh().map((h) => { const n = opts().filter((o) => vote(h.id, o.id)).length; return `<li><span class="av sm">${ini(h)}</span><b>${pair(h)}</b><span>${n === opts().length ? `${icon('check', 15, 2.4)} All done` : `${n} answered`}</span></li>`; }).join('');
  return `<section class="answers">
    ${!compact && leadN ? `<button class="lead card" data-open="${esc(lead.id)}"><img src="${esc(thumb(lead))}" alt=""><span><span class="k">Most loved so far</span><b>${esc(lead.name)}</b><span class="n">${leadN} of ${hh().length} households said yes</span></span></button>` : ''}
    ${!compact ? `<div class="card people"><h2>Who has answered</h2><ul>${people}</ul></div>` : ''}
    <div class="card list"><div class="sh"><h2>${rows.length ? 'Places with answers' : 'No answers yet'}</h2>${host ? onlyYou : ''}</div>
      ${rows.length ? `<ul>${rows.map((o) => `<li><button data-open="${esc(o.id)}" class="${compact && S.deckIds[S.deckAt] === o.id ? 'sel' : ''}"><img src="${esc(thumb(o))}" alt="" loading="lazy"><span class="nm"><b>${esc(o.name)}</b><span>${esc(o.island)}${host && o.price ? ` · ${money(o.price.w, o.price.wEst)}` : ''}</span></span><span class="faces">${hh().map((h) => face(h, o)).join('')}</span>${icon('chevron', 18)}</button></li>`).join('')}</ul>` : ''}
      ${rest ? `<p class="rest">${plural(rest, 'other place')} with no answers yet. <button class="link" data-mode="swipe">Go one by one</button></p>` : ''}
    </div>
  </section>`;
}

// ── filters sheet ────────────────────────────────────
function filtersSheet(keep) {
  const d = $('#filters'), f = S.f, host = isHost(), y = keep ? d.scrollTop : 0;
  const chip = (on, attr, label) => `<button class="chip" ${attr} aria-pressed="${on}">${label}</button>`;
  const prices = opts().filter((o) => o.price).map((o) => top(o.price.w));
  const lo = prices.length ? Math.floor(Math.min(...prices) / 10) * 10 : 0, hi = prices.length ? Math.ceil(Math.max(...prices) / 10) * 10 : 0;
  const n = visible().length;
  d.innerHTML = `<div class="grab" aria-hidden="true"></div>
    <div class="fh"><h2 id="filters-h">Filters</h2><button class="iconbtn" data-close aria-label="Close">${icon('x', 20, 2)}</button></div>
    <h3>Kind of place</h3><div class="chips sel">${KINDS.map(([k, l]) => chip(f.kind.includes(k), `data-kind="${k}"`, l)).join('')}</div>
    <h3>Where</h3><div class="chips sel">${WHERE.map((w) => chip(f.where.includes(w), `data-where="${esc(w)}"`, w)).join('')}</div>
    <h3>Must have</h3><div class="chips sel">${TAGS.map(([t, l]) => chip(f.tags.includes(t), `data-tag="${t}"`, l)).join('')}</div>
    <h3>Show</h3><div class="chips sel">${SHOW.map(([k, l]) => chip(f.show === k, `data-show="${k}"`, l)).join('')}</div>
    ${host && hi ? `<h3 class="hosth">Price with flights ${onlyYou}</h3>
      <div class="range"><input type="range" min="${lo}" max="${hi}" step="5" value="${f.max || hi}" data-max aria-label="Highest price"><output>${f.max && f.max < hi ? `Up to $${f.max}k` : 'Any price'}</output></div>` : ''}
    <div class="fa"><button class="btn" data-clear ${activeCount() ? '' : 'disabled'}>Clear</button><button class="btn go" data-close>${n ? `Show ${n}` : 'None match'}</button></div>`;
  if (!d.open) d.showModal();
  d.scrollTop = y;
}
$('#filters').addEventListener('input', (e) => {
  const r = e.target.closest('[data-max]'); if (!r) return;
  r.nextElementSibling.textContent = +r.value < +r.max ? `Up to $${r.value}k` : 'Any price';
});
$('#filters').addEventListener('change', (e) => {
  const r = e.target.closest('[data-max]'); if (!r) return;
  setFilter((f) => { f.max = +r.value < +r.max ? +r.value : 0; });
});

// ── links (host) ─────────────────────────────────────
function invite() {
  const d = document.getElementById('invite');
  const base = location.origin + location.pathname;
  d.innerHTML = `<div class="grab" aria-hidden="true"></div><h2 id="invite-h">Links for everyone</h2><p>Each household gets its own link. Anyone with a link can answer for that household, so send each one privately.</p><ul>${hh().map((h) => `<li><span class="av sm">${ini(h)}</span><b>${pair(h)}${h.id === me().id ? ' · you' : ''}</b>${navigator.share ? `<button class="iconbtn" data-share="${esc(h.key)}" data-who="${esc(h.a)}" aria-label="Share ${esc(h.a)}’s link">${icon('share', 19)}</button>` : ''}<button class="iconbtn" data-copy="${esc(h.key)}" aria-label="Copy ${esc(h.a)}’s link">${icon('copy', 19)}</button></li>`).join('')}</ul><button class="btn go wide" data-close>Done</button>`;
  d.onclick = async (e) => {
    if (e.target === d) return d.close(); // tap outside
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) return d.close();
    const url = `${base}#k=${b.dataset.copy || b.dataset.share}`;
    if (b.dataset.share) { try { await navigator.share({ title: 'Summer 2027', text: `${b.dataset.who}, here’s where we might go next summer.`, url }); } catch { /* cancelled */ } return; }
    try { await navigator.clipboard.writeText(url); b.innerHTML = icon('check', 19, 2.4); b.classList.add('copied'); setTimeout(() => { b.innerHTML = icon('copy', 19); b.classList.remove('copied'); }, 1600); }
    catch { prompt('Copy this link', url); }
  };
  d.showModal();
}

// ── events ───────────────────────────────────────────
const go = (mode) => { document.getElementById('toast').hidden = true; S.mode = mode; localStorage.setItem(MODE_STORE, mode); if (mode === 'swipe') resetDeck(); render(); scrollTo(0, 0); };
document.addEventListener('click', async (e) => {
  if (e.target.closest('#invite')) return;
  const dlg = e.target.closest('dialog');
  if (dlg && e.target === dlg) return dlg.close(); // tap on the backdrop
  const t = e.target.closest('button, [data-sel], [data-open]');
  if (!t || S.dragging || t.disabled) return;
  const ds = t.dataset;
  if (ds.close !== undefined || ds.closeDetail !== undefined) return t.closest('dialog')?.close();
  if (ds.mode) { $('#filters').close(); $('#detail').close(); return go(ds.mode); }
  if (ds.invite !== undefined) return invite();
  if (ds.filters !== undefined) return filtersSheet();
  if (ds.clear !== undefined) return setFilter((f) => Object.assign(f, { ...F0, sort: f.sort }));
  if (ds.kind) return setFilter((f) => { f.kind = toggle(f.kind, ds.kind); });
  if (ds.where) return setFilter((f) => { f.where = toggle(f.where, ds.where); });
  if (ds.tag) return setFilter((f) => { f.tags = toggle(f.tags, ds.tag); });
  if (ds.show) return setFilter((f) => { f.show = f.show === ds.show ? 'all' : ds.show; });
  if (ds.gal) { const g = t.parentElement.querySelector('.gal'); g.scrollBy({ left: g.clientWidth * +ds.gal, behavior: REDUCED.matches ? 'auto' : 'smooth' }); return; }
  if (ds.world !== undefined) return zoomTo({ x: 0, y: 0, w: W });
  if (ds.zoom) { const g = groups[+ds.zoom]; if (g) zoomToGroup(g); return; }
  if (ds.sel) {
    S.sel = ds.sel; render({ keepScroll: true });
    if (!DESK.matches) {
      $(`.tile[data-sel="${CSS.escape(S.sel)}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: REDUCED.matches ? 'auto' : 'smooth' });
      if (t.classList.contains('pin')) $('.sheet')?.scrollIntoView({ behavior: REDUCED.matches ? 'auto' : 'smooth', block: 'start' });
    }
    return;
  }
  if (ds.open) return openDetail(ds.open);
  if (ds.info !== undefined) { const id = S.deckIds[S.deckAt]; if (id) openDetail(id); return; }
  if (ds.like) { const v = await setVote(ds.like, 'yes'); render({ keepScroll: true }); if (v === 'yes') toast('Saved. Everyone can see you love it.'); return; }
  if (ds.vote) { const v = await setVote(ds.oid, ds.vote); render({ keepScroll: true }); if (v === 'yes') toast('Saved. Everyone can see you love it.'); return; }
  if (ds.swipe) return decide(ds.swipe);
  if (ds.back !== undefined) { S.deckAt = Math.max(0, S.deckAt - 1); render(); return; }
  if (ds.again !== undefined) { S.deckIds = visible().map((o) => o.id); S.deckAt = 0; render(); return; }
});
document.addEventListener('change', (e) => {
  const s = e.target.closest('[data-sort]'); if (!s) return;
  setFilter((f) => { f.sort = s.value; });
});
$('#detail').addEventListener('close', () => { S.open = null; });
addEventListener('keydown', (e) => {
  if (S.mode !== 'swipe' || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'ArrowRight') decide('yes');
  if (e.key === 'ArrowLeft') decide('no');
});

boot();
