// Summer 2027: the trip picker.
// Every household opens its own link (…/trips/yolo/#k=<key>). The key is kept on
// the device and sent to two Supabase functions; the host's key also returns prices.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { icon } from './icons.js?v=11';

const app = document.getElementById('app');
const KEY_STORE = 'trip27.key';
const MODE_STORE = 'trip27.mode';
const FILTER_STORE = 'trip27.filters';
const DESK = matchMedia('(min-width: 960px)');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const FINE = matchMedia('(hover: hover) and (pointer: fine)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ── vocabulary ───────────────────────────────────────
const KINDS = [['beach', 'Beach'], ['lake', 'Lake'], ['countryside', 'Countryside'], ['coast', 'Coast'], ['mountains', 'Mountains']];
const WHERE = ['Caribbean', 'Americas', 'Europe', 'Africa', 'Asia', 'Pacific'];
// "Asia" also covers the Indian Ocean; the places keep their own region, which the map uses to pick where it opens
const groupOf = (r) => (r === 'Indian Ocean' || r === 'Asia & Indian Ocean' ? 'Asia' : r);
const TAGS = [['white_sand', 'White sand'], ['calm_water', 'Calm water'], ['kids_club', 'Kids club'], ['nanny', 'Babysitting'], ['pool', 'Pool'], ['villa', 'Whole house'], ['all_inclusive', 'All-inclusive']];
// two more must-haves are read from the travel details: nonstop from this household's own airport, and an hour or less from landing to the door
const TRAVEL = [['nonstop', 'Nonstop flight'], ['near_airport', 'Near airport']];
const STAYS = [['hotel', 'Hotel'], ['rental', 'Airbnb']];
const STAY_ICON = { hotel: 'building', rental: 'home' };
// one icon for every option in the filter panel
const FILTER_TAG_ICON = { white_sand: 'sparkles', calm_water: 'waves', kids_club: 'baby', nanny: 'users', pool: 'pool', villa: 'home', all_inclusive: 'infinity', nonstop: 'plane', near_airport: 'car' };
const SHOW_ICON = { all: 'grid', todo: 'clock', ours: 'heart', loved: 'users' };
const stayOf = (o) => ((o.tags || []).includes('rental') ? 'rental' : 'hotel');
const QUICK = ['white_sand', 'calm_water', 'kids_club'];
const SHOW = [['all', 'Everything'], ['todo', 'Not answered'], ['ours', 'We said yes'], ['loved', 'Anyone said yes']];
const SORTS = [['suggested', 'Suggested'], ['loved', 'Most loved'], ['near', 'Closest to us'], ['far', 'Farthest from us'], ['price', 'Lowest price'], ['pricehi', 'Highest price'], ['az', 'A to Z']];
const KIND = Object.fromEntries(KINDS), TAG = Object.fromEntries(TAGS);
const ON = { restaurant: 'Restaurant', chef: 'Chef', nanny: 'Nanny', spa: 'Spa' };
const MODES = ['map', 'explore', 'swipe', 'answers', 'settings'];
const WHERE_ES = { Caribbean: 'Caribe', Americas: 'América', Europe: 'Europa', Africa: 'África', Asia: 'Asia', Pacific: 'Pacífico' };

// ── language ─────────────────────────────────────────
// English or Spanish (neutral, for Argentina and Spain alike). Each device remembers its choice;
// until someone picks, the host sees English and the other households Spanish.
const LANG_STORE = 'trip27.lang';
let LANG = localStorage.getItem(LANG_STORE) || '';
const isEs = () => LANG === 'es';
// the favourite (star) colour, chosen in Settings and kept on this device
const FAV_STORE = 'trip27.fav', FAVS = ['teal', 'red', 'green', 'purple'];
const FAV_NAMES = { teal: ['Teal', 'Turquesa'], red: ['Coral', 'Coral'], green: ['Blue', 'Azul'], purple: ['Indigo', 'Índigo'] }; // the keys are historical: 'green' is now the blue
let FAV = FAVS.includes(localStorage.getItem(FAV_STORE)) ? localStorage.getItem(FAV_STORE) : 'teal';
document.documentElement.dataset.fav = FAV;
function setFav(c) { if (!FAVS.includes(c)) return; FAV = c; localStorage.setItem(FAV_STORE, c); document.documentElement.dataset.fav = c; applyIcon(); render({ keepScroll: true }); }
const ES = {
  Beach: 'Playa', Lake: 'Lago', Countryside: 'Campo', Coast: 'Costa', Mountains: 'Montaña',
  'White sand': 'Arena blanca', 'Calm water': 'Agua tranquila', 'Kids club': 'Club infantil', Babysitting: 'Niñera', Pool: 'Piscina', 'Whole house': 'Casa entera', 'All-inclusive': 'Todo incluido',
  Everything: 'Todos', 'Not answered': 'Sin responder', 'We said yes': 'Nos gustan', 'Anyone said yes': 'Con algún sí',
  Suggested: 'Sugeridos', 'Most loved': 'Más votados', 'Closest to us': 'Más cerca de nosotros', 'Farthest from us': 'Más lejos de nosotros', 'Lowest price': 'Más baratos', 'Highest price': 'Más caros', 'A to Z': 'De la A a la Z',
  Restaurant: 'Restaurante', Chef: 'Chef', Nanny: 'Niñera', Spa: 'Spa',
  Map: 'Mapa', Explore: 'Explorar', 'One by one': 'Uno a uno', Answers: 'Respuestas', Settings: 'Ajustes',
  Website: 'Web', Call: 'Llamar', Email: 'Correo',
  'Getting there': 'Cómo llegar', 'Late June': 'A finales de junio', Phone: 'Teléfono', Address: 'Dirección',
  'Good to know': 'Conviene saber', 'Useful links': 'Enlaces útiles', 'Only you see this': 'Solo lo ves tú',
  Views: 'Vistas', Host: 'Anfitrión', Links: 'Enlaces', Filters: 'Filtros', Clear: 'Quitar', 'Links for everyone': 'Enlaces para todos',
  'Nothing matches': 'No hay coincidencias', 'Try fewer filters.': 'Prueba con menos filtros.', 'Clear filters': 'Quitar filtros',
  'Previous photo': 'Foto anterior', 'Next photo': 'Foto siguiente', 'Zoom in': 'Acercar', 'Zoom out': 'Alejar', 'Show all': 'Ver todo',
  'You love it': 'Te encanta', 'Love it': 'Me encanta', Close: 'Cerrar', 'Your room': 'Tu habitación', 'Who likes it': 'A quién le gusta', 'Nobody yet': 'A nadie todavía',
  'With flights': 'Con vuelos', 'Without flights': 'Sin vuelos', 'What it has': 'Qué tiene', 'The catch': 'Inconvenientes', 'Pros and cons': 'Pros y contras', 'If we go in July': 'Si vamos en julio', 'If we go at New Year': 'Si vamos en Año Nuevo', 'Why it works': 'A favor', 'Watch out': 'En contra', 'Suggested rooms': 'Habitaciones sugeridas', 'Where it is': 'Dónde está',
  'Search the web': 'Buscar en internet', 'Not for us': 'No, gracias', 'Photo credits': 'Créditos de las fotos', 'Link copied': 'Enlace copiado', 'Share this place': 'Compartir este lugar', 'Copy link': 'Copiar enlace', 'Closed then': 'Cerrado en esas fechas', Closed: 'Cerrado', 'No rate yet': 'Sin tarifa aún', 'Checked rate': 'Tarifa verificada', 'Published rate': 'Tarifa publicada', 'Rough estimate': 'Estimación aproximada', without: 'sin', 'Per night': 'Por noche', Rooms: 'Habitaciones', 'Entry rooms': 'Hab. básicas', 'One place for everyone': 'Un solo lugar para todos', 'With entry-level rooms': 'Con habitaciones básicas', 'Good to know': 'A tener en cuenta', 'Where this comes from': 'De dónde sale', Priced: 'Cotizado', 'Ask for a quote': 'Pedir cotización', 'with flights': 'con vuelos', 'without flights': 'sin vuelos', 'Price and availability': 'Precio y disponibilidad', Source: 'Fuente', solid: 'firme', fair: 'razonable', rough: 'aproximado', Dates: 'Fechas', 'For all eleven: 15 nights in July, 14 over New Year. Flights are business class for everyone, to the nearest big airport. July uses fares seen on 22 December 2026; New Year is an estimate until those go on sale.': 'Para los once: 15 noches en julio, 14 en Año Nuevo. Los vuelos son en business para todos, hasta el aeropuerto grande más cercano. Julio usa tarifas vistas el 22 de diciembre de 2026; Año Nuevo es una estimación hasta que salgan a la venta.', 'Partly bookable': 'Disponible en parte', Availability: 'Disponibilidad', 'Nonstop flight': 'Vuelo directo', 'Near airport': 'Traslado corto', 'Not on sale now': 'No está a la venta', 'Hide closed or not bookable': 'Ocultar cerrados o no reservables', 'Old dates, scaled': 'Fechas anteriores, ajustado', 'Not for the full dates': 'No para todas las fechas', Weather: 'El clima', 'Change your answer': 'Cambiar tu respuesta', Sort: 'Ordenar', 'You love this. Tap to undo': 'Te encanta. Toca para deshacer', 'You passed': 'Lo descartaste',
  Has: 'Tiene', Yes: 'Sí', Pass: 'Paso', 'Go again': 'Empezar de nuevo', 'Back to the last one': 'Volver al anterior', 'More about this place': 'Más sobre este lugar',
  'Most loved so far': 'El más votado por ahora', 'Who has answered': 'Quién ha respondido', 'Places with answers': 'Lugares con respuestas', 'No answers yet': 'Aún no hay respuestas', 'Go one by one': 'Verlos uno a uno',
  'Type of stay': 'Tipo de alojamiento', 'The map didn’t load. Check your connection and try again.': 'El mapa no cargó. Revisa tu conexión y vuelve a intentarlo.', 'Try again': 'Reintentar', 'Nothing in this part of the map': 'No hay nada en esta parte del mapa', 'Zoom out or move the map.': 'Aleja el mapa o muévelo.', 'All places': 'Todos los lugares', 'Open photo': 'Abrir foto', 'What do you think?': '¿Qué te parece?', 'Kind of place': 'Tipo de lugar', Where: 'Dónde', 'Must have': 'Tiene que tener', Show: 'Mostrar', 'Price with flights': 'Precio con vuelos', 'Highest price': 'Precio máximo', 'Any price': 'Cualquier precio', 'None match': 'Ninguno coincide',
  Done: 'Listo', 'Copy this link': 'Copia este enlace', 'Saved. Everyone can see you love it.': 'Guardado. Todos pueden ver que te encanta.', 'That didn’t save. Check your connection.': 'No se ha guardado. Revisa tu conexión.',
  Language: 'Idioma', 'App color': 'Color de la app', 'Like it': 'Me gusta', 'You like it': 'Te gusta', 'Favorite': 'Favorito', 'Saved. Everyone can see you like it.': 'Guardado. Todos pueden ver que te gusta.', 'A favorite. Everyone can see you love it.': 'Favorito. Todos pueden ver que te encanta.', 'You like this. Tap to undo': 'Te gusta. Toca para deshacer', 'You': 'Tú', 'Summer 2027': 'Verano 2027', Place: 'Lugar',
};
const tx = (s) => (isEs() && ES[s]) || s;
// a place in the chosen language: the Spanish text sits next to the English and falls back to it
function localize(o) {
  const e = o.es || {};
  if (!isEs() || !Object.keys(e).length) return o.price?.seasons ? { ...o, price: seasonal(o.price) } : o;
  const pick = (k) => e[k] || o[k];
  const i = o.info || {}, ei = e.info || {};
  return {
    ...o, bay: pick('bay'), island: pick('island'), country: pick('country'), line: pick('line'), catch: pick('catch'), caption: pick('caption'),
    info: { ...i, pros: ei.pros || i.pros, cons: ei.cons || i.cons, about: ei.about || i.about, season: ei.season || i.season, when: ei.when || i.when, short: ei.short || i.short, airport: ei.airport || i.airport, links: (i.links || []).map((l, n) => ({ ...l, label: ei.links?.[n] || l.label })) },
    units: o.unitsEs && Object.keys(o.unitsEs).length ? o.unitsEs : o.units,
    price: o.price && seasonal({ ...o.price, note: o.price.noteEs || o.price.note }),
  };
}
const shown = (raw) => ({ ...raw, options: raw.options.map(localize) });
function setLang(l) {
  LANG = l; localStorage.setItem(LANG_STORE, l);
  document.documentElement.lang = l;
  S.board = shown(S.raw);
  document.title = 'YOLO27';
  $('#detail').setAttribute('aria-label', tx('Place'));
  render({ keepScroll: true });
  glMap?.setStyle(styled(baseStyle, DARK.matches));
}

// ── state ────────────────────────────────────────────
const F0 = { stay: '', kind: [], where: [], tags: [], show: 'all', max: 0, avail: false, sort: 'suggested' };
const S = {
  key: null, raw: null, board: null, mode: localStorage.getItem(MODE_STORE) || 'map',
  sel: null, open: null, deckAt: 0, deckIds: [], busy: false, dragging: false,
  pane: null, refit: false, area: false, hot: null, listY: 0, pi: {}, f: loadFilters(),
};
function loadFilters() { try { const f = { ...F0, ...JSON.parse(localStorage.getItem(FILTER_STORE) || '{}') }; f.where = [...new Set((f.where || []).map(groupOf))]; return f; } catch { return { ...F0 }; } }
const saveFilters = () => localStorage.setItem(FILTER_STORE, JSON.stringify(S.f));

// ── helpers ──────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// A photo is either a local file ({src, th}) or a Wikimedia Commons file path ({f: 'e/e1/Name.jpg'}).
const CMS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
const cms = (f, w) => `${CMS}${f}/${w}px-${f.slice(f.lastIndexOf('/') + 1)}`;
// photos of the stays themselves live in the trip's own storage: a large copy and a small one per photo
const STORE = `${SUPABASE_URL}/storage/v1/object/public/trip27-photos/`;
// each comes in three sizes, so a small card never downloads the big copy
const pic = (p) => (p.s ? { src: `${STORE}${p.s}.webp`, m: `${STORE}${p.s}-m.webp`, th: `${STORE}${p.s}-t.webp`, set: `${STORE}${p.s}-t.webp 480w, ${STORE}${p.s}-m.webp 800w, ${STORE}${p.s}.webp 1600w`, by: p.by, c: p.c }
  : p.f ? { src: cms(p.f, 1280), m: cms(p.f, 960), th: cms(p.f, 330), set: `${cms(p.f, 330)} 330w, ${cms(p.f, 500)} 500w, ${cms(p.f, 960)} 960w, ${cms(p.f, 1280)} 1280w`, by: p.by, c: p.c } : p);
const pics = (o) => (o.photos?.length ? o.photos.map(pic) : [{ src: `photos/${o.id}.jpg`, th: `thumbs/${o.id}.jpg` }]);
const thumb = (o) => pics(o)[0].th || pics(o)[0].src;
// Host only: the trip may be 9–24 July 2027 or 27 December 2027–10 January 2028. The season picked in the
// filter bar decides which checked price stands in for a place's price everywhere (cards, sort, max).
const SEASON_STORE = 'trip27.season', SEASONS = [['summer', '9–24 Jul 2027', '9–24 Jul 2027'], ['winter', '27 Dec–10 Jan', '27 Dic–10 Ene']];
const NIGHTS = { summer: 15, winter: 14 };
const season = () => (localStorage.getItem(SEASON_STORE) === 'winter' ? 'winter' : 'summer');
const seasonName = (k) => SEASONS.find((x) => x[0] === k)[isEs() ? 2 : 1];
function seasonal(p) {
  const d = p.seasons?.[season()]; if (!d) return p;
  if (d.open === false) return { ...p, closed: true, w: null, wo: null };
  return d.wo ? { ...p, w: d.w || d.wo, wo: d.wo, wEst: true, woEst: d.conf !== 'high' } : { ...p, unknown: true, part: !!(d.part || d.nobook), w: null, wo: null };
}
const priceTag = (p) => (p.closed ? tx('Closed then') : p.unknown ? tx('Ask for a quote') : money(p.w, p.wEst));
const seaTag = (d) => (d.open === false ? ['off', 'Closed'] : d.part ? ['mid', 'Partly bookable'] : d.nobook ? ['off', 'Not on sale now'] : !d.wo ? ['ask', 'No rate yet'] : d.scaled ? ['ask', 'Old dates, scaled'] : { high: ['ok', 'Checked rate'], medium: ['mid', 'Published rate'] }[d.conf] || ['ask', 'Rough estimate']);
const PRICE_BASIS = 'For all eleven: 15 nights in July, 14 over New Year. Flights are business class for everyone, to the nearest big airport. July uses fares seen on 22 December 2026; New Year is an estimate until those go on sale.';
// both seasons side by side, with what each number rests on
function seasonsBlock(p) {
  if (!p?.seasons) return '';
  const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');
  // the first sentence says it; the rest sits behind "Where this comes from"
  const first = (t) => cap((t || '').split(/(?<=\.)\s+/)[0].replace(/\.$/, ''));
  const cell = (k) => {
    const d = p.seasons[k]; if (!d) return '';
    const src = (d.src || []).map(safe).filter(Boolean).slice(0, 3), av = isEs() ? d.availEs || d.avail : d.avail;
    const full = NIGHTS[k], of = (n) => (isEs() ? `${n} de ${full} noches` : `${n} of ${full} nights`);
    const closed = d.open === false, tag = seaTag(d);
    return `<div class="sea${k === season() ? ' on' : ''}"><div class="seah"><h4>${seasonName(k)}</h4><span class="stag ${tag[0]}">${tx(tag[1])}</span></div>
      ${closed ? `<p class="big off">${tx('Closed then')}</p>` : d.wo ? `<p class="big">${d.w ? `${money(d.w, true)} <small>${tx('with flights')}</small>` : `${money(d.wo, true)} <small>${tx('without flights')}</small>`}</p>${d.w ? `<p class="sub">${money(d.wo, d.conf !== 'high')} ${tx('without flights')}${d.nights && d.nights < full ? ` · ${of(d.nights)}` : ''}</p>` : ''}` : d.part ? `<p class="big off">${tx('Not for the full dates')}</p><p class="sub">${money(d.part.wo, true)} ${tx('without flights')} · ${of(d.part.nights)}</p>` : `<p class="big off">${tx('Ask for a quote')}</p>`}
      <dl>${d.nightly && !closed ? `<dt>${tx('Per night')}</dt><dd>${esc(cap(d.nightly))}</dd>` : ''}${(d.units || p.seasons.units) && !closed && (d.wo || d.part) ? `<dt>${tx('Rooms')}</dt><dd>${esc(cap((d.units || p.seasons.units).split(/[;(]/)[0].trim()))}</dd>` : ''}${d.base?.wo && !closed ? `<dt>${tx('Entry rooms')}</dt><dd>${money(d.base.w, true)} ${tx('with flights')}</dd>` : ''}</dl>
      ${av ? `<p class="note2">${esc(first(av))}.</p>` : ''}
      ${d.basis || src.length ? `<details><summary>${tx('Where this comes from')}</summary>${d.basis ? `<p>${esc(d.basis)}</p>` : ''}${src.length ? `<p>${src.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${tx('Source')} ${i + 1}</a>`).join(' · ')}</p>` : ''}</details>` : ''}</div>`;
  };
  return `<h3>${icon('lock', 17)} ${tx('Price and availability')}</h3><div class="seas">${cell('summer')}${cell('winter')}</div>${p.seasons.alt ? `<p class="hostnote">${icon('users', 13, 2)} <span><b>${tx('One place for everyone')}:</b> ${esc(p.seasons.alt)}</span></p>` : ''}<p class="fine">${tx(PRICE_BASIS)}</p>`;
}
const money = (r, est) => (r ? `${est ? '~' : ''}$${r[0]}${r[1] ? '–' + r[1] : ''}k` : '');
const top = (r) => (r ? r[r.length - 1] : 0);
const onlyYou = () => `<span class="only">${icon('lock', 13, 2)} ${tx('Only you see this')}</span>`;
const me = () => S.board.me;
const isHost = () => !!S.board?.me?.host;
const opts = () => S.board.options;
const byId = (id) => opts().find((o) => o.id === id);
const hh = () => S.board.households;
const vote = (hid, oid) => S.board.votes?.[hid]?.[oid] || null;
const myVote = (oid) => vote(me().id, oid);
// an answer is no, yes or love (a favourite); love counts as a yes too, and double when ranking
const likes = (v) => v === 'yes' || v === 'love';
const yesFrom = (o) => hh().filter((h) => likes(vote(h.id, o.id)));
const lovesFrom = (o) => hh().filter((h) => vote(h.id, o.id) === 'love');
const score = (o) => yesFrom(o).length + lovesFrom(o).length;
const pair = (h) => `${esc(h.a)} &amp; ${esc(h.b)}`;
const ini = (h) => esc((h.a[0] || '') + (h.b[0] || ''));
const where = (o) => [...new Set([o.bay, o.island, o.country].filter(Boolean))].slice(0, 3).join(', ');
const places = (n) => `${n} ${isEs() ? (n === 1 ? 'lugar' : 'lugares') : (n === 1 ? 'place' : 'places')}`;
// practical info: the place's own pages, a phone number, directions, how to get there
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const safe = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
const mapsUrl = (o) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([o.name, o.info?.address || [o.bay, o.island].filter(Boolean).join(', ')].join(', '))}`;
// where it is: a small map in the page, which opens up to move around in. The map itself is made
// once and moved from place to place (see miniMap); this is only its frame. Phones only: a
// computer has the big map.
function placeMap(o) {
  if (!Number.isFinite(o.lat) || !Number.isFinite(o.lon)) return '';
  const es = isEs();
  return `<section class="pmap" data-pmap="${esc(o.id)}"><h3>${icon('map', 17)} ${tx('Where it is')}</h3>
    <div class="pmbox"><div class="pmslot"></div>
      <button class="pmtap" data-pmtoggle tabindex="-1" aria-hidden="true"></button>
      <div class="pmzoom"><button class="iconbtn" data-pmz="1" aria-label="${es ? 'Acercar' : 'Zoom in'}">${icon('plus', 18, 2)}</button><button class="iconbtn" data-pmz="-1" aria-label="${es ? 'Alejar' : 'Zoom out'}">${icon('minus', 18, 2)}</button></div>
      <button class="btn sm pmbtn" data-pmtoggle aria-expanded="false"><span class="a">${es ? 'Ampliar' : 'Expand'}</span><span class="b">${es ? 'Reducir' : 'Collapse'}</span>${icon('chevron', 15, 2.2)}</button>
      <div class="pmcr"><div class="pmcri"><button data-pmcr aria-expanded="false" aria-label="${es ? 'Créditos del mapa' : 'Map credits'}">${icon('info', 18, 2)}</button><span><a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a></span></div></div></div></section>`;
}
const creditsOpen = (w, on) => { w.classList.toggle('on', on); w.querySelector('button').setAttribute('aria-expanded', on); };
// a tap anywhere else folds the credits again
document.addEventListener('click', (e) => { const w = document.querySelector('.pmcr.on'); if (w && !w.contains(e.target)) creditsOpen(w, false); }, true);
// how each household flies there, as a boarding pass: the way in comes with the place (info.way)
const wayMins = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
// time on the planes themselves, from takeoff to landing: waiting between flights is not counted, the stops are shown beside it
const airMins = (r) => (r?.legs || []).reduce((n, l) => n + (l.mins || 0), 0);
// airline marks, all framed alike: <code>-a.webp for a white tile, <code>-b.webp for a dark one
const logoFile = (c) => encodeURIComponent(c || '');
const WAY_ICON = { car: 'car', boat: 'ship', ferry: 'ship', train: 'route' };
function wayThere(o, who = me().id) {
  const w = o.info?.way, es = isEs();
  if (!w?.routes) return '';
  const h = hh().find((x) => x.id === who) || me(), r = w.routes[h.id] || {}, legs = r.legs || [];
  const tr = w.transfer && (es ? w.transfer.es || w.transfer.en : w.transfer.en), note = es ? r.note_es || r.note_en : r.note_en;
  const order = [...hh()].sort((x, y) => (y.id === me().id) - (x.id === me().id));
  const stops = legs.slice(0, -1).map((l) => l.to);
  const from = legs[0]?.from, to = legs.length ? legs[legs.length - 1].to : w.arrive?.code;
  const top = legs.length ? `<div class="bptop">
      <div class="bpe"><b>${esc(from)}</b><span>${esc(h.home || '')}</span></div>
      <div class="bpmid"><span class="bpt">${airMins(r) ? wayMins(airMins(r)) : ''}</span><i>${icon('plane', 16, 2)}</i><span class="bps">${stops.length ? `${stops.length} ${es ? (stops.length === 1 ? 'escala' : 'escalas') : (stops.length === 1 ? 'stop' : 'stops')} · ${stops.map(esc).join(', ')}` : (es ? 'Directo' : 'Nonstop')}</span></div>
      <div class="bpe r"><b>${esc(to)}</b><span>${esc((to === w.arrive?.code && w.arrive?.city) || '')}</span></div>
    </div>` : '';
  const rows = legs.map((l) => `<li><span class="al">${esc(l.al || '')}<picture><source media="(prefers-color-scheme: dark)" srcset="${STORE}airlines/${logoFile(l.al)}-b.webp"><img src="${STORE}airlines/${logoFile(l.al)}-a.webp" alt="" loading="lazy"></picture></span><span class="lg"><b>${esc(l.airline || l.al || '')}</b><small>${esc(l.from)} ${es ? 'a' : 'to'} ${esc(l.to)}</small></span><span class="d">${l.mins ? wayMins(l.mins) : ''}</span></li>`).join('')
    + (tr ? `<li class="tr"><span class="al">${icon(WAY_ICON[w.transfer.mode] || 'plane', 19)}</span><span class="lg"><b>${esc(tr[0].toUpperCase() + tr.slice(1))}</b><small>${esc(o.name)}</small></span></li>` : '');
  return `<section class="way" data-wayof="${esc(o.id)}"><h3>${icon('plane', 17)} ${es ? 'Cómo llego' : 'How to get there'}</h3>
    <div class="wseg seg" role="group" aria-label="${es ? 'Desde dónde' : 'From where'}" style="--i:${order.findIndex((x) => x.id === h.id)}"><i class="wpill" aria-hidden="true"></i>${order.map((x) => `<button data-way="${esc(x.id)}" aria-pressed="${x.id === h.id}"><b>${esc(w.routes[x.id]?.legs?.[0]?.from || x.a)}</b><span>${esc(x.home === 'Buenos Aires' ? 'Bs. As.' : x.home || '')}</span></button>`).join('')}</div>
    <div class="wbody"><div class="bp${legs.length ? '' : ' flat'}">${top}<ol class="bplegs">${rows}</ol>${note ? `<p class="bpnote">${esc(note)}</p>` : ''}</div>
    <p class="fine">${es ? `La ruta habitual hoy para ${pair(h)}. El total es tiempo de vuelo, sin las esperas entre vuelos. Los horarios de 2027 todavía no se publican.` : `The usual route today for ${pair(h)}. The total is flying time, without the waits between flights. Schedules for 2027 aren’t out yet.`}</p></div></section>`;
}
// open or close a block with its height easing between the two sizes. `during` puts back the taller
// look while it closes, so the text slides away instead of being cut first; `change` then lands for good.
// The bottom edge fades out while it moves, so no line is ever cut in half.
function easeHeight(el, change, during) {
  const look = () => [el.getBoundingClientRect().height, getComputedStyle(el).getPropertyValue('--fade') || '0px'];
  const [from, fade0] = look();
  el.anim?.cancel(); change(el);
  const [to, fade1] = look();
  if (REDUCED.matches || Math.abs(to - from) < 2) return;
  if (during) during(el);
  el.style.overflow = 'hidden'; el.classList.add('fading');
  const ms = Math.min(520, 280 + Math.abs(to - from) * 0.6), soft = '2.9em';
  const a = (el.anim = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: ms, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' })); // held at the end until the real size is in place
  const f = el.animate([{ '--fade': fade0 }, { '--fade': soft, offset: 0.15 }, { '--fade': soft, offset: 0.55 }, { '--fade': fade1 }], { duration: ms, easing: 'linear', fill: 'forwards' });
  a.onfinish = () => { if (el.anim !== a) return; if (during) change(el); el.anim = null; a.cancel(); };
  a.oncancel = () => { f.cancel(); if (el.anim && el.anim !== a) return; el.style.overflow = ''; el.classList.remove('fading'); };
}
// the long description: four lines to start with, and the rest on request
function aboutBlock(o) {
  const t = o.info?.about; if (!t) return '';
  const long = t.length > 330;
  return `<div class="aboutw"><p class="about${long ? ' clamp' : ''}">${esc(t)}</p>${long ? `<button class="link aboutmore" data-aboutmore aria-expanded="false"><span class="a">${isEs() ? 'Leer más' : 'Read more'}</span><span class="b">${isEs() ? 'Leer menos' : 'Show less'}</span></button>` : ''}</div>`;
}
function practical(o) {
  const i = o.info || {}, own = (i.links || []).filter((l) => safe(l.url) && l.label), bare = (u) => u.replace(/[?#].*$/, '').replace(/\/$/, '');
  // the place's own website always comes first
  const site = safe(i.site), links = (site && !own.some((l) => bare(l.url) === bare(site)) ? [{ url: site, label: tx('Website') }, ...own] : own).slice(0, 5);
  const facts = [
    i.airport && !i.way?.routes && `<li>${icon('plane', 17)}<span><b>${tx('Getting there')}</b>${esc(i.airport)}</span></li>`,
    i.season && `<li>${icon('sun', 17)}<span><b>${tx('Weather')}</b>${esc(i.season)}</span></li>`,
    i.phone && `<li>${icon('phone', 17)}<span><b>${tx('Phone')}</b><a href="tel:${esc(i.phone.replace(/[^+\d]/g, ''))}">${esc(i.phone)}</a></span></li>`,
    i.email && `<li>${icon('mail', 17)}<span><b>${tx('Email')}</b><a href="mailto:${esc(i.email)}">${esc(i.email)}</a></span></li>`,
    i.address && `<li>${icon('pin', 17)}<span><b>${tx('Address')}</b><a href="${esc(mapsUrl(o))}" target="_blank" rel="noopener noreferrer">${esc(i.address)}</a></span></li>`,
  ].filter(Boolean).join('');
  const ls = links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span><b>${esc(l.label)}</b><small>${esc(host(l.url))}</small></span>${icon('ext', 16)}</a></li>`).join('');
  return `${facts ? `<h3>${icon('info', 17)} ${tx('Good to know')}</h3><ul class="facts">${facts}</ul>` : ''}
    ${ls ? `<h3>${icon('link', 17)} ${tx('Useful links')}</h3><ul class="weblinks">${ls}</ul>` : ''}`;
}
const lookUp = (o) => `https://www.google.com/search?q=${encodeURIComponent(`${o.name} ${o.island}`)}`;

// ── filters ──────────────────────────────────────────
// host only: closed on the chosen dates, or bookable for only part of them
const unavailable = (o) => !!(o.price && (o.price.closed || o.price.part));
const hasTag = (o, t) => { const w = o.info?.way;
  if (t === 'nonstop') return w?.routes?.[me().id]?.legs?.length === 1;
  if (t === 'near_airport') return w?.transfer?.mins != null && w.transfer.mins <= 60;
  return (o.tags || []).includes(t); };
function matches(o, f = S.f) {
  if (f.stay && stayOf(o) !== f.stay) return false;
  if (f.kind.length && !f.kind.includes(o.kind || 'beach')) return false;
  if (f.where.length && !f.where.includes(groupOf(o.region))) return false;
  if (f.tags.some((t) => !hasTag(o, t))) return false;
  if (f.show === 'todo' && myVote(o.id)) return false;
  if (f.show === 'ours' && !likes(myVote(o.id))) return false;
  if (f.show === 'loved' && !yesFrom(o).length) return false;
  if (isHost() && f.max && o.price && (!o.price.w || top(o.price.w) > f.max)) return false;
  if (isHost() && f.avail && unavailable(o)) return false;
  return true;
}
// flying time from this household's home airport, in minutes: what "close" means here
const tripMins = (o) => airMins(o.info?.way?.routes?.[me().id]);
// shown on cards while the list is sorted by it, so the order explains itself
const tripTag = (o) => ((S.f.sort === 'near' || S.f.sort === 'far') && tripMins(o) ? `${wayMins(tripMins(o))} ${isEs() ? 'de vuelo' : 'flying'}` : '');
function sorted(list) {
  const i = (o) => opts().indexOf(o);
  if (S.f.sort === 'near') return list.sort((a, b) => (tripMins(a) || 1e9) - (tripMins(b) || 1e9) || i(a) - i(b));
  if (S.f.sort === 'far') return list.sort((a, b) => tripMins(b) - tripMins(a) || i(a) - i(b));
  if (S.f.sort === 'loved') return list.sort((a, b) => score(b) - score(a) || i(a) - i(b));
  // by name; generic ones ("A villa in…") file under the place, not under A
  if (S.f.sort === 'az') { const k = (o) => o.name.replace(/^(A|An|The)\s+/i, ''); return list.sort((a, b) => k(a).localeCompare(k(b), LANG || 'en', { sensitivity: 'base' })); }
  if (S.f.sort === 'price' && isHost()) return list.sort((a, b) => (top(a.price?.w) || 1e9) - (top(b.price?.w) || 1e9));
  // places with no price for these dates (closed, or no quote yet) go last either way
  if (S.f.sort === 'pricehi' && isHost()) return list.sort((a, b) => (top(b.price?.w) || -1) - (top(a.price?.w) || -1));
  return list.sort((a, b) => mix(a.id) - mix(b.id));
}
// "Suggested" is a fresh shuffle each visit, steady while you stay
const SEED = Math.random() * 1e9 | 0;
function mix(id) { let h = SEED; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 2654435761); return (h ^ (h >>> 15)) >>> 0; }
const visible = () => sorted(opts().filter((o) => matches(o)));
const activeCount = () => !!S.f.stay + S.f.kind.length + S.f.where.length + S.f.tags.length + (S.f.show !== 'all') + (isHost() && S.f.max ? 1 : 0) + (isHost() && S.f.avail ? 1 : 0);
function setFilter(fn) {
  fn(S.f); saveFilters();
  S.refit = true; S.area = false;
  const vis = visible();
  if (!vis.some((o) => o.id === S.sel)) S.sel = vis[0]?.id || null;
  if (S.pane && !vis.some((o) => o.id === S.pane)) S.pane = null;
  resetDeck(); render({ keepScroll: true }); arrive(true);
  if ($('#filters').open && !$('#filters').leaving) filtersSheet(true);
}
const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

let toastT;
function toast(msg, ic = '') {
  const t = document.getElementById('toast');
  t.innerHTML = `${ic ? icon(ic, 18, 2.2) : ''}<span>${esc(msg)}</span>`; t.classList.toggle('big', ic === 'star'); t.hidden = false;
  // beside the map, the message sits right above the answer bar it is about, not across the pane's edge
  const a = DESK.matches ? document.querySelector('.pact .act') : null, r = a?.getBoundingClientRect();
  if (r && r.width) { const cx = r.left + r.width / 2, half = Math.min(cx, innerWidth - cx) - 16; t.style.left = `${cx - half}px`; t.style.right = `${innerWidth - cx - half}px`; t.style.bottom = `${innerHeight - r.top + 14}px`; }
  else t.style.left = t.style.right = t.style.bottom = '';
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200 + msg.length * 20);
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
// the last board is kept on the device, so the app opens instantly and then refreshes
const BOARD_STORE = 'trip27.board';
const loadBoard = async () => {
  const [b] = await Promise.all([rpc('trip27_board', { p_key: S.key }), loadTops()]);
  try { localStorage.setItem(BOARD_STORE, JSON.stringify({ k: S.key, b })); } catch { /* full: skip */ }
  return b;
};
const savedBoard = (k) => { try { const c = JSON.parse(localStorage.getItem(BOARD_STORE)); return c?.k === k ? c.b : null; } catch { return null; } };
const sendVote = (oid, v) => rpc('trip27_vote', { p_key: S.key, p_option: oid, p_vote: v });

// ── a link to one place ──────────────────────────────
// The address bar carries the open place as #p=<id>, so it can be shared and Back closes it.
// The link people share never has a household key in it: each person opens it as themselves.
const placeInUrl = () => (location.hash.match(/[#&]p=([\w-]+)/) || location.search.match(/[?&]p=([\w-]+)/))?.[1] || null;
const placeUrl = (id) => `${location.origin}${location.pathname}?p=${encodeURIComponent(id)}`;
const openPlace = (id) => (S.mode === 'map' && DESK.matches ? openPane(id) : openDetail(id));
function markPlace(id) {
  const want = id ? `#p=${id}` : '', cur = placeInUrl() ? location.hash : '';
  if (want === cur) return;
  // opening adds a history step (so Back closes the place); closing just clears the hash
  if (id && !cur) history.pushState(null, '', `${location.pathname}${location.search}${want}`);
  else history.replaceState(null, '', `${location.pathname}${location.search}${want}`);
}
addEventListener('popstate', () => {
  if ($('#photos').open) $('#photos').close();
  const id = placeInUrl(), open = S.pane || S.open;
  if (id === open || !S.board) return;
  if (id && byId(id)) return openPlace(id);
  if (S.open) $('#detail').close(); else if (S.pane) closePane();
});
// Phones open the share sheet; everywhere else the button copies the link. Its icon and name say which.
const canShare = () => !!navigator.share && !DESK.matches;
const shareAs = () => canShare() ? ['share', tx('Share this place')] : ['link', tx('Copy link')];
async function sharePlace(id, b) {
  const o = byId(id), url = placeUrl(id); if (!o) return;
  if (canShare()) { try { await navigator.share({ title: o.name, url }); } catch { /* cancelled */ } return; }
  try { await navigator.clipboard.writeText(url); toast(tx('Link copied'), 'check'); }
  catch { prompt(tx('Copy this link'), url); }
}
const shareBtn = (o, cls = 'shr') => { const [ic, name] = shareAs(); return `<button class="iconbtn ${cls}" data-shareplace="${esc(o.id)}" aria-label="${name}" title="${name}">${icon(ic, 18)}</button>`; };

// ── one place as a PDF ───────────────────────────────
// Made on the device (pdf.js). Everyone can save one; the prices are only in the host's.
const pdfBtn = (o, cls = 'shr') => { const n = isEs() ? 'Guardar en PDF' : 'Save as PDF'; return `<button class="iconbtn ${cls}" data-pdf="${esc(o.id)}" aria-label="${n}" title="${n}">${icon('pdf', 18)}</button>`; };
function pdfData(o) {
  const es = isEs(), i = o.info || {}, p = isHost() ? o.price : null, full = (h) => `${h.a} & ${h.b}`, cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');
  const prices = !p?.seasons ? [] : ['summer', 'winter'].filter((k) => p.seasons[k]).map((k) => {
    const d = p.seasons[k], n = NIGHTS[k], of = (x) => (es ? `${x} de ${n} noches` : `${x} of ${n} nights`), closed = d.open === false, units = d.units || p.seasons.units, rows = [];
    const some = !closed && d.nights && d.nights < n ? ` · ${of(d.nights)}` : '';
    const [big, bigNote, sub] = closed ? [tx('Closed then')] : d.wo ? (d.w ? [money(d.w, true), tx('with flights'), `${money(d.wo, d.conf !== 'high')} ${tx('without flights')}${some}`] : [money(d.wo, true), tx('without flights') + some])
      : d.part ? [tx('Not for the full dates'), `${money(d.part.wo, true)} ${tx('without flights')} · ${of(d.part.nights)}`] : [tx('Ask for a quote')];
    if (d.nightly && !closed) rows.push([tx('Per night'), cap(d.nightly)]);
    if (units && !closed && (d.wo || d.part)) rows.push([tx('Rooms'), cap(units)]);
    if (d.base?.wo && !closed) rows.push([tx('Entry rooms'), `${money(d.base.w, true)} ${tx('with flights')}`]);
    return { dates: seasonName(k), tag: tx(seaTag(d)[1]), big, bigNote, sub, off: closed || !d.wo, rows, note: cap((es && d.availEs) || d.avail), basis: d.basis || '', src: (d.src || []).map(safe).filter(Boolean) };
  });
  const priceNotes = !p ? [] : p.seasons ? [p.seasons.alt && `${tx('One place for everyone')}: ${p.seasons.alt}`, tx(PRICE_BASIS)].filter(Boolean)
    : [p.w && `${tx('With flights')}: ${money(p.w, p.wEst)}`, p.wo && `${tx('Without flights')}: ${money(p.wo, p.woEst)}`, p.note].filter(Boolean);
  const on = Object.entries(o.onsite || {}).filter(([k]) => !(k === 'nanny' && o.tags?.includes('nanny'))), onName = ([k, v]) => tx(ON[k] || k) + (v === 'ask' ? (es ? ' bajo petición' : ' on request') : '');
  const both = (a, b) => [...(a || []).map((x) => [true, x]), ...(b || []).map((x) => [false, x])], cons = i.cons?.length ? i.cons : o.catch ? [o.catch] : [];
  const lists = [{ h: tx('Why it works'), items: both(i.pros) }, { h: tx('Watch out'), items: both(null, cons) }, { h: tx('If we go in July'), items: both(i.when?.jul?.pros, i.when?.jul?.cons) }, { h: tx('If we go at New Year'), items: both(i.when?.ny?.pros, i.when?.ny?.cons) }].filter((l) => l.items.length);
  const w = i.way, tr = w?.transfer && (es ? w.transfer.es || w.transfer.en : w.transfer.en);
  const way = !w?.routes ? [] : hh().map((h) => { const r = w.routes[h.id] || {}, legs = r.legs || [];
    const line = legs.length ? [legs[0].from, ...legs.map((l) => l.to)].join(' – ') : '', n = legs.length - 1;
    return { k: full(h), k2: h.home || '', v: [line, airMins(r) && `${wayMins(airMins(r))} ${es ? 'de vuelo' : 'flying'}`, legs.length && (n ? `${n} ${es ? (n === 1 ? 'escala' : 'escalas') : (n === 1 ? 'stop' : 'stops')}` : (es ? 'Directo' : 'Nonstop'))].filter(Boolean).join('  ·  ') || (es ? r.note_es || r.note_en : r.note_en) || '',
      v2: [[...new Set(legs.map((l) => l.airline || l.al))].join(', '), line && (es ? r.note_es || r.note_en : r.note_en)].filter(Boolean).join('. ') }; }).filter((r) => r.v);
  const wayNote = way.length ? [tr && `${es ? 'Desde el aeropuerto' : 'From the airport'}: ${tr}.`, es ? 'Es la ruta habitual hoy. Los horarios de 2027 todavía no se publican.' : 'These are the usual routes today. Schedules for 2027 aren’t out yet.'].filter(Boolean).join(' ') : '';
  const site = safe(i.site), bare = (u) => u.replace(/[?#].*$/, '').replace(/\/$/, ''), own = (i.links || []).filter((l) => safe(l.url) && l.label);
  const links = [...(site && !own.some((l) => bare(l.url) === bare(site)) ? [{ url: site, label: tx('Website') }] : []), ...own].map((l) => ({ k: l.label, v: host(l.url), url: l.url }));
  const by = [...new Set((o.photos || []).map((x) => x.by).filter(Boolean))].join(', '), day = new Date().toLocaleDateString(es ? 'es' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  // what the place has: the full list when we hold one (info.incl), or else its tags and services
  const mark = { ...FILTER_TAG_ICON, white_sand: 'umbrella', chef: 'chef', restaurant: 'utensils', nanny: 'baby', spa: 'spa' }, of2 = (l) => (l || []).map(([ic, text]) => ({ icon: ic, text }));
  const has = (i.incl ? [{ h: es ? 'Incluido en la estadía' : 'Included in the stay', items: of2(i.incl.stay) }, { h: es ? 'En el lugar' : 'At the property', items: of2(i.incl.site) }]
    : [{ items: [...(o.tags || []).filter((t) => TAG[t]).map((t) => ({ icon: mark[t] || 'check', text: tx(TAG[t]) })), ...on.filter((x) => x[1] !== 'no').map((x) => ({ icon: mark[x[0]] || 'check', text: onName(x) }))] }]).filter((g) => g.items.length);
  return { name: o.name, where: where(o), kind: [o.kind && tx(KIND[o.kind] || ''), stayOf(o) === 'rental' && 'Airbnb'].filter(Boolean).join('  ·  '), line: o.line, about: i.about || '', prices, priceNotes,
    has, hasnt: i.incl ? [] : on.filter((x) => x[1] === 'no').map(onName), lists,
    rooms: hasUnits(o) ? hh().map((h) => ({ k: full(h), v: o.units?.[h.id] || '' })).filter((r) => r.v) : [], way, wayNote,
    answers: [['love', tx('Favorite')], ['yes', es ? 'Sí' : 'Yes'], ['no', 'No'], [null, tx('Not answered')]].map(([v, k]) => ({ k, v: hh().filter((h) => vote(h.id, o.id) === v).map(full).join(', ') })).filter((r) => r.v),
    facts: [i.airport && !w?.routes && { icon: 'plane', k: tx('Getting there'), v: i.airport }, i.season && { icon: 'sun', k: tx('Weather'), v: i.season }, i.phone && { icon: 'phone', k: tx('Phone'), v: i.phone, url: `tel:${i.phone.replace(/[^+\d]/g, '')}` }, i.email && { icon: 'mail', k: tx('Email'), v: i.email, url: `mailto:${i.email}` }, i.address && { icon: 'pin', k: tx('Address'), v: i.address, url: mapsUrl(o) }].filter(Boolean),
    links, photos: pics(o), credit: by ? `${tx('Photo credits')}: ${by}` : '', foot: `YOLO27  ·  ${o.name}  ·  ${day}`,
    t: { price: tx('Price and availability'), has: tx('What it has'), hasnt: es ? 'No tiene' : 'Doesn’t have', pros: tx('Pros and cons'), rooms: tx('Suggested rooms'), way: es ? 'Cómo se llega' : 'How to get there', answers: es ? 'Qué respondió cada familia' : 'What each household said', facts: tx('Good to know'), links: tx('Useful links'), source: tx('Source'), basis: es ? 'De dónde salen los precios' : 'Where the prices come from' } };
}
// It takes a few seconds, and a phone only lets a tap open the share menu, so the sheet waits with the button once it is ready
function pdfSheet(id) {
  const o = byId(id), d = document.getElementById('invite'), es = isEs(); if (!o) return;
  const stop = new AbortController(); let url = '';
  const paint = (body) => { d.innerHTML = `<div class="grab" aria-hidden="true"></div><h2 id="invite-h">${esc(o.name)}</h2>${body}`; };
  const make = async () => {
    paint(`<p>${es ? `Todo lo de esta página${isHost() ? ', precios incluidos,' : ''} y al final todas las fotos.` : `Everything on this page${isHost() ? ', prices included' : ''}, then all the photos.`}</p><div class="pdfbar" role="progressbar" aria-label="${es ? 'Preparando el PDF' : 'Making the PDF'}" aria-valuemin="0" aria-valuemax="100"><i></i></div><button class="btn wide" data-close>${es ? 'Cancelar' : 'Cancel'}</button>`);
    try {
      const bar = d.querySelector('.pdfbar'), { placePdf } = await import('./pdf.js?v=3');
      const { blob, missing } = await placePdf(pdfData(o), { signal: stop.signal, onProgress: (x) => { bar.firstChild.style.transform = `scaleX(${x})`; bar.setAttribute('aria-valuenow', Math.round(x * 100)); } });
      if (stop.signal.aborted) return;
      const file = new File([blob], `${o.name.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-')}.pdf`, { type: 'application/pdf' });
      url = URL.createObjectURL(file); const share = !DESK.matches && navigator.canShare?.({ files: [file] });
      const lost = missing ? ` ${es ? (missing === 1 ? 'Una foto no cargó.' : `${missing} fotos no cargaron.`) : (missing === 1 ? 'One photo didn’t load.' : `${missing} photos didn’t load.`)}` : '';
      paint(`<p>${es ? 'El PDF está listo.' : 'The PDF is ready.'}${!isHost() ? '' : es ? ' Incluye los precios, así que mándalo solo a quien pueda verlos.' : ' It includes prices, so only send it to someone who should see them.'}${lost}</p><div class="pdfgo">${share ? `<button class="btn go wide" data-pdfshare>${icon('share', 18)} ${es ? 'Compartir' : 'Share'}</button>` : ''}<a class="btn wide${share ? '' : ' go'}" href="${url}" download="${esc(file.name)}">${icon('pdf', 18)} ${es ? 'Descargar' : 'Download'}</a></div>`);
      d.querySelector('[data-pdfshare]')?.addEventListener('click', async () => { try { await navigator.share({ files: [file] }); d.close(); } catch { /* cancelled */ } });
    } catch (e) {
      if (stop.signal.aborted) return; console.error(e);
      paint(`<p>${es ? 'No se pudo hacer el PDF. Revisa la conexión y prueba otra vez.' : 'The PDF couldn’t be made. Check your connection and try again.'}</p><div class="pdfgo"><button class="btn go wide" data-pdfagain>${es ? 'Probar otra vez' : 'Try again'}</button></div>`);
      d.querySelector('[data-pdfagain]').addEventListener('click', make);
    }
  };
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); };
  d.addEventListener('close', () => { stop.abort(); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); }, { once: true });
  d.showModal(); d.focus({ preventScroll: true }); make();
}

// ── boot ─────────────────────────────────────────────
// A key from the link is only kept once the person confirms the household is theirs,
// so opening someone else's link by mistake doesn't quietly answer for them.
function readKey() {
  // the key comes in the link as #k=… (shared links) or ?k=… (the home-screen app)
  const m = location.hash.match(/[#&]k=([0-9a-f-]{36})/i) || location.search.match(/[?&]k=([0-9a-f-]{36})/i);
  const stored = localStorage.getItem(KEY_STORE);
  const link = m?.[1].toLowerCase() || null;
  // an app someone saved to their own home screen is theirs: no need to ask again
  return { key: link || stored, stored, unconfirmed: !!link && link !== stored && !standalone() };
}
// "Is this you?" before a new link is kept on this device
function confirmWho(stored) {
  const h = S.raw.households.find((x) => x.id === S.raw.me.id) || S.raw.me;
  const es = isEs(), kids = (h.kids || []).filter(Boolean);
  // ask the way they'd say it at home: "¿Eres…?" in Spain, "¿Sos…?" for everyone else
  const vos = !/barcelona|madrid|valencia|sevilla|spain|españa/i.test(h.home || '');
  const who = `${esc(h.a)} ${es ? 'o' : 'or'} ${esc(h.b)}`;
  const kidsTxt = kids.length ? (es ? ` y ${kids.length === 1 ? 'su hijo' : 'sus hijos'} ` : ' and ') + kids.map(esc).join(es ? ' y ' : ' and ') : '';
  return new Promise((done) => {
    const ask = () => {
      app.innerHTML = `<div class="who-check"><span class="av xl">${ini(h)}</span>
        <h1>${es ? `¿${vos ? 'Sos' : 'Eres'} ${who}?` : `Are you ${who}?`}</h1>
        <p>${es ? `Este enlace es de ${pair(h)}${kidsTxt}${h.home ? `, de ${esc(h.home)}` : ''}. Lo que respondas contará como suyo.` : `This link belongs to ${pair(h)}${kidsTxt}${h.home ? `, from ${esc(h.home)}` : ''}. What you answer will count as theirs.`}</p>
        <div class="two"><button class="btn" data-who-no>${es ? 'No, ninguno de los dos' : 'No, neither'}</button><button class="btn go" data-who-yes>${es ? 'Sí, soy yo' : 'Yes, that’s me'}</button></div></div>`;
    };
    const wrong = () => {
      const other = stored && stored !== S.key;
      app.innerHTML = `<div class="who-check"><span class="av xl q">?</span>
        <h1>${es ? 'Entonces este enlace no es el tuyo' : 'Then this isn’t your link'}</h1>
        <p>${es ? `Cada familia tiene su propio enlace. ${vos ? 'Pedile a Johnnie el tuyo y abrilo' : 'Pídele a Johnnie el tuyo y ábrelo'} en este teléfono.` : `Each household has its own link. Ask Johnnie for yours and open it on this phone.`}</p>
        <div class="two"><button class="btn${other ? '' : ' go'}" data-who-again>${es ? 'Me equivoqué, soy yo' : 'My mistake, it’s me'}</button>${other ? `<button class="btn go" data-who-back>${es ? 'Seguir con mi enlace' : 'Go back to my link'}</button>` : ''}</div></div>`;
    };
    app.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.whoYes !== undefined || b.dataset.whoAgain !== undefined) { app.onclick = null; done(true); }
      else if (b.dataset.whoNo !== undefined) wrong();
      else if (b.dataset.whoBack !== undefined) { app.onclick = null; done(false); }
    };
    ask();
  });
}

function screen(title, body) { app.innerHTML = `<div class="note"><h1>${title}</h1><p>${body}</p></div>`; }

// ── updates ──────────────────────────────────────────
// A home-screen app stays open for days. Whenever it comes back to the front, check whether a
// newer version is live (index.html names it in app.js?v=N) and reload into it at a calm moment.
const APP_V = new URL(import.meta.url).searchParams.get('v');
let lastCheck = 0;
function watchForUpdates() {
  const check = async () => {
    if (!APP_V || document.visibilityState !== 'visible' || Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    try {
      const html = await (await fetch(location.pathname, { cache: 'no-store' })).text();
      const live = html.match(/app\.js\?v=([\w.-]+)/)?.[1];
      if (live && live !== APP_V && !S.dragging && !S.busy && !document.querySelector('dialog[open]')) location.reload();
    } catch { /* offline: try next time */ }
  };
  document.addEventListener('visibilitychange', check);
  addEventListener('focus', check);
  addEventListener('pageshow', check);
}
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// opening another household's link in an open tab starts over, so the new link is checked too
addEventListener('hashchange', () => { if (/[#&]k=[0-9a-f-]{36}/i.test(location.hash)) location.reload(); });
async function boot() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return screen('Almost ready', 'The trip isn’t connected to its database yet. Johnnie will send you a link once it is.');
  const got = readKey();
  S.key = got.key;
  const es0 = () => (LANG ? isEs() : /^es\b/i.test(navigator.language || ''));
  if (!S.key) return es0() ? screen('YOLO27', 'Abre el enlace que te mandó Johnnie. Cada familia tiene el suyo.') : screen('YOLO27', 'Open the link Johnnie sent you. Each household has its own.');
  // a board saved on this device opens right away; the fresh one follows a moment later
  const saved = !got.unconfirmed && savedBoard(S.key);
  if (saved) {
    S.raw = saved;
    if (!LANG) LANG = S.raw.me?.host ? 'en' : 'es';
    await start();
    return refresh();
  }
  try {
    S.raw = await loadBoard();
  } catch (e) {
    if (e.code === '28000' || e.status === 400 || e.status === 403) {
      if (!got.unconfirmed) localStorage.removeItem(KEY_STORE);
      return es0() ? screen('Ese enlace no funcionó', 'Pídele a Johnnie el enlace de tu familia y ábrelo de nuevo en este teléfono.') : screen('That link didn’t work', 'Ask Johnnie for your household’s link and open it again on this phone.');
    }
    return es0() ? screen('No se pudieron cargar los lugares', 'Revisa tu conexión y vuelve a cargar la página.') : screen('Couldn’t load the places', 'Check your connection and reload the page.');
  }
  if (!LANG) LANG = S.raw.me?.host ? 'en' : 'es';
  document.documentElement.lang = LANG;
  if (got.unconfirmed) {
    if (await confirmWho(got.stored)) localStorage.setItem(KEY_STORE, S.key);
    else { S.key = got.stored; LANG = localStorage.getItem(LANG_STORE) || ''; return boot2(); }
  } else if (S.key !== got.stored) localStorage.setItem(KEY_STORE, S.key);
  await start();
}
// back to the household already on this device
async function boot2() {
  try { S.raw = await loadBoard(); } catch { return screen('YOLO27', isEs() ? 'Revisa tu conexión y vuelve a cargar la página.' : 'Check your connection and reload the page.'); }
  if (!LANG) LANG = S.raw.me?.host ? 'en' : 'es';
  await start();
}
async function start() {
  // the household link stays in the address bar, and the manifest carries it too, so "Add to Home Screen"
  // saves an app that opens as this household (iOS gives saved apps their own, empty storage)
  const linked = placeInUrl();
  const preview = /[?&]takeoff\b/.test(location.search); // add &takeoff to a link to watch the all-done moment
  if (!location.search.includes(S.key)) history.replaceState(null, '', `${location.pathname}?k=${S.key}`);
  applyIcon();
  watchForUpdates();
  document.documentElement.lang = LANG; document.title = 'YOLO27'; $('#detail').setAttribute('aria-label', tx('Place'));
  S.board = shown(S.raw);
  if (!MODES.includes(S.mode)) S.mode = 'map';
  S.sel = visible()[0]?.id || opts()[0]?.id;
  resetDeck();
  render(); arrive();
  if (linked && byId(linked)) openPlace(linked);
  setInterval(refresh, 30000);
  addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && refresh());
  DESK.addEventListener('change', () => render());
  if (preview) setTimeout(takeoff, 900);
  if (preview || (leftAll() && leftAll() <= 3)) tkBuild(); // nearly there: have the clip ready
}

async function refresh() {
  if (!S.board || S.dragging || S.busy || document.visibilityState !== 'visible') return;
  try {
    const b = await loadBoard();
    if (S.dragging || S.busy) return;
    const changed = JSON.stringify(b) !== JSON.stringify(S.raw);
    S.raw = b; S.board = shown(b);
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
  const left = leftAll() + (v && !prev ? 1 : 0); // how many were unanswered before this one
  try {
    await sendVote(oid, v);
    if (v && left > 0) { const now = leftAll(); if (now <= 3) tkBuild(); if (!now) setTimeout(() => { if (!leftAll()) takeoff(); }, TK_BEAT); }
  }
  catch {
    if (prev) S.board.votes[me().id][oid] = prev; else delete S.board.votes[me().id][oid];
    toast(tx('That didn’t save. Check your connection.'));
    render({ keepScroll: true });
  } finally { S.busy = false; }
  return v;
}

// ── the takeoff: plays once a household has answered its last place ──
// A short rendered clip (a jet rolls and lifts off at dusk) that hands over to the all-done card.
// The clip is fetched a few answers ahead; if it cannot play, the card simply appears.
// It is set off, not just started: a beat to see the last answer land, then a wave spreads from where that answer
// was given and uncovers the runway, where the jet is already gathering speed, a little under full speed
// (30 frames a second at 0.8 is the 24 of a film).
const TK_BEAT = 650, TK_HOLD = 2300, TK_RATE = 0.8;
const TK_CARD = 2.75; // seconds into the clip: the card comes in as the jet leaves the frame
const leftAll = () => opts().filter((o) => !myVote(o.id)).length;
let tkTimers = [];
// the sky behind the all-done card: three layers of stars that twinkle out of step, thicker toward the top
function tkStars() {
  let r = 27; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const layer = (n, a) => Array.from({ length: n }, () => `${(rnd() * 100).toFixed(1)}vw ${(rnd() ** 1.6 * 72).toFixed(1)}vh 0 0 oklch(0.97 0.02 ${rnd() < 0.3 ? 80 : 240} / ${(a * (0.55 + rnd() * 0.45)).toFixed(2)})`).join(',');
  return `<i class="st s1" style="box-shadow:${layer(46, 0.7)}"></i><i class="st s2" style="box-shadow:${layer(26, 0.9)}"></i><i class="st s3" style="box-shadow:${layer(9, 1)}"></i>`;
}
// The wave (vendor/distortion-waves.js, by Jakub Antalik, MIT) takes a picture of the page as it stands, draws it in toward
// the last tap, then sends a soft swell out from there that bends the page and leaves the runway behind it. The last of
// its colour is still clearing from the edges as the jet leaves the ground.
let tapped = null; // the last touch, so the wave can start there
addEventListener('pointerup', (e) => { tapped = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
const DUSK = { colors: [[255, 176, 110], [240, 128, 130], [186, 120, 190], [112, 132, 214], [88, 158, 220], [232, 150, 150], [255, 198, 140]], ahead: [236, 150, 170], behind: [96, 140, 214] };
const DAWN = { colors: [[255, 206, 150], [255, 178, 160], [214, 190, 236], [150, 196, 246], [170, 214, 250], [255, 196, 176], [255, 226, 180]], ahead: [255, 190, 170], behind: [150, 200, 250] };
const TK_ROLL = 0.85; // seconds into the wave: the jet is in view through it, so it goes
const WAVE = { anticipation: .42, travel: 3.2, easeX1: .3, easeY1: .42, easeX2: .35, easeY2: 1, pull: 14, inhale: 40, gatherGlow: .15, amplitude: 28, lensWidth: 190, aberration: .1, swell: 20, blur: 14, blurAhead: 90, blurBehind: 220, lead: 150, tail: 300, strength: .5, rimStrength: .45, rimFade: 2.4, hairlineOpacity: 0, particleCount: 0 };
// It eases in: once let go it starts at a quarter of its pace and keeps gathering speed until it has left the screen.
// The clock is what's eased, so the colour, the lens and the blur all stay with the front.
const waveClock = (t, h = t - WAVE.anticipation, D = 1.9) => h <= 0 ? t : WAVE.anticipation + (h < D ? .25 * h + .75 * h * h / D : D + 1.75 * (h - D));
const waves = () => (waves.p ||= import('./vendor/distortion-waves.js?v=0.1.0').catch(() => { waves.p = null; return null; }));
async function pageShot(lib, scale) {
  const bg = getComputedStyle(document.body).backgroundColor, box = app.getBoundingClientRect();
  const off = (el) => { const r = el.getBoundingClientRect(); return r.bottom < -40 || r.top > innerHeight + 40 || r.right < -40 || r.left > innerWidth + 40; };
  // a WebGL map only holds its picture while it draws, so take it then
  const mc = app.querySelector('.maplibregl-canvas');
  if (mc && glMap && mc.getBoundingClientRect().width) await new Promise((ok) => {
    setTimeout(ok, 250);
    glMap.once('render', () => { const c = document.createElement('canvas'); c.width = mc.width; c.height = mc.height; c.getContext('2d').drawImage(mc, 0, 0); mc.toDataURL = () => c.toDataURL('image/jpeg', .9); ok(); });
    glMap.triggerRepaint();
  });
  try {
    return (await lib.snapshot(app, { width: innerWidth, height: innerHeight, scale, background: bg,
      skip: (el) => !!el.parentElement?.matches('.xc, .card') && off(el.parentElement), // far down a list only the empty boxes are needed
      force: (el) => (el === app ? { position: 'absolute', left: `${box.left}px`, top: `${box.top}px`, margin: '0', width: `${box.width}px`, height: `${box.height}px`, 'box-sizing': 'border-box' } : carried(el)) })).canvas;
  } finally { if (mc) delete mc.toDataURL; }
}
// the picture has no scroll, so a bar that sticks is set down where it stands; and a label on one line stays on one line
function carried(el) {
  const cs = getComputedStyle(el);
  if (!el.childElementCount && el.clientHeight && el.scrollWidth <= el.clientWidth && el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) < parseFloat(cs.fontSize) * 1.9) return { 'white-space': 'nowrap', 'white-space-collapse': 'collapse', 'text-wrap-mode': 'nowrap', overflow: 'visible' };
  if (cs.position !== 'sticky') return;
  const now = el.getBoundingClientRect().top, was = [el.style.position, el.style.top]; el.style.position = 'relative'; el.style.top = '0px';
  const own = el.getBoundingClientRect().top; [el.style.position, el.style.top] = was;
  return { position: 'relative', top: `${Math.round(now - own)}px`, bottom: 'auto' };
}
// a frame of the clip as the film shows it, cropped and with its soft edges
function filmShot(src, scale, day, c = document.createElement('canvas')) {
  const W = innerWidth, H = innerHeight, g = c.getContext('2d'), sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, w0 = Math.round(W * scale), h0 = Math.round(H * scale);
  if (c.width !== w0 || c.height !== h0) { c.width = w0; c.height = h0; }
  g.setTransform(w0 / W, 0, 0, h0 / H, 0, 0);
  const z = Math.max(W / sw, H / sh), w = sw * z, h = sh * z; g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
  if (day) return c;
  let f = g.createLinearGradient(0, 0, 0, H * .16); f.addColorStop(0, 'rgba(2,5,10,.35)'); f.addColorStop(1, 'rgba(2,5,10,0)'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H * .46); g.scale(W * 1.2, H * .8); f = g.createRadialGradient(0, 0, .52, 0, 0, 1); f.addColorStop(0, 'rgba(2,5,10,0)'); f.addColorStop(1, 'rgba(2,5,10,.55)'); g.fillStyle = f; g.fillRect(-2, -2, 4, 4);
  return c;
}
// resolves true when the runway fills the screen, false if there can be no wave here
async function tkWave(d, pic, v, roll) {
  const day = d.classList.contains('day');
  const lib = await waves(), old = $('.tk-wave', d), cv = old?.cloneNode(); old?.replaceWith(cv); // a fresh one each time: the last run gave its memory back
  if (!lib || !cv || !pic?.naturalWidth) return false;
  const W = innerWidth, H = innerHeight, px = Math.min(devicePixelRatio || 1, 2), k = Math.max(.6, Math.min(2.2, Math.sqrt(W * H / (393 * 852)))), vw = W / k, vh = H / k;
  const page = await Promise.race([pageShot(lib, px).catch(() => null), new Promise((r) => setTimeout(r, 1800, null))]);
  if (!page || !d.open || d._cut) return false;
  cv.width = Math.round(W * px); cv.height = Math.round(H * px);
  const gl = new lib.WaveRenderer(cv, { alpha: true }); if (!gl.ok) return false;
  const st = { ...lib.defaultStyle('center'), ...WAVE, palette: day ? DAWN : DUSK, cornerRadius: DESK.matches ? 12 : 48 / k }, total = lib.duration(st), front = lib.newFront();
  gl.setScreen(page, vw, vh, st.blur, 'content'); const film = filmShot(pic, Math.min(px, 1.25), day); gl.setScreen(film, vw, vh, st.blur, 'revealed');
  const near = tapped && performance.now() - tapped.t < 6000 ? tapped : { x: W / 2, y: H / 2 }, src = { x: near.x / k - 28, y: near.y / k - 28, w: 56, h: 56 };
  return new Promise((done) => {
    let t = 0, last = 0, clear = 0, shown = 0;
    const end = () => { gl.clear(); gl.dispose(); cv.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); };
    const draw = (now) => {
      if (!d.open || d._cut || gl.lost) { end(); return done(true); }
      t += last ? Math.min(140, now - last) / 1000 : 0; last = now; // it keeps time with the clip, short of a real stall
      const w = waveClock(t); if (w >= total) return end();
      if (t >= TK_ROLL) roll();
      if (!clear && v.readyState > 1 && v.currentTime > shown) { shown = v.currentTime; filmShot(v, Math.min(px, 1.25), day, film); gl.setScreen(film, vw, vh, st.blur, 'revealed'); } // the jet moves inside the wave too
      const f = lib.waveFront(w / total, src, vw, vh, st, null, front);
      if (f.hasCleared && !clear) { clear = t; done(true); } // the film takes over underneath while the last of the colour goes
      gl.render(f, st, lib.rimLumps(w, vw, vh, st.cornerRadius, st.rimPulse), null, { floor: clear ? Math.max(0, 1 - (t - clear) / .12) : 0, gain: 1, same: false });
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  });
}
let tkPic = null;
function tkBuild() {
  // one clip per screen shape, and only that one is ever fetched: portrait for phones, landscape for wide screens
  const d = $('#takeoff'), wide = innerWidth >= innerHeight, day = !DARK.matches, f = (wide ? 'wide' : 'takeoff') + (day ? '-day' : ''); // morning in light mode, night in dark
  if (d.open || d.dataset.clip === f) return d;
  d.dataset.clip = f; tkPic = new Image(); tkPic.src = `takeoff/${f}.jpg?v=2`; // the clip's first frame, for the wave
  waves().then((lib) => lib && !REDUCED.matches && pageShot(lib, 1)).catch(() => {}); // a rehearsal, so the photos and type are at hand
  d.innerHTML = `<div class="tk-film"><video muted playsinline preload="auto" poster="takeoff/${f}.jpg?v=2" disablepictureinpicture aria-hidden="true"><source src="takeoff/${f}.mp4?v=2" type="video/mp4"><source src="takeoff/${f}.webm?v=2" type="video/webm"></video></div><canvas class="tk-wave" aria-hidden="true"></canvas><div class="tk-scrim"></div><div class="tk-sky" aria-hidden="true">${tkStars()}<i class="shoot"></i></div><div class="tk-card"></div>`;
  return d;
}
$('#takeoff').addEventListener('close', (e) => { tkTimers.forEach(clearTimeout); tkTimers = []; e.target.querySelector('video')?.pause(); e.target.className = ''; });
// a tap outside the card closes it, once the card is there; before that, a tap brings the card in early
$('#takeoff').addEventListener('click', (e) => { const d = e.currentTarget; if (d.classList.contains('card')) { if (!e.target.closest('.tk-card')) d.close(); } else d._skip?.(); });
function takeoff() {
  const d = tkBuild(); if (d.open) return;
  const n = opts().length, yes = opts().filter((o) => likes(myVote(o.id))).length, card = $('.tk-card', d), film = $('.tk-film', d), v = $('video', d);
  card.innerHTML = `<span class="ring">${icon('check', 34, 2.4)}</span><h2 id="takeoff-h">${isEs() ? `Ya viste los ${n}` : `That’s all ${n}`}</h2><p>${isEs() ? `${yes ? `Te gustaron ${yes}. ` : ''}Ya todos pueden ver tus respuestas.` : `${yes ? `You said yes to ${yes}. ` : ''}Everyone can see your answers now.`}</p>${yes > 1 && DUEL_ON() ? `<button class="btn go" data-duel>${isEs() ? 'Elegir un ganador' : 'Pick your winner'}</button><button class="link" data-mode="answers">${isEs() ? 'Ver las respuestas' : 'See the answers'}</button>` : `<button class="btn go" data-mode="answers">${isEs() ? 'Ver las respuestas' : 'See the answers'}</button>`}`;
  d.className = d.dataset.clip.endsWith('-day') ? 'day' : ''; d._skip = null;
  d.showModal();
  let shown = false, ended = false, rolling = false;
  const later = (fn, ms) => tkTimers.push(setTimeout(fn, ms));
  const show = () => { if (shown) return; shown = true; d._cut = true; d.classList.add('film', 'card'); // a wave still going on a slow device gives way
    $('.btn', card).focus({ preventScroll: true }); };
  const finish = () => { if (ended) return; ended = true; show(); }; // the clip rests on its last frame, the sky, behind the card
  if (REDUCED.matches) { d.classList.add('still'); return show(); }
  void film.offsetWidth; // it was hidden until now: without this its fade is skipped and the runway snaps on
  const roll = () => {
    if (rolling) return; rolling = true; v.playbackRate = TK_RATE;
    const p = v.play(); if (p) p.then(() => requestAnimationFrame(watch)).catch(finish);
    // never leave anyone without the card if the clip stalls
    later(show, (TK_CARD / TK_RATE + 0.9) * 1000); later(finish, 7600);
  };
  // the wave ends on the clip's first frame, so the film takes over underneath and the wave clears
  d._cut = false;
  Promise.race([tkPic.decode().catch(() => {}), new Promise((r) => later(r, 900))]).then(() => d.open && tkWave(d, tkPic, v, roll)).then((ok) => { if (!d.open) return; if (ok) { d.classList.add('film', 'waved'); if (!shown) roll(); } else { d.classList.add('film'); later(roll, TK_HOLD); } });
  const watch = () => { if (!d.open || ended) return; if (v.currentTime >= TK_CARD) show(); if (!v.ended) requestAnimationFrame(watch); };
  v.onended = finish; v.onerror = finish;
  try { v.currentTime = 0; } catch { /* not loaded yet */ }
  later(() => { d._skip = () => { d._cut = true; show(); }; }, 900); // not at once, so a tap meant for the page underneath doesn't skip it
}

// ── chrome ───────────────────────────────────────────
const answeredN = (n) => (isEs() ? `${n} ${n === 1 ? 'respondido' : 'respondidos'}` : `${n} answered`);
const TABS = [['map', 'map', 'Map'], ['explore', 'grid', 'Explore'], ['swipe', 'deck', 'One by one'], ['answers', 'answers', 'Answers'], ['settings', 'settings', 'Settings']];
function topbar() {
  const left = visible().filter((o) => !myVote(o.id)).length;
  const answered = opts().filter((o) => myVote(o.id)).length;
  return `<header class="topbar">
    <button class="logo" data-mode="map" aria-label="YOLO27, ${tx('Map')}"><b>YOLO</b><i>27</i></button>
    <nav class="nav" aria-label="${tx('Views')}"><div class="tabs">${TABS.map(([m, ic, l]) => `<button class="tab" data-mode="${m}" aria-current="${S.mode === m ? 'page' : 'false'}">${S.mode === m ? '<i class="tabpill" aria-hidden="true"></i>' : ''}${icon(ic, 22)}<span>${tx(l)}</span>${m === 'swipe' && left ? `<i class="badge" aria-label="${isEs() ? `Quedan ${left}` : `${left} left`}">${left > 99 ? '99+' : left}</i>` : ''}</button>`).join('')}</div></nav>
    <div class="who"><span class="me"><span class="av sm">${ini(me())}</span><b>${pair(me())}</b><span class="role">${isHost() ? tx('Host') : answeredN(answered)}</span></span>
      ${isHost() ? `<button class="btn sm" data-invite>${icon('link', 17)} ${tx('Links')}</button>` : ''}</div>
  </header>`;
}
function fbar() {
  const n = activeCount(), vis = visible().length;
  const chip = (on, attr, label) => `<button class="chip" ${attr} aria-pressed="${on}">${label}</button>`;
  return `<div class="fbar"><div class="fscroll">
      ${isHost() && opts().some((o) => o.price?.seasons) ? `<span class="seg" role="group" aria-label="${tx('Dates')}">${SEASONS.map(([k]) => `<button data-season="${k}" aria-pressed="${season() === k}">${icon('lock', 12, 2)} ${seasonName(k)}</button>`).join('')}</span>` : ''}
      <button class="chip fbtn" data-filters aria-label="${isEs() ? `Todos los filtros${n ? `, ${n} activos` : ''}` : `All filters${n ? `, ${n} on` : ''}`}">${icon('filters', 17)}<span>${tx('Filters')}</span>${n ? `<i>${n}</i>` : ''}</button>
      ${STAYS.map(([k, l]) => chip(S.f.stay === k, `data-stay="${k}"`, `${icon(STAY_ICON[k], 16, 2)} ${tx(l)}`)).join('')}
      <span class="sep" aria-hidden="true"></span>
      ${KINDS.map(([k, l]) => chip(S.f.kind.includes(k), `data-kind="${k}"`, tx(l))).join('')}
      <span class="sep" aria-hidden="true"></span>
      ${QUICK.map((t) => chip(S.f.tags.includes(t), `data-tag="${t}"`, tx(TAG[t]))).join('')}
    </div>
    <div class="fend"><span class="count">${vis === opts().length ? places(vis) : `${vis} ${isEs() ? 'de' : 'of'} ${opts().length}`}</span>${n ? `<button class="link" data-clear>${tx('Clear filters')}</button>` : ''}
      ${isHost() ? `<button class="iconbtn ph-only" data-invite aria-label="${tx('Links for everyone')}">${icon('link', 20)}</button>` : `<span class="av ph-only" title="${pair(me())}">${ini(me())}</span>`}</div>
  </div>`;
}

function empty() {
  // "Not answered" is on and nothing is left: that is being done, not a search that failed
  if (S.f.show === 'todo' && !leftAll()) return `<div class="empty"><span class="big ok">${icon('check', 28, 2.2)}</span><h2>${isEs() ? 'Ya respondiste todo' : 'All answered'}</h2><p>${isEs() ? 'No te queda ninguno pendiente.' : 'You have none left to answer.'}</p><button class="btn go" data-mode="answers">${isEs() ? 'Ver las respuestas' : 'See the answers'}</button><button class="link" data-clear>${isEs() ? 'Ver todos los lugares' : 'Show all places'}</button></div>`;
  return `<div class="empty"><span class="big">${icon('search', 26)}</span><h2>${tx('Nothing matches')}</h2><p>${tx('Try fewer filters.')}</p><button class="btn" data-clear>${tx('Clear filters')}</button></div>`;
}

function render({ keepScroll } = {}) {
  if (!S.board) return;
  const y = scrollY, sc = $('.rail-row')?.scrollLeft, my = $('.main')?.scrollTop, ly = $('#lp')?.scrollTop;
  // each photo slider keeps the photo it was on (an answer re-renders the page)
  const gals = new Map([...app.querySelectorAll('.galw[data-gid]')].map((w) => { const g = w.firstElementChild; return [`${w.dataset.gid}|${w.className}`, g.clientWidth ? Math.round(g.scrollLeft / g.clientWidth) : 0]; }).filter(([, i]) => i));
  // Answers are all there is to see once nothing is left, so a leftover "Not answered" filter lets go here instead of zeroing the page
  if (S.mode === 'answers' && S.f.show === 'todo' && !leftAll()) { S.f.show = 'all'; saveFilters(); S.refit = true; resetDeck(); }
  const vis = visible();
  let main = '', side = '';
  if (S.mode === 'settings') main = settingsView();
  else if (!vis.length) main = empty();
  else if (S.mode === 'map') {
    main = mapView(vis);
  } else if (S.mode === 'explore') main = explore(vis);
  else if (S.mode === 'swipe') { main = deckView(); side = DESK.matches ? answersView(true) : ''; }
  else main = answersView(false);
  app.innerHTML = `<div class="shell mode-${S.mode}${side ? ' has-side' : ''}">${topbar()}${fbar()}<main class="main">${main}</main>${side ? `<aside class="side">${side}</aside>` : ''}</div>`;
  if (S.mode === 'map' && vis.length) { mountMap(); bindPeek(); }
  if (S.mode === 'swipe') bindDeck();
  if (keepScroll) {
    scrollTo(0, y);
    const r = $('.rail-row'); if (r && sc != null) r.scrollLeft = sc;
    const m = $('.main'); if (m && my != null) m.scrollTop = my;
    const l = $('#lp'); if (l && ly != null) l.scrollTop = ly;
  }
  if (gals.size) app.querySelectorAll('.galw[data-gid]').forEach((w) => {
    const i = gals.get(`${w.dataset.gid}|${w.className}`); if (!i) return;
    const g = w.firstElementChild; fillGal(w); g.scrollLeft = g.clientWidth * i; g.dispatchEvent(new Event('scroll'));
  });
  if ($('#detail').open && S.open) openDetail(S.open, true);
  fitAct();
  if (S.mode === 'answers') stickSides();
}

// ── gallery ──────────────────────────────────────────
function gallery(o, cls = '', { sizes = '100vw', eager = true } = {}) {
  const ps = pics(o);
  // only the first two photos are in the page; the rest are filled in when someone touches the gallery
  const fig = (p, i) => `<img src="${esc(p.m || p.src)}"${p.set ? ` srcset="${esc(p.set)}" sizes="${sizes}"` : ''} alt="${i ? '' : esc(o.caption || o.name)}" loading="${cls === 'lb' && DESK.matches ? 'eager' : i || !eager ? 'lazy' : 'eager'}" decoding="async">`;
  return `<div class="galw ${cls}" data-at="start" data-gid="${esc(o.id)}"><div class="gal">${ps.map((p, i) => i < 2 ? `<figure>${fig(p, i)}</figure>` : `<figure data-later="${esc(fig(p, i))}"></figure>`).join('')}</div>
    ${ps.length > 1 ? `<span class="gn" aria-hidden="true">1 / ${ps.length}</span><button class="ga prev" data-gal="-1" aria-label="${tx('Previous photo')}">${icon('back', 20, 2)}</button><button class="ga next" data-gal="1" aria-label="${tx('Next photo')}">${icon('chevron', 20, 2)}</button>` : ''}</div>`;
}
// where photo i sits when centred, and which photo is centred now (sliders are full width; the viewer shows neighbours)
const galLeft = (g, i) => { const c = g.children[i]; return c ? c.offsetLeft - (g.clientWidth - c.offsetWidth) / 2 : 0; };
function galAt(g) {
  const mid = g.scrollLeft + g.clientWidth / 2; let best = 0, bd = Infinity;
  for (let i = 0; i < g.children.length; i++) { const c = g.children[i], d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } }
  return best;
}
// quick presses add up: each one steps from the photo the slider is heading to, not from where the glide is now
function galGo(g, d) {
  const n = g.children.length, w = g.clientWidth; if (!w) return;
  const from = g._to != null ? g._to : galAt(g), to = ((from + d) % n + n) % n, wrap = Math.abs(to - from) !== Math.abs(d);
  g._to = to; clearTimeout(g._tt); g._tt = setTimeout(() => { g._to = null; }, 700);
  if (!wrap || REDUCED.matches) return g.scrollTo({ left: galLeft(g, to), behavior: REDUCED.matches ? 'auto' : 'smooth' });
  // Past either end it loops. Sliding back through every photo would be silly, so the last photo
  // slips out the way you were going and the first one slips in from the other side.
  const ease = 'cubic-bezier(0.23, 1, 0.32, 1)', out = g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 36}px)` }], { duration: 120, easing: 'ease-in', fill: 'forwards' });
  out.finished.then(() => { g.scrollTo({ left: galLeft(g, to), behavior: 'auto' }); out.cancel(); g.animate([{ opacity: 0, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: ease }); }).catch(() => g.scrollTo({ left: galLeft(g, to), behavior: 'auto' }));
}
const fillGal = (g) => g?.querySelectorAll('figure[data-later]').forEach((f) => { f.innerHTML = f.dataset.later; f.removeAttribute('data-later'); });
// (a finger fills it when it starts to slide, below: adding photos during a tap makes an iPhone take the tap for a hover)
document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') fillGal(e.target.closest?.('.galw')); }, true);
document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') fillGal(e.target.closest?.('.galw')); }, true);
document.addEventListener('scroll', (e) => {
  const g = e.target; if (!(g instanceof Element) || !g.classList.contains('gal')) return;
  fillGal(g);
  const i = galAt(g), n = g.children.length, w = g.parentElement;
  if (w.classList.contains('lb')) for (let k = 0; k < n; k++) g.children[k].classList.toggle('cur', k === i);
  const t = w.querySelector('.gn'); if (t) t.textContent = `${i + 1} / ${n}`;
  w.dataset.at = i === 0 ? 'start' : i === n - 1 ? 'end' : '';
}, true);

// ── the divider between the list and the map ─────────
// Drag it (or use the arrow keys on it) to give the list or the map more room; double-click puts it
// back in the middle. The choice is kept on this device. The list's grid fits as many columns as it can.
const SPLIT_STORE = 'trip27.split', SPLIT_MIN = 30, SPLIT_MAX = 72;
const splitAt = () => { const v = parseFloat(localStorage.getItem(SPLIT_STORE)); return v >= SPLIT_MIN && v <= SPLIT_MAX ? v : 50; };
function setSplit(v, keep = true) {
  v = Math.max(SPLIT_MIN, Math.min(SPLIT_MAX, v));
  document.documentElement.style.setProperty('--split', `${v}%`);
  document.querySelector('.splitbar')?.setAttribute('aria-valuenow', String(Math.round(v)));
  if (keep) localStorage.setItem(SPLIT_STORE, String(Math.round(v * 10) / 10));
  glMap?.resize();
}
document.documentElement.style.setProperty('--split', `${splitAt()}%`);
addEventListener('pointerdown', (e) => {
  const bar = e.target.closest?.('.splitbar'); if (!bar || e.button) return;
  const sp = bar.closest('.split'), r = sp.getBoundingClientRect(); e.preventDefault();
  bar.setPointerCapture(e.pointerId); sp.classList.add('sizing');
  let raf = 0, x = e.clientX;
  const move = (ev) => { x = ev.clientX; raf ||= requestAnimationFrame(() => { raf = 0; setSplit((x - r.left) / r.width * 100, false); }); };
  const up = () => { bar.removeEventListener('pointermove', move); sp.classList.remove('sizing'); setSplit((x - r.left) / r.width * 100); };
  bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up, { once: true }); bar.addEventListener('pointercancel', up, { once: true });
});
addEventListener('dblclick', (e) => { if (e.target.closest?.('.splitbar')) setSplit(50); });
addEventListener('keydown', (e) => {
  if (!e.target.classList?.contains('splitbar')) return;
  const d = e.key === 'ArrowLeft' ? -2 : e.key === 'ArrowRight' ? 2 : 0; if (!d) return;
  e.preventDefault(); e.stopPropagation(); setSplit(splitAt() + d);
}, true);

// ── map ──────────────────────────────────────────────
// A real map: MapLibre (vendored in vendor/) on OpenFreeMap's free vector tiles, recoloured to suit
// the app in light and dark. The map element is made once and moved into each render, so its
// position, zoom and loaded tiles survive every re-render. Pins are our own photo circles on top.
const TILES = 'https://tiles.openfreemap.org/styles/positron';
const DARK = matchMedia('(prefers-color-scheme: dark)');
const MAP_COLORS = {
  light: { bg: '#f3f2ee', water: '#c7dfee', park: '#e3ecdc', wood: '#e0eada', ice: '#fbfbfa', res: '#eeede9', bldg: '#e6e5e0', road: '#ffffff', minor: '#f9f9f7', casing: '#e4e2dc', rail: '#dddbd5', border: '#cfcdc6', text: '#5d636b', place: '#858b93', halo: '#f3f2ee', wtext: '#7ea3bf' },
  dark: { bg: '#222933', water: '#131a23', park: '#243029', wood: '#243029', ice: '#2b3340', res: '#262d38', bldg: '#2c3440', road: '#343d4a', minor: '#2b333f', casing: '#222933', rail: '#38414e', border: '#3b4654', text: '#a3adba', place: '#7f8a98', halo: '#222933', wtext: '#4f6a85' },
};
// map lettering in the app's own face: Bricolage glyphs built into fonts/, with Noto Sans filling scripts it lacks
const GLYPHS = new URL('fonts/{fontstack}/{range}.pbf', location.href).href.replace(/%7B/g, '{').replace(/%7D/g, '}');
function styled(style, dark) {
  const c = MAP_COLORS[dark ? 'dark' : 'light'], s = structuredClone(style);
  s.glyphs = GLYPHS;
  for (const l of s.layers) {
    const p = (l.paint ||= {}), id = l.id, line = l.type === 'line', fill = l.type === 'fill';
    if (l.type === 'background') p['background-color'] = c.bg;
    else if (id === 'water') p['fill-color'] = c.water;
    else if (id === 'waterway') p['line-color'] = c.water;
    else if (id === 'park') p['fill-color'] = c.park;
    else if (id === 'landcover_wood') { p['fill-color'] = c.wood; delete p['fill-pattern']; }
    else if (fill && /^landcover_(ice|glacier)/.test(id)) p['fill-color'] = c.ice;
    else if (id === 'landuse_residential') p['fill-color'] = c.res;
    else if (id === 'building') { p['fill-color'] = c.bldg; p['fill-outline-color'] = c.bldg; }
    else if (id.startsWith('boundary')) {
      // borders are a hairline, there to be found, not seen first
      p['line-color'] = c.border; p['line-width'] = id === 'boundary_3' ? 0.6 : ['interpolate', ['linear'], ['zoom'], 2, 0.7, 8, 1.2]; delete p['line-opacity'];
      if (id === 'boundary_3') l.minzoom = 6;
    }
    else if (line && /casing/.test(id)) p['line-color'] = c.casing;
    else if (line && /rail/.test(id)) p['line-color'] = c.rail;
    else if (line && /highway|road|tunnel|bridge|aeroway/.test(id)) p['line-color'] = /minor|path|pier|subtle/.test(id) ? c.minor : c.road;
    else if (fill && /aeroway|road/.test(id)) p['fill-color'] = c.minor;
    if (l.type === 'symbol') {
      // place names in the app's language, else the local name in Latin letters
      if (l.layout?.['text-letter-spacing']) l.layout['text-letter-spacing'] = 0;
      if (l.layout?.['text-field']) l.layout['text-font'] = [/Bold/.test(String(l.layout['text-font'])) ? 'Bricolage Bold' : 'Bricolage Regular'];
      if (l.layout?.['text-field']) l.layout['text-field'] = ['coalesce', ['get', `name:${LANG || 'en'}`], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
      if (/shield|highway-name|airport/.test(id)) (l.layout ||= {}).visibility = 'none'; // road numbers and airports are noise here
      // A quiet map: countries in a soft tone, towns softer still and only once you are close enough
      // to want them, so the photo pins are what you read first.
      const country = /^label_country/.test(id);
      p['text-color'] = /water/.test(id) ? c.wtext : country ? c.text : c.place; p['text-halo-color'] = /water/.test(id) ? c.water : c.halo; p['text-halo-width'] = 1;
      if (l.layout?.['text-field']) l.layout['text-font'] = [country ? 'Bricolage Bold' : 'Bricolage Regular'];
      if (country) l.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 1, 9, 4, 12, 7, 15];
      if (id === 'label_city_capital') { l.minzoom = 4.5; l.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 4, 10.5, 7, 12.5, 11, 17]; }
      if (id === 'label_city') { l.minzoom = 5.5; l.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 5, 10, 7, 12, 11, 16]; }
      if (id === 'label_town') l.minzoom = 8;
      if (id === 'label_state' || id === 'label_other') (l.layout ||= {}).visibility = 'none';
      if (/^label_city/.test(id)) { delete l.layout['icon-image']; l.layout['text-anchor'] = 'center'; l.layout['text-offset'] = [0, 0]; }
    }
  }
  // Under the detailed map sits a rough one made of a few low-detail tiles covering the whole world.
  // It is always there, so a part of the map whose tiles haven't arrived shows sea and land, not blank blocks.
  const rough = s.metadata?.rough, at = s.layers.findIndex((l) => l.id === 'water');
  if (rough && at > 0) {
    s.sources.rough = { type: 'vector', tiles: rough, maxzoom: 4 };
    s.layers.splice(at, 0, { id: 'water-rough', type: 'fill', source: 'rough', 'source-layer': 'water', maxzoom: 6, paint: { 'fill-color': c.water, 'fill-antialias': false } });
  }
  return s;
}
let gl = null, glMap = null, mapBox = null, pinBox = null, baseStyle = null, groups = [];
function loadGL() {
  return (loadGL.p ||= new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/maplibre-gl.css?v=5.24.1'; document.head.append(l);
    const s = document.createElement('script'); s.src = 'vendor/maplibre-gl.js?v=5.24.1'; s.onload = () => res(window.maplibregl); s.onerror = () => { loadGL.p = null; rej(); }; document.head.append(s);
  }));
}
// the map's style, fetched once and shared by the big map and the small one in a place's page
function loadStyle() {
  return (loadStyle.p ||= fetch(TILES).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(async (st) => {
    // the tile address, for the rough world drawn under the detailed one (see styled)
    try { const u = st.sources?.openmaptiles?.url, tj = u && await fetch(u).then((r) => r.json()); if (tj?.tiles) st.metadata = { ...st.metadata, rough: tj.tiles }; } catch { /* the map still works without it */ }
    return (baseStyle = st);
  }).catch((e) => { loadStyle.p = null; throw e; }));
}
// the small map in a place's page. Its canvas is always as tall as the opened block and centred in
// it, so opening and closing only moves the frame: nothing is redrawn, and it stays smooth.
const mini = { map: null, box: null, mark: null, id: null, open: false, busy: false, eye: null };
const MINI_ZOOM = 8.3;
function miniMap(root) {
  const w = root?.querySelector('.pmap'); if (!w) return;
  if (mini.id !== w.dataset.pmap) { mini.id = w.dataset.pmap; mini.open = false; }
  miniOpen(w, mini.open, true);
  if (mini.box) { w.querySelector('.pmslot').append(mini.box); if (mini.map) return miniShow(); }
  mini.eye?.disconnect(); // made only once the block is about to be seen
  mini.eye = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { mini.eye.disconnect(); miniMake(w); } }, { rootMargin: '400px' });
  mini.eye.observe(w);
}
function miniMake(w) {
  if (mini.map || mini.busy) return;
  mini.busy = true;
  if (!mini.box) { mini.box = document.createElement('div'); mini.box.className = 'pmgl wait'; }
  (w.isConnected ? w : document.querySelector('.pmap'))?.querySelector('.pmslot').append(mini.box);
  Promise.all([loadGL(), loadStyle()]).then(([lib]) => {
    gl = lib; mini.busy = false;
    mini.map = new gl.Map({ container: mini.box, style: styled(baseStyle, DARK.matches), center: [0, 20], zoom: MINI_ZOOM, minZoom: 1, maxZoom: 16, fadeDuration: 180, pixelRatio: Math.min(devicePixelRatio || 1, 2), dragRotate: false, pitchWithRotate: false, touchPitch: false, scrollZoom: false, attributionControl: false });
    mini.map.touchZoomRotate.disableRotation(); mini.map.keyboard.disable();
    const im = document.createElement('img'); im.alt = ''; im.className = 'pmpin';
    mini.mark = new gl.Marker({ element: im }).setLngLat([0, 0]).addTo(mini.map);
    mini.map.once('idle', () => mini.box.classList.remove('wait')); setTimeout(() => mini.box.classList.remove('wait'), 5000);
    DARK.addEventListener('change', () => mini.map.setStyle(styled(baseStyle, DARK.matches)));
    miniShow();
  }).catch(() => { mini.busy = false; mini.box.closest('.pmap')?.classList.add('off'); });
}
function miniShow() {
  const o = byId(mini.id); if (!mini.map || !o) return;
  mini.map.resize();
  if (mini.at === o.id) return;
  mini.at = o.id;
  mini.map.jumpTo({ center: [o.lon, o.lat], zoom: MINI_ZOOM });
  mini.mark.setLngLat([o.lon, o.lat]).getElement().src = thumb(o);
}
function miniOpen(w, open, quiet) {
  mini.open = open; w.classList.toggle('open', open);
  w.querySelector('.pmbtn').setAttribute('aria-expanded', open);
  // closed again: back to the place, wherever you had wandered
  const o = byId(mini.id);
  if (!open && !quiet && mini.map && o) mini.map.easeTo({ center: [o.lon, o.lat], zoom: MINI_ZOOM, duration: REDUCED.matches ? 0 : 420, easing: GLIDE });
}
// the copy of a longitude nearest the middle of the map, so pins follow the world you're looking at
const wrapLng = (lng) => { const c = glMap ? glMap.getCenter().lng : 0; return lng + 360 * Math.round((c - lng) / 360); };
const lngLat = (o) => [wrapLng(o.lon), o.lat];
// the tightest box around these places, wrapping across the Pacific when that is shorter
function boundsOf(list) {
  const xs = list.map((o) => o.lon).sort((a, b) => a - b), ys = list.map((o) => o.lat);
  let gap = xs[0] + 360 - xs[xs.length - 1], w = xs[0], e = xs[xs.length - 1];
  for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > gap) { gap = xs[i] - xs[i - 1]; w = xs[i]; e = xs[i - 1] + 360; }
  return new gl.LngLatBounds([w, Math.min(...ys)], [e, Math.max(...ys)]);
}
// the part of the map not covered by the phone's filter bar or cards
function insets() {
  const i = { t: 0, r: 0, b: 0, l: 0 }; if (!mapBox) return i;
  const r = mapBox.getBoundingClientRect();
  const fb = $('.fbar'); if (fb && getComputedStyle(fb).position === 'fixed') i.t = Math.max(0, fb.getBoundingClientRect().bottom - r.top);
  const pk = $('.peek'); if (pk) i.b = Math.max(0, r.bottom - pk.getBoundingClientRect().top);
  return i;
}
// a little tighter at the sides, where the whole world has to fit in a narrow map
// one way to move the camera: it eases in and out, and takes longer the further it has to zoom
const GLIDE = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function glideTo(bounds, o) {
  const cam = glMap.cameraForBounds(bounds, o); if (!cam) return;
  const dz = Math.abs(cam.zoom - glMap.getZoom()), a = glMap.project(cam.center), c = glMap.project(glMap.getCenter());
  const far = Math.hypot(a.x - c.x, a.y - c.y) / Math.max(mapBox.clientWidth, 1);
  const still = o.animate === false || REDUCED.matches;
  // a long way off: fly there (out, across and in) rather than slide across the world at full detail
  if (!still && far > 1.5) return glMap.flyTo({ ...cam, curve: 1.3, duration: Math.min(1600, 700 + far * 90), easing: GLIDE });
  glMap.easeTo({ ...cam, duration: still ? 0 : Math.min(1100, 380 + dz * 150 + far * 120), easing: GLIDE });
}
const padding = (m = 48) => { const i = insets(), x = Math.min(m, 28); return { top: i.t + m, bottom: i.b + m, left: i.l + x, right: i.r + x }; };
function fitAll(list = visible(), animate = true) {
  S.area = false;
  if (!glMap || !list.length) return syncList();
  glideTo(boundsOf(list), { padding: padding(), maxZoom: 10, animate });
}
// where the map starts: the region of the place you're on, or else a region picked for this visit,
// instead of the whole world squeezed into a narrow map
function homeList(list = visible()) {
  if (!list.length) return list;
  const cur = list.find((o) => o.id === (S.pane || S.sel));
  const n = {}; for (const o of list) n[o.region] = (n[o.region] || 0) + 1;
  const big = Object.keys(n).filter((r) => n[r] >= 3), pool = big.length ? big : Object.keys(n);
  const reg = cur?.region ?? (pool.includes(homeList.reg) ? homeList.reg : (homeList.reg = pool[SEED % pool.length]));
  return list.filter((o) => o.region === reg);
}
function fitHome(animate = true) {
  const all = visible(), home = homeList(all);
  if (!glMap || home.length === all.length) return fitAll(all, animate);
  S.area = true;
  glideTo(boundsOf(home), { padding: padding(), maxZoom: 7, animate });
}
// put the map into this render; the first time, load the library and the style and make it
function mountMap() {
  const slot = $('.mapslot'); if (!slot) return;
  if (!mapBox) { mapBox = document.createElement('div'); mapBox.className = 'glmap'; mapBox.id = 'map'; }
  slot.append(mapBox);
  if (glMap) { glMap.resize(); if (S.refit) { S.refit = false; fitHome(); } drawPins(); return; }
  if (mountMap.busy) return;
  mountMap.busy = true;
  Promise.all([loadGL(), loadStyle()]).then(([lib]) => {
    gl = lib; const st = baseStyle; S.refit = false;
    const list = homeList(), part = list.length < visible().length;
    glMap = new gl.Map({
      container: mapBox, style: styled(st, DARK.matches), minZoom: 0, maxZoom: 16, renderWorldCopies: true, maxTileCacheSize: 600, fadeDuration: 180, pixelRatio: Math.min(devicePixelRatio || 1, 2),
      dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: { compact: true },
      ...(list.length ? { bounds: boundsOf(list), fitBoundsOptions: { padding: padding(), maxZoom: part ? 7 : 10 } } : { center: [0, 20], zoom: 1 }),
    });
    glMap.touchZoomRotate.disableRotation(); glMap.keyboard.disableRotation();
    // trackpads work like Airbnb's map: two fingers pan in any direction, a pinch zooms around the fingers;
    // a real mouse wheel (whole notches, no sideways part) still zooms
    glMap.scrollZoom.disable();
    mapBox.addEventListener('wheel', (e) => {
      e.preventDefault();
      const dx = e.deltaX, dy = e.deltaY, ay = Math.abs(dy);
      const notch = e.deltaMode !== 0 || (dx === 0 && ay >= 4 && (ay % 100 === 0 || ay % 120 === 0 || Math.abs(ay / 4.000244140625 - Math.round(ay / 4.000244140625)) < 1e-6));
      if (!e.ctrlKey && !notch) { glMap.panBy([dx, dy], { duration: 0 }, { originalEvent: e }); return; }
      const r = mapBox.getBoundingClientRect(), around = glMap.unproject([e.clientX - r.left, e.clientY - r.top]);
      const step = e.ctrlKey ? -dy * 0.012 : -Math.sign(dy) * Math.min(1, (e.deltaMode ? ay * 33 : ay) / 200);
      const zoom = Math.max(glMap.getMinZoom(), Math.min(glMap.getMaxZoom(), (glMap.isEasing() && mountMap.zt != null ? mountMap.zt : glMap.getZoom()) + step));
      mountMap.zt = zoom;
      glMap.easeTo({ zoom, around, duration: e.ctrlKey ? 0 : 180, easing: (t) => 1 - (1 - t) ** 3 }, { originalEvent: e });
    }, { passive: false });
    // Safari reports a trackpad pinch as gesture events instead of ctrl + wheel
    let gz = 0;
    mapBox.addEventListener('gesturestart', (e) => { e.preventDefault(); gz = glMap.getZoom(); });
    mapBox.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      const r = mapBox.getBoundingClientRect(), around = glMap.unproject([e.clientX - r.left, e.clientY - r.top]);
      glMap.easeTo({ zoom: Math.max(glMap.getMinZoom(), Math.min(glMap.getMaxZoom(), gz + Math.log2(e.scale))), around, duration: 0 }, { originalEvent: e });
    });
    pinBox = document.createElement('div'); pinBox.className = 'pins'; glMap.getCanvasContainer().append(pinBox);
    glMap.on('move', placePins);
    // while the map zooms, groups split and merge as it goes instead of all at once at the end
    glMap.on('zoom', () => { if (Math.abs(glMap.getZoom() - drawPins.z) > 0.45) drawPins(); });
    glMap.on('resize', () => { placePins(); clearTimeout(mountMap.rt); mountMap.rt = setTimeout(syncList, 200); });
    glMap.on('movestart', (e) => { if (e.originalEvent) { S.dragging = true; S.area = true; mapBox.classList.add('moving'); } });
    glMap.on('moveend', () => { setTimeout(() => (S.dragging = false)); mapBox.classList.remove('moving'); drawPins(); syncList(); });
    DARK.addEventListener('change', () => glMap.setStyle(styled(baseStyle, DARK.matches)));
    // on a phone the world doesn't fit, so start on the selected place
    if (part) S.area = true;
    const o = byId(S.sel); if (!DESK.matches && o && !part) { const i = insets(); glMap.jumpTo({ center: lngLat(o), offset: [0, (i.t - i.b) / 2] }); }
    // the credits start folded into their (i) button
    // (MapLibre unfolds them again when the sources' credits arrive, so fold them once the first tiles are in too)
    const fold = () => mapBox.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');
    glMap.once('load', fold);
    // the map and its pins appear together once the first tiles are drawn, not piece by piece
    mapBox.classList.add('wait'); const show = () => { mapBox.classList.remove('wait'); fold(); };
    glMap.once('idle', show); setTimeout(show, 5000);
    drawPins(); syncList();
  }).catch(() => {
    mountMap.busy = false;
    mapBox.innerHTML = `<div class="maperr"><p>${tx('The map didn’t load. Check your connection and try again.')}</p><button class="btn" data-mapretry>${tx('Try again')}</button></div>`;
  });
}
// group pins that would overlap into one with a count; the selected place always keeps its own pin
function drawPins() {
  if (!glMap || !pinBox) return;
  drawPins.z = glMap.getZoom();
  const R = DESK.matches ? 22 : 19, RS = Math.round(R * 1.4), D = R * 2.1, loose = glMap.getZoom() >= 10;
  const pts = visible().map((o) => { const p = glMap.project(lngLat(o)); return { o, x: p.x, y: p.y }; });
  groups = [];
  for (const p of pts.sort((a, b) => (b.o.id === S.sel) - (a.o.id === S.sel))) {
    const g = loose || p.o.id === S.sel ? null : groups.find((g) => !g.sel && Math.hypot(g.x - p.x, g.y - p.y) < D);
    if (g) { g.m.push(p); g.x = g.m.reduce((a, q) => a + q.x, 0) / g.m.length; g.y = g.m.reduce((a, q) => a + q.y, 0) / g.m.length; }
    else groups.push({ x: p.x, y: p.y, m: [p], sel: p.o.id === S.sel });
  }
  // pins still touching after grouping are nudged apart
  const laid = spread(groups.map((g, i) => ({ i, x: g.x, y: g.y, r: g.sel ? RS : g.m.length > 1 ? R + 4 : R })), 6);
  for (const p of laid) { const g = groups[p.i]; g.ll = glMap.unproject([g.x, g.y]); g.dx = p.bx - p.x; g.dy = p.by - p.y; }
  const html = groups.map((g, i) => {
    const o = g.m[0].o, many = g.m.length > 1, cur = !many && o.id === S.sel, r = cur ? RS : R, mv = myVote(o.id);
    const size = `width:${r * 2}px;height:${r * 2}px`;
    if (many) return `<button class="pin cl" data-zoom data-ids="${esc(g.m.map((p) => p.o.id).join(' '))}" aria-label="${isEs() ? `${g.m.length} lugares, acercar` : `${g.m.length} places, zoom in`}" style="${size}"><img src="${esc(thumb(o))}" alt="" loading="lazy"><span class="n">${g.m.length}</span></button>`;
    return `<button class="pin" data-sel="${esc(o.id)}" data-ids="${esc(o.id)}" aria-current="${cur}" aria-label="${esc(o.name)}, ${esc(o.island)}${mv ? (mv === 'love' ? (isEs() ? ', te encanta' : ', you love it') : mv === 'yes' ? (isEs() ? ', te gusta' : ', you like it') : (isEs() ? ', no es para ti' : ', you said no')) : ''}" style="${size}"><img src="${esc(thumb(o))}" alt="" loading="lazy">${mv === 'love' ? `<span class="mine love">${icon('star', 10, 3)}</span>` : mv === 'yes' ? `<span class="mine">${icon('heart', 9, 2)}</span>` : ''}${DESK.matches ? `<span class="tip">${esc(o.name)}</span>` : ''}</button>`;
  });
  // keep the pins that didn't change, so only new ones fade in and gone ones fade out
  const old = new Map([...pinBox.children].filter((n) => !n.classList.contains('out')).map((n) => [n.dataset.ids, n]));
  const tpl = document.createElement('template');
  html.forEach((h, i) => {
    const prev = old.get(groups[i].m.map((p) => p.o.id).join(' '));
    if (prev && prev.dataset.h === h) { old.delete(prev.dataset.ids); prev.dataset.g = i; return; }
    tpl.innerHTML = h; const n = tpl.content.firstElementChild;
    n.dataset.h = h; n.dataset.g = i;
    if (prev) { // the same pin in a new state (picked, or let go): it grows or settles from the size it had
      const was = prev.offsetWidth; old.delete(prev.dataset.ids); prev.replaceWith(n);
      const k = was / (parseFloat(n.style.width) || was);
      if (k !== 1 && !REDUCED.matches) n.animate([{ transform: `translate(-50%, -50%) scale(${k})` }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    } else { n.classList.add('in'); pinBox.append(n); }
  });
  for (const n of old.values()) { n.classList.remove('hot'); n.classList.add('out'); setTimeout(() => n.remove(), 180); }
  placePins();
  if (S.hot) hot(S.hot);
}
function placePins() {
  if (!glMap || !pinBox) return;
  const w = mapBox.clientWidth + 90, h = mapBox.clientHeight + 90;
  for (const n of pinBox.children) {
    if (n.classList.contains('out')) continue;
    const g = groups[+n.dataset.g], p = glMap.project(g.ll), x = p.x + g.dx, y = p.y + g.dy, off = x < -90 || y < -90 || x > w || y > h;
    // pins well outside the map aren't drawn at all
    if (n.hidden !== off) n.hidden = off;
    if (!off) n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  }
}
// a card under the pointer lifts its pin (or the group it's in)
function hot(id) {
  S.hot = id;
  pinBox?.querySelectorAll('.pin.hot').forEach((n) => n.classList.remove('hot'));
  if (id) [...(pinBox?.children || [])].find((n) => !n.classList.contains('out') && n.dataset.ids.split(' ').includes(id))?.classList.add('hot');
}
function zoomToGroup(i) {
  const g = groups[i]; if (!g) return;
  glideTo(boundsOf(g.m.map((p) => p.o)), { padding: padding(72), maxZoom: 12 });
}
// is the place on the map now, or within a map's width of it?
function near(o) { const p = glMap.project(lngLat(o)), w = mapBox.clientWidth, h = mapBox.clientHeight; return p.x > -w && p.x < 2 * w && p.y > -h && p.y < 2 * h; }
// bring a place into view if it isn't already
function reveal(o) {
  if (!glMap || !o) return;
  const p = glMap.project(lngLat(o)), i = insets(), w = mapBox.clientWidth, h = mapBox.clientHeight, m = 56;
  if (p.x > i.l + m && p.x < w - i.r - m && p.y > i.t + m && p.y < h - i.b - m) return;
  glMap.easeTo({ center: lngLat(o), offset: [(i.l - i.r) / 2, (i.t - i.b) / 2], duration: REDUCED.matches ? 0 : 480, easing: GLIDE });
}
// the places inside the map right now (the desktop list follows the map, as on Airbnb)
// Until someone moves the map, the list has every place, even where the whole world can't fit.
function inView(list = visible()) {
  if (!glMap || !S.area) return list;
  const b = glMap.getBounds();
  return list.filter((o) => b.contains(lngLat(o)));
}
let listKey = '';
function syncList() {
  if (!DESK.matches || S.mode !== 'map' || S.pane) return;
  const lp = $('#lp'); if (!lp) return;
  const key = inView().map((o) => o.id).join();
  if (key === listKey) return;
  listKey = key;
  // Cards that are staying keep their own elements (and their loaded photos), so the list changes without a flash;
  // only the cards that are new come in, with a soft fade.
  const t = document.createElement('template'); t.innerHTML = listPane();
  const old = new Map([...lp.querySelectorAll('[data-card]')].map((e) => [e.dataset.card, e])), fresh = [];
  for (const n of t.content.querySelectorAll('[data-card]')) { const o = old.get(n.dataset.card); if (o) n.replaceWith(o); else fresh.push(n); }
  lp.replaceChildren(t.content); lp.scrollTop = 0; fitAct(lp);
  if (old.size && !REDUCED.matches) fresh.slice(0, 12).forEach((n, i) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: Math.min(i, 8) * 24, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }));
}

function spread(items, minD, iters = 120) {
  const b = items.map((o) => ({ ...o, bx: o.x, by: o.y }));
  for (let n = 0; n < iters; n++) {
    let moved = false;
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const dx = b[j].bx - b[i].bx, dy = b[j].by - b[i].by, d = Math.hypot(dx, dy) || 0.01, need = b[i].r + b[j].r + minD;
      if (d < need) { moved = true; const p = (need - d) / 2, ux = dx / d, uy = dy / d; b[i].bx -= ux * p; b[i].by -= uy * p; b[j].bx += ux * p; b[j].by += uy * p; }
    }
    if (!moved) break;
  }
  return b;
}

function mapView(vis) {
  const ctl = (desk) => `<div class="mapctl">${desk ? `<button class="mapbtn sq" data-zin aria-label="${tx('Zoom in')}">${icon('plus', 18, 2)}</button><button class="mapbtn sq" data-zout aria-label="${tx('Zoom out')}">${icon('minus', 18, 2)}</button>` : ''}<button class="mapbtn" data-world>${icon('globe', 17)} ${tx('Show all')}</button></div>`;
  if (!DESK.matches) return `<section class="mapstage"><div class="mapslot"></div>${ctl(false)}${peek(vis)}</section>`;
  const o = byId(S.pane);
  return `<section class="split${o ? ' has-sel' : ''}"><div class="lp" id="lp">${o ? paneDetail(o) : listPane()}</div>
    <div class="mapcol"><div class="splitbar" role="separator" aria-orientation="vertical" tabindex="0" aria-label="${isEs() ? 'Mover la división entre la lista y el mapa' : 'Move the divider between the list and the map'}" aria-valuemin="${SPLIT_MIN}" aria-valuemax="${SPLIT_MAX}" aria-valuenow="${Math.round(splitAt())}"></div><div class="mapslot"></div>${ctl(true)}</div></section>`;
}

// desktop: the list beside the map
function listPane() {
  const all = visible(), list = inView(all), host = isHost(), part = list.length < all.length;
  listKey = list.map((o) => o.id).join();
  const head = `<div class="lphead"><div><h2>${part ? (isEs() ? `${list.length} ${list.length === 1 ? 'lugar' : 'lugares'} en esta zona` : `${list.length} ${list.length === 1 ? 'place' : 'places'} in this area`) : places(all.length)}</h2>
      ${part ? `<button class="link" data-world>${isEs() ? `Ver los ${all.length}` : `Show all ${all.length}`}</button>` : ''}</div>
    <label class="sortsel">${icon('sort', 16)}<span>${tx((SORTS.find(([k]) => k === S.f.sort) || SORTS[0])[1])}</span><select data-sort aria-label="${tx('Sort')}">${SORTS.filter(([k]) => !k.startsWith('price') || host).map(([k, l]) => `<option value="${k}" ${S.f.sort === k ? 'selected' : ''}>${tx(l)}</option>`).join('')}</select></label></div>`;
  if (!list.length) return `${head}<div class="empty"><span class="big">${icon('map', 26)}</span><h2>${tx('Nothing in this part of the map')}</h2><p>${tx('Zoom out or move the map.')}</p><button class="btn" data-world>${icon('globe', 17)} ${tx('Show all')}</button></div>`;
  return `${head}<div class="grid lgrid">${list.map((o, i) => xcard(o, i < 6, '(min-width: 1500px) 300px, (min-width: 960px) 27vw, 100vw')).join('')}</div>`;
}

// phone: the places as cards over the bottom of the map; the middle one is the selected place
function peek(vis) {
  return `<div class="peek"><div class="rail-row" role="list">${vis.map((o) => {
    const mv = myVote(o.id), tags = [tripTag(o), ...[KIND[o.kind], stayOf(o) === 'rental' ? 'Airbnb' : '', ...(o.tags || []).filter((t) => QUICK.includes(t)).map((t) => TAG[t])].map(tx)].filter(Boolean).slice(0, 2).join(' · ');
    return `<div role="listitem" class="pk" data-pk="${esc(o.id)}" aria-current="${o.id === S.sel}"><button class="pkb" data-pick="${esc(o.id)}"><img src="${esc(thumb(o))}" alt="" loading="lazy"><span class="pkt"><span class="pkw">${esc(o.island)}</span><b>${esc(o.name)}</b><span class="pkg">${esc(tags)}</span></span></button><button class="pklike${mv === 'love' ? ' love' : ''}" data-like="${esc(o.id)}" aria-pressed="${likes(mv)}" aria-label="${tx(mv === 'love' ? 'You love it' : mv === 'yes' ? 'You like it' : 'Like it')}">${icon(mv === 'love' ? 'star' : 'heart', 18, 2.2)}</button></div>`;
  }).join('')}</div></div>`;
}
function bindPeek() {
  const row = $('.peek .rail-row'); if (!row || row.dataset.bound) return;
  row.dataset.bound = '1';
  let t = 0;
  const pick = () => {
    const mid = row.getBoundingClientRect().left + row.clientWidth / 2;
    let best = null, bd = 1e9;
    for (const c of row.children) { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = c; } }
    const id = best?.dataset.pk; if (!id || id === S.sel) return;
    selectQuiet(id); reveal(byId(id));
  };
  row.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(pick, 90); }, { passive: true });
  // start with the selected card in the middle
  const cur = row.querySelector(`[data-pk="${CSS.escape(S.sel || '')}"]`);
  if (cur) row.scrollLeft = cur.offsetLeft - (row.clientWidth - cur.clientWidth) / 2;
}
function selectQuiet(id) {
  S.sel = id;
  $$('.peek .pk').forEach((c) => c.setAttribute('aria-current', String(c.dataset.pk === id)));
  drawPins();
}
function scrollToCard(id) {
  const row = $('.peek .rail-row'), c = row?.querySelector(`[data-pk="${CSS.escape(id)}"]`); if (!c) return;
  row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.clientWidth) / 2, behavior: REDUCED.matches ? 'auto' : 'smooth' });
}
// desktop: open a place in the left pane; the pane widens and the map narrows
function openPane(id) {
  const o = byId(id), sp = $('.split'); if (!o || !sp) return;
  if (!S.pane) S.listY = $('#lp').scrollTop;
  S.pane = id; S.sel = id; markPlace(id);
  sp.classList.add('has-sel');
  const lp = $('#lp'); lp.innerHTML = paneDetail(o); lp.scrollTop = 0; fitAct(lp); paneIn(lp);
  drawPins(); hot(null);
  // from far out, go to the place's region; otherwise just bring it into view
  if (glMap) glMap.getZoom() < 2.5 || !near(o) ? fitHome() : reveal(o);
}
function closePane() {
  const sp = $('.split'); S.pane = null; markPlace(null);
  if (!sp) return render();
  sp.classList.remove('has-sel');
  const lp = $('#lp'); listKey = ''; lp.innerHTML = listPane(); lp.scrollTop = S.listY || 0; fitAct(lp); paneIn(lp);
  drawPins();
}
const paneIn = (lp) => { if (!REDUCED.matches) lp.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }); };

// ── one place in full ────────────────────────────────
// what's good and what to watch, side by side; places without a list keep their one-line catch
// the answer bar morphs between its two shapes instead of swapping (where the browser can)
const fluid = (fn) => { if (!document.startViewTransition || REDUCED.matches) return fn(); const t = document.startViewTransition(fn); t.ready.catch(() => {}); t.finished.catch(() => {}); return t.updateCallbackDone.catch(() => {}); };
// once you've answered, the bar shrinks to your answer and a ⋯ that opens all three again
const ACT = { no: ['x', 'Not for us', 'No'], yes: ['heart', 'Like it', null], love: ['star', 'Love it', null] };
function acts(o, mv) {
  if (!mv || !ACT[mv] || S.actOpen === o.id) return `<div class="act"><button class="no" data-vote="no" data-oid="${esc(o.id)}" aria-pressed="${mv === 'no'}">${icon('x', 20, 2)}<span class="long">${tx('Not for us')}</span><span class="short">No</span></button><button class="yes" data-vote="yes" data-oid="${esc(o.id)}" aria-pressed="${mv === 'yes'}">${icon('heart', 20, 2)}<span class="long">${tx('Like it')}</span><span class="short">${isEs() ? 'Sí' : 'Yes'}</span></button><button class="love" data-vote="love" data-oid="${esc(o.id)}" aria-pressed="${mv === 'love'}">${icon('star', 20, 2)}<span class="long">${tx('Love it')}</span><span class="short">${isEs() ? 'Recontra' : 'Super'}</span></button></div>`;
  const [ic, long, short] = ACT[mv], sh = short || (mv === 'yes' ? (isEs() ? 'Sí' : 'Yes') : (isEs() ? 'Recontra' : 'Super'));
  return `<div class="act one"><button class="${mv}" data-actmore="${esc(o.id)}" aria-pressed="true" aria-label="${esc(tx(long))}. ${tx('Change your answer')}">${icon(ic, 20, 2)}<span class="long">${tx(long)}</span><span class="short">${sh}</span></button><button class="more" data-actmore="${esc(o.id)}" aria-label="${tx('Change your answer')}">${icon('dots', 20, 2.4)}</button></div>`;
}
// the lists above hold all year; what changes with the dates sits in its own card, and everyone sees both dates
function byDate(o) {
  const li = (k, ic, xs) => (xs || []).map((x) => `<li class="${k}">${icon(ic, 16, 2.25)}<span>${esc(x)}</span></li>`).join('');
  return [['jul', 'If we go in July'], ['ny', 'If we go at New Year']].map(([k, h]) => {
    const w = o.info?.when?.[k], xs = w ? li('pro', 'check', w.pros) + li('con', 'minus', w.cons) : '';
    return xs && `<div class="pc"><h4>${tx(h)}</h4><ul>${xs}</ul></div>`;
  }).join('');
}
function prosCons(o) {
  const pros = o.info?.pros || [], cons = o.info?.cons?.length ? o.info.cons : o.catch ? [o.catch] : [];
  if (!pros.length) return cons.length ? `<h3>${icon('alert', 17)} ${tx('The catch')}</h3><p class="catch">${esc(cons.join(' '))}</p>` : '';
  const col = (k, ic, h, xs) => `<div class="pc ${k}"><h4>${h}</h4><ul>${xs.map((x) => `<li>${icon(ic, 16, 2.25)}<span>${esc(x)}</span></li>`).join('')}</ul></div>`;
  return `<h3>${icon('sparkles', 17)} ${tx('Pros and cons')}</h3><div class="pcs">${col('pro', 'check', tx('Why it works'), pros)}${cons.length ? col('con', 'minus', tx('Watch out'), cons) : ''}${byDate(o)}</div>`;
}
const tagChips = (o) => {
  const tags = (o.tags || []).filter((t) => TAG[t]).map((t) => `<span>${tx(TAG[t])}</span>`);
  // what a place doesn't have goes last, dimmed and unfilled
  const ons = Object.entries(o.onsite || {}).filter(([k]) => !(k === 'nanny' && o.tags?.includes('nanny'))).sort((a, b) => (a[1] === 'no') - (b[1] === 'no'));
  const on = ons.map(([k, v]) => `<span${v === 'no' ? ` class="no" title="${isEs() ? 'No tiene' : 'Not available'}"` : ''}>${esc(tx(ON[k] || k))}${v === 'ask' ? (isEs() ? ' bajo petición' : ' on request') : ''}${v === 'no' ? `<i class="vh">, ${isEs() ? 'no tiene' : 'not available'}</i>` : ''}</span>`);
  return `<div class="chips">${[...tags, ...on].join('')}</div>`;
};
const likers = (o) => yesFrom(o).filter((h) => h.id !== me().id).map((h) => esc(h.a) + (vote(h.id, o.id) === 'love' ? ` (${tx('Favorite').toLowerCase()})` : ''));
// what a place has, as a strip of icons that name themselves on hover (a pointer screen only; a phone keeps the words)
const KIND_ICON = { beach: 'umbrella', lake: 'ship', countryside: 'trees', coast: 'sun', mountains: 'mountain' };
const TAG_ICON = { white_sand: 'umbrella', calm_water: 'waves', kids_club: 'baby', nanny: 'users', pool: 'pool', all_inclusive: 'infinity' };
function hasIcons(o) {
  const es = isEs(), out = [], tags = o.tags || [], on = o.onsite || {};
  const put = (ic, tip) => out.push(`<i data-tip="${esc(tip)}">${icon(ic, 19)}</i>`);
  if (KIND[o.kind] && o.kind !== 'beach') put(KIND_ICON[o.kind], tx(KIND[o.kind]));
  put(stayOf(o) === 'rental' || tags.includes('villa') ? 'home' : 'building', stayOf(o) === 'rental' ? (es ? 'Casa entera, por Airbnb' : 'Whole house, on Airbnb') : tags.includes('villa') ? (es ? 'Hotel con una casa entera' : 'Hotel with a whole house') : 'Hotel');
  for (const [k] of TAGS) if (tags.includes(k) && TAG_ICON[k]) put(TAG_ICON[k], tx(TAG[k]));
  if (on.restaurant === 'yes') put('utensils', es ? 'Restaurante en el lugar' : 'Restaurant on site');
  if (on.chef === 'yes') put('chef', es ? 'Chef privado' : 'Private chef');
  if (on.spa === 'yes') put('sparkles', 'Spa');
  const r = o.info?.way?.routes?.[me().id];
  if (airMins(r)) { const n = Math.max(0, (r.legs?.length || 1) - 1); put('clock', `${wayMins(airMins(r))} ${es ? 'de vuelo' : 'flying'} · ${n ? `${n} ${es ? (n === 1 ? 'escala' : 'escalas') : (n === 1 ? 'stop' : 'stops')}` : (es ? 'directo' : 'nonstop')}`); }
  return (out.length > 7 ? [...out.slice(0, 6), out[out.length - 1]] : out).join(''); // one line: the travel time, last, always stays
}
const row = (ic, label, value) => `<div class="row">${icon(ic, 20)}<span class="k">${label}</span><span class="v">${value}</span></div>`;
const hasUnits = (o) => Object.keys(o.units || {}).length > 0;

function detail(o, inDialog = false) {
  if (!o) return '';
  const fl = inDialog === 'float'; if (fl) inDialog = false;
  const mv = myVote(o.id), p = o.price, lk = likers(o);
  return `<article class="sheet${inDialog ? ' in-dialog' : ''}">
    ${inDialog ? `<button class="iconbtn close" data-close-detail aria-label="${tx('Close')}">${icon('x', 20, 2)}</button>${shareBtn(o, 'close shr2')}${pdfBtn(o, 'close pdf2')}<span class="grab ongal" aria-hidden="true"></span>` : fl ? `<button class="iconbtn close" data-unsel aria-label="${tx('Close')}">${icon('x', 20, 2)}</button>` : '<div class="grab" aria-hidden="true"></div>'}
    ${gallery(o, 'hero')}
    <div class="in">
      <p class="where">${icon('pin', 15, 2)} <span class="wt1" title="${esc(where(o))}">${esc(where(o))}</span>${o.kind ? ` <span class="kind">${esc(tx(KIND[o.kind] || ''))}</span>` : ''}</p>
      <div class="hrow"><h2>${esc(o.name)}</h2>${pdfBtn(o)}${shareBtn(o)}</div>
      <p class="line">${esc(o.line)}</p>
      ${aboutBlock(o)}
      ${DESK.matches ? '' : placeMap(o)}
      <div class="rows">
        ${hasUnits(o) ? row('bed', tx('Your room'), esc(o.units?.[me().id] || '')) : ''}
        ${row('users', tx('Who likes it'), lk.length ? lk.join(', ') : tx('Nobody yet'))}
        ${p && !p.seasons ? row('plane', `${tx('With flights')} ${icon('lock', 12, 2)}`, money(p.w, p.wEst)) + row('lock', tx('Without flights'), money(p.wo, p.woEst)) : ''}
      </div>
      ${seasonsBlock(p)}
      ${p?.note && !p.seasons ? `<p class="hostnote">${icon('lock', 13, 2)} ${esc(p.note)}</p>` : ''}
      <h3>${icon('sparkles', 17)} ${tx('What it has')}</h3>${tagChips(o)}
      ${prosCons(o)}
      ${hasUnits(o) ? `<h3>${icon('bed', 17)} ${tx('Suggested rooms')}</h3>
      <ul class="units">${hh().map((h) => `<li class="${h.id === me().id ? 'me' : ''}"><span class="av sm">${ini(h)}</span><b>${pair(h)}</b><span>${esc(o.units?.[h.id] || '')}</span></li>`).join('')}</ul>` : ''}
      ${wayThere(o)}
      ${practical(o)}
      ${safe(o.info?.site) ? '' : `<a class="ext" href="${lookUp(o)}" target="_blank" rel="noopener noreferrer">${icon('search', 17)} ${tx('Search the web')}</a>`}
    </div>
    ${acts(o, mv)}
  </article>`;
}

// the answer buttons show their full labels when they fit with room to spare, else the short ones
function fitAct(root = document) {
  // a description that already fits in its four lines needs no fade and no button
  root.querySelectorAll('.about.clamp:not(.fading)').forEach((el) => { if (el.clientHeight && el.scrollHeight <= el.clientHeight + 2) { el.classList.remove('clamp'); el.nextElementSibling?.remove(); } });
  for (const bar of root.querySelectorAll('.act')) {
    bar.classList.remove('tight');
    const tight = [...bar.querySelectorAll('button')].some((b) => { const l = b.querySelector('.long'); return l && l.scrollWidth > b.clientWidth * 0.66; }); // keep a third of the button as air
    bar.classList.toggle('tight', tight);
  }
}
addEventListener('resize', () => fitAct());
function openDetail(id, keep) {
  const d = $('#detail'), o = byId(id); if (!o) return;
  const y = keep ? d.scrollTop : 0, gx = keep ? d.querySelector('.gal')?.scrollLeft : 0;
  S.open = id; markPlace(id);
  d.innerHTML = detail(o, true);
  if (!d.open || (d.leaving && !keep)) { d.showModal(); d.focus({ preventScroll: true }); }
  fillGal(d);
  d.scrollTop = y; const g = d.querySelector('.gal'); if (g && gx) g.scrollLeft = gx;
  fitAct(d); miniMap(d);
}

// desktop: one place in the left pane, laid out like a listing: photos on top, then the story in
// one readable column, with the answer buttons in a bar along the bottom of the pane
function mosaic(o) {
  // half the width is one main photo; the other half is two smaller ones, stacked
  const ps = pics(o), n = Math.min(ps.length >= 3 ? 3 : 1, ps.length);
  return `<div class="mosaic m${n}">${ps.slice(0, n).map((p, i) => `<button class="mo" data-photo="${i}" data-oid="${esc(o.id)}" aria-label="${tx('Open photo')} ${i + 1}"><img src="${esc(i ? p.m || p.src : p.src)}"${p.set ? ` srcset="${esc(p.set)}" sizes="${i ? '(min-width: 960px) 16vw, 50vw' : '(min-width: 960px) 34vw, 100vw'}"` : ''} alt="${i ? '' : esc(o.caption || o.name)}" decoding="async"></button>`).join('')}
    ${ps.length > 1 ? `<button class="btn sm allph" data-photo="0" data-oid="${esc(o.id)}">${icon('grid', 16)} ${isEs() ? `Ver las ${ps.length} fotos` : `Show all ${ps.length} photos`}</button>` : ''}</div>`;
}
function paneDetail(o) {
  const mv = myVote(o.id), p = o.price, ys = yesFrom(o);
  return `<article class="pane">
    <div class="pbar"><button class="btn sm" data-unsel>${icon('back', 17, 2)} ${tx('All places')}</button></div>
    <header class="phead"><div class="hrow"><h2>${esc(o.name)}</h2>${pdfBtn(o)}${shareBtn(o)}</div><p class="where">${icon('pin', 15, 2)} <span class="wt1" title="${esc(where(o))}">${esc(where(o))}</span>${o.kind ? ` <span class="kind">${esc(tx(KIND[o.kind] || ''))}</span>` : ''}${stayOf(o) === 'rental' ? ' <span class="kind">Airbnb</span>' : ''}</p></header>
    ${mosaic(o)}
    <div class="pmain">
      <p class="line">${esc(o.line)}</p>
      ${aboutBlock(o)}
      <div class="rows">
        ${row('users', tx('Who likes it'), ys.length ? `<span class="faces">${ys.map((h) => `<span class="face ${vote(h.id, o.id)}" data-tip="${pair(h)}">${ini(h)}</span>`).join('')}</span>` : tx('Nobody yet'))}
        ${hasUnits(o) ? row('bed', tx('Your room'), esc(o.units?.[me().id] || '')) : ''}
        ${p && !p.seasons ? row('plane', `${tx('With flights')} ${icon('lock', 12, 2)}`, money(p.w, p.wEst)) + row('lock', tx('Without flights'), money(p.wo, p.woEst)) : ''}
      </div>
      ${seasonsBlock(p)}
      ${p?.note && !p.seasons ? `<p class="hostnote">${icon('lock', 13, 2)} ${esc(p.note)}</p>` : ''}
      <h3>${icon('sparkles', 17)} ${tx('What it has')}</h3>${tagChips(o)}
      ${prosCons(o)}
      ${hasUnits(o) ? `<h3>${icon('bed', 17)} ${tx('Suggested rooms')}</h3>
      <ul class="units">${hh().map((h) => `<li class="${h.id === me().id ? 'me' : ''}"><span class="av sm">${ini(h)}</span><b>${pair(h)}</b><span>${esc(o.units?.[h.id] || '')}</span></li>`).join('')}</ul>` : ''}
      ${wayThere(o)}
      ${practical(o)}
      ${safe(o.info?.site) ? '' : `<a class="ext" href="${lookUp(o)}" target="_blank" rel="noopener noreferrer">${icon('search', 17)} ${tx('Search the web')}</a>`}
    </div>
    <div class="pact"><span class="pq">${tx('What do you think?')}</span>
      ${acts(o, mv)}
    </div>
  </article>`;
}
// all of a place's photos: on a computer large, one at a time; on a phone stacked in one scrolling column
function openPhotos(id, at = 0) {
  const d = $('#photos'), o = byId(id); if (!o) return;
  d.innerHTML = `<button class="iconbtn close" data-close aria-label="${tx('Close')}">${icon('x', 20, 2)}</button>${gallery(o, 'lb', { sizes: '100vw', eager: true })}`;
  { d.showModal(); d.focus({ preventScroll: true }); }
  const g = d.querySelector('.gal'); fillGal(d); g.scrollLeft = galLeft(g, at);
  g.dispatchEvent(new Event('scroll'));
  if (DESK.matches) return;
  d.scrollTop = at ? g.children[at].offsetTop - g.children[0].offsetTop : 0;
  photosMove(d, true).catch(() => {}); // cut short when it is closed on the way in
  // the photos under the tapped one follow it in, one after another
  if (!REDUCED.matches) [...g.children].slice(at + 1, at + 4).forEach((f, i) => f.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: (i + 1) * 60, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }));
}
// Phones: the stack rises a little as it fades in, and leaves the same way, quicker. It is run from here and not
// from CSS because Safari takes a closing dialog off the top at once, which would cut its exit short.
let photosAnim = null;
function photosMove(d, show, y) {
  photosAnim?.cancel(); y ||= 0;
  const calm = REDUCED.matches, off = { opacity: 0, transform: calm ? 'none' : `translateY(${show ? 36 : y + 48}px)` }, on = { opacity: 1, transform: y ? `translateY(${y}px)` : 'none' };
  photosAnim = d.animate(show ? [off, on] : [on, off], { duration: calm ? 160 : show ? 420 : 280, easing: show ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' });
  const an = photosAnim;
  // once it has arrived the animation lets go, or it would hold the stack still under a pulling finger
  return an.finished.then(() => { if (show) an.cancel(); });
}
// Every panel leaves the way it came. It stays open while it moves (the .leaving styles in app.css) and only then
// really closes, for the same Safari reason. Opening it again on its way out turns it around.
document.querySelectorAll('dialog').forEach((d) => {
  const shut = d.close.bind(d), show = d.showModal.bind(d);
  let t = 0;
  const stay = () => { clearTimeout(t); d.leaving = false; d.classList.remove('leaving'); };
  d.leaving = false;
  d.showModal = () => { if (d.leaving) stay(); if (!d.open) show(); };
  d.close = () => {
    if (!d.open || d.leaving) return;
    d.leaving = true; d.classList.add('leaving');
    let ms = 280;
    if (d.id === 'photos' && !DESK.matches) { photosMove(d, false, d._y).catch(() => {}); if (REDUCED.matches) ms = 160; }
    else ms = Math.max(...getComputedStyle(d).transitionDuration.split(',').map(parseFloat)) * 1000;
    d._y = 0;
    t = setTimeout(() => { stay(); shut(); if (d.id === 'photos') photosAnim?.cancel(); }, ms);
  };
  d.addEventListener('cancel', (e) => { e.preventDefault(); d.close(); }); // Esc, and Android's back
});
// one place as a card in a grid (explore, and the desktop list beside the map)
function xcard(o, eager, sizes) {
  const mv = myVote(o.id), ys = yesFrom(o), host = isHost();
  // closed on the chosen dates (host view): one photo, dimmed into the page, no slider
  const shut = host && o.price?.closed, p0 = pics(o)[0];
  return `<article class="xc${shut ? ' shut' : ''}" data-card="${esc(o.id)}">
    ${shut ? `<div class="galw"><img src="${esc(p0.m || p0.src)}" alt="${esc(o.caption || o.name)}" loading="lazy" decoding="async"></div>` : gallery(o, '', { sizes, eager })}
    <button class="like${likes(mv) ? ' on' : ''}${mv === 'love' ? ' love' : ''}" data-like="${esc(o.id)}" aria-pressed="${likes(mv)}" aria-label="${tx(mv === 'love' ? 'You love this. Tap to undo' : mv === 'yes' ? 'You like this. Tap to undo' : 'Like it')}">${icon(mv === 'love' ? 'star' : 'heart', 20, 2.2)}</button>
    <button class="xi" ${shut ? 'disabled' : `data-open="${esc(o.id)}"`}><span class="where">${esc(where(o))}</span><b>${esc(o.name)}</b>
      <span class="tags">${[tripTag(o), ...[KIND[o.kind], stayOf(o) === 'rental' ? 'Airbnb' : '', ...(o.tags || []).filter((t) => QUICK.includes(t)).map((t) => TAG[t])].filter(Boolean).map(tx)].filter(Boolean).join(' · ')}</span>
      <span class="meta">${ys.length ? `<span class="faces">${ys.map((h) => `<span class="face ${vote(h.id, o.id)}" data-tip="${pair(h)}">${ini(h)}</span>`).join('')}</span>` : ''}${mv === 'no' ? `<span class="pass">${tx('You passed')}</span>` : ''}${host && o.price ? `<span class="pr${o.price.closed ? ' off' : ''}">${icon('lock', 12, 2)} ${priceTag(o.price)}</span>` : ''}</span></button>
  </article>`;
}

// ── explore ──────────────────────────────────────────
function explore(vis) {
  const host = isHost();
  return `<section class="explore"><div class="xhead"><h2>${places(vis.length)}</h2>
      <label class="sortsel">${icon('sort', 16)}<span>${tx((SORTS.find(([k]) => k === S.f.sort) || SORTS[0])[1])}</span><select data-sort aria-label="${tx('Sort')}">${SORTS.filter(([k]) => !k.startsWith('price') || host).map(([k, l]) => `<option value="${k}" ${S.f.sort === k ? 'selected' : ''}>${tx(l)}</option>`).join('')}</select></label></div>
    <div class="grid">${vis.map((o, i) => xcard(o, i < 6, '(min-width: 960px) 30vw, 100vw')).join('')}</div></section>`;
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
      ${ps.length > 1 ? `<div class="bars" aria-hidden="true">${ps.map((_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</div><span class="gn" aria-hidden="true">${at + 1} / ${ps.length}</span>` : ''}
      <div class="cap"><p>${icon('pin', 14, 2)} <span>${esc(where(o))}</span></p><h2>${esc(o.name)}</h2>${DESK.matches ? '' : `<div class="capline">${esc(o.info?.short || o.line)}</div>`}</div></div>
    <div class="in">
      ${DESK.matches ? `<p class="line">${esc(o.line)}</p>` : ''}
      <div class="rows">
        ${hasUnits(o) ? row('bed', tx('Your room'), esc(o.units?.[me().id] || '')) : ''}
        ${row('check', tx('Has'), `<span class="hastx">${esc((o.tags || []).filter((t) => TAG[t]).slice(0, 3).map((t) => tx(TAG[t])).join(', '))}</span><span class="hasic">${hasIcons(o)}</span>`)}
        ${o.price ? row('plane', `${tx('With flights')} ${icon('lock', 12, 2)}`, priceTag(o.price)) : ''}
        ${lk.length || !DESK.matches ? row('users', tx('Who likes it'), lk.length ? lk.join(', ') : tx('Nobody yet')) : ''}
      </div>
    </div>
    ${cls === 'top' ? `<span class="stamp y">${icon('heart', 18, 2.2)} ${tx('Yes')}</span><span class="stamp l">${icon('star', 18, 2.2)} ${tx('Favorite')}</span><span class="stamp n">${icon('x', 18, 2.2)} ${tx('Pass')}</span>` : ''}
  </article>`;
}
function deckView() {
  const ids = S.deckIds, n = ids.length, at = S.deckAt;
  const answered = ids.filter((id) => myVote(id)).length;
  const head = `<div class="dhead"><span>${Math.min(at + 1, n)} ${isEs() ? 'de' : 'of'} ${n}</span><div class="prog"><i style="transform:scaleX(${n ? (answered / n).toFixed(3) : 0})"></i></div><span>${answeredN(answered)}</span></div>`;
  if (at >= n) {
    const mine = ids.map(byId).filter((o) => likes(myVote(o.id))).sort((x, y) => score(y) - score(x)); // the group's strongest first
    return `<section class="deck">${head}<div class="done"><span class="big">${icon('check', 28, 2)}</span><h2>${isEs() ? `Ya viste los ${n}` : `That’s all ${n}`}</h2><p>${isEs() ? (mine.length ? `Te gustaron ${mine.length}. Puedes cambiar cualquier respuesta más tarde.` : 'Todavía no te ha gustado ninguno. Empieza de nuevo o prueba otros filtros.') : (mine.length ? `You said yes to ${mine.length}. You can change any answer later.` : 'You didn’t say yes to any yet. Go again, or try other filters.')}</p>${mine.length ? `<ul>${mine.slice(0, 12).map((o) => `<li><img src="${esc(thumb(o))}" alt="">${esc(o.name)}<span>${yesFrom(o).length} ${isEs() ? 'de' : 'of'} ${hh().length}</span></li>`).join('')}</ul>` : ''}<div class="two"><button class="btn" data-again>${icon('undo', 18)} ${tx('Go again')}</button><button class="btn go" data-mode="answers">${icon('answers', 18)} ${tx('Answers')}</button></div></div></section>`;
  }
  const cards = ids.slice(at, at + 3).map((id, i) => cardHTML(byId(id), ['top', 'back', 'back2'][i])).reverse().join('');
  return `<section class="deck">${head}<div class="stack">${cards}</div>
    <div class="btns"><button class="rb sm" data-back ${at === 0 ? 'disabled' : ''} aria-label="${tx('Back to the last one')}">${icon('undo', 20)}</button><button class="rb n" data-swipe="no" aria-label="${tx('Not for us')}">${icon('x', 28, 2.2)}</button><button class="rb l" data-swipe="love" aria-label="${tx('Love it')}">${icon('star', 24, 2.2)}</button><button class="rb y" data-swipe="yes" aria-label="${tx('Like it')}">${icon('heart', 28, 2.2)}</button><button class="rb sm" data-info aria-label="${tx('More about this place')}">${icon('chevron', 20)}</button></div></section>`;
}

function bindDeck() {
  const card = app.querySelector('.card.top');
  if (!card) return;
  const sy = card.querySelector('.stamp.y'), sn = card.querySelector('.stamp.n');
  let x0 = 0, y0 = 0, dx = 0, t0 = 0, id = null, tapped = false;
  // here from the start: an iPhone sends no click to something that wasn't listening when the finger came down
  card.addEventListener('click', () => { if (!tapped) return; tapped = false; openPhotos(card.dataset.id, S.pi[card.dataset.id] || 0); });
  const set = (x, t = '') => {
    card.style.transition = t;
    card.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`;
    sy.style.opacity = Math.max(0, Math.min(1, x / 90)); sn.style.opacity = Math.max(0, Math.min(1, -x / 90));
  };
  card.addEventListener('pointerdown', (e) => { if (e.button || id !== null) return; tapped = false; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = performance.now(); card.setPointerCapture(id); });
  card.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (!S.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - y0)) { S.dragging = true; card.classList.add('dragging'); }
    if (S.dragging) set(dx);
  });
  const end = (e) => {
    if (e.pointerId !== id) return; id = null;
    if (!S.dragging) {
      // a tap on the photo: on a phone it opens all of them (on the click that follows, so the
      // same tap can't land on the viewer); on a computer it flips through them, left third back, the rest forward
      const r = card.querySelector('.cph').getBoundingClientRect();
      if (e.type !== 'pointerup' || e.clientY >= r.bottom || Math.abs(e.clientX - x0) >= 6) return;
      if (!DESK.matches) tapped = true;
      else flip(card, e.clientX - r.left < r.width / 3 ? -1 : 1);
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
  const im = card.querySelector('.cph img'); im.src = ps[at].src; im.classList.toggle('ld', !im.complete && !seen.has(im.src));
  card.querySelectorAll('.bars i').forEach((b, i) => b.classList.toggle('on', i === at));
}

let deciding = false;
async function decide(v) {
  if (deciding) return;
  const card = app.querySelector('.card.top');
  if (!card) return;
  deciding = true;
  const oid = card.dataset.id;
  const stack = card.parentElement, was = myVote(oid), dragged = !!card.style.transform, prog = app.querySelector('.prog i')?.style.transform;
  // One move: the card glides off while the next one grows into its place, and the answer saves meanwhile.
  let gone = null;
  if (!REDUCED.matches) {
    const far = Math.max(520, stack.offsetWidth * 1.35), to = v === 'love' ? `translateY(${-stack.offsetHeight * 1.15}px)` : `translateX(${v === 'yes' ? far : -far}px) rotate(${v === 'yes' ? 16 : -16}deg)`;
    const from = card.style.transform || 'none', st = card.querySelector(`.stamp.${v === 'love' ? 'l' : v === 'yes' ? 'y' : 'n'}`);
    st.animate([{ opacity: getComputedStyle(st).opacity }, { opacity: 1 }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
    // a tap starts it from rest, so it gathers speed; a swipe is already moving, so it carries on
    gone = card.animate([{ transform: from, opacity: 1 }, { opacity: 1, offset: 0.5 }, { transform: to, opacity: 0 }], { duration: 400, easing: dragged ? 'cubic-bezier(0.22, 0.8, 0.36, 1)' : 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' }).finished.catch(() => {});
    stack.classList.add('next');
  }
  await Promise.all([gone, was !== v && setVote(oid, v)]); // the deck always sets, never clears
  S.deckAt++;
  deciding = false;
  // the photos already on screen move over to the redrawn cards, so nothing blinks
  const kept = [...stack.querySelectorAll('.back, .back2')].map((c) => [c.dataset.id, c.querySelector('.cph img')]);
  render();
  for (const [id, im] of kept) { const n = app.querySelector(`.stack [data-id="${CSS.escape(id)}"] .cph img`); if (n && n.src === im.src) { im.alt = n.alt; im.classList.remove('fi'); n.replaceWith(im); } }
  if (gone) {
    app.querySelector('.card.back2')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    const p = app.querySelector('.prog i'); if (p && prog && prog !== p.style.transform) p.animate([{ transform: prog }, { transform: p.style.transform }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  if (was !== v && hh().length > 1 && likes(v) && yesFrom(byId(oid)).length === hh().length) cheer(oid, v);
}

// ── answers ──────────────────────────────────────────
// host: the price for each set of dates, side by side
function both(o) {
  const ss = o.price?.seasons; if (!ss) return '';
  const one = (k, l) => { const d = ss[k]; return `<span><small>${l}</small>${!d ? '–' : d.open === false ? tx('Closed') : d.w ? money(d.w, true) : (isEs() ? 'Pedir' : 'Ask')}</span>`; };
  return one('summer', 'Jul') + one('winter', isEs() ? 'Dic–Ene' : 'Dec–Jan');
}
// Answers on a wide screen: where each side column holds while the list scrolls. A column shorter than the window
// holds at the top; a taller one is let up until its bottom reaches the window's bottom.
const sideWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => stickSides()) : null;
function stickSides() {
  const main = document.querySelector('.main'); if (!main) return;
  for (const el of main.querySelectorAll(':scope > .answers > .lft, :scope > .answers > .ins')) {
    const pad = parseFloat(getComputedStyle(el.parentElement).paddingTop) || 22; // the same gap as at the top of the page
    el.style.setProperty('--stick', `${Math.min(pad, main.clientHeight - el.offsetHeight - 32)}px`);
    sideWatch?.observe(el);
  }
}
addEventListener('resize', stickSides, { passive: true });
function answersView(compact) {
  const host = isHost(), i = (o) => opts().indexOf(o);
  const any = (o) => hh().some((h) => vote(h.id, o.id));
  const vis = visible();
  const rows = vis.filter(any).sort((a, b) => score(b) - score(a) || i(a) - i(b));
  const rest = vis.length - rows.length;
  const lead = rows[0], leadN = lead ? yesFrom(lead).length : 0;
  const face = (h, o) => { const v = vote(h.id, o.id); return `<span class="face ${v || 'q'}" data-tip="${pair(h)}: ${isEs() ? (v === 'love' ? 'favorito' : v === 'yes' ? 'les gusta' : v === 'no' ? 'no es para ellos' : 'aún no ha respondido') : (v === 'love' ? 'favorite' : v === 'yes' ? 'likes it' : v === 'no' ? 'not for us' : 'no answer yet')}">${v === 'love' ? icon('star', 12, 2.6) : v === 'yes' ? icon('heart', 12, 2.6) : v === 'no' ? icon('x', 12, 2.6) : ini(h)}</span>`; };
  const tally = (h) => { const t = { love: 0, yes: 0, no: 0 }; for (const o of opts()) { const v = vote(h.id, o.id); if (v) t[v]++; } return t; };
  const people = hh().map((h) => { const t = tally(h), n = t.love + t.yes + t.no, all = opts().length;
    return `<li><span class="av sm">${ini(h)}</span><b>${pair(h)}</b><span>${n === all ? `${icon('check', 15, 2.4)} <span class="dn">${isEs() ? 'Terminado' : 'All done'}</span>` : `${n} / ${all}`}</span>
      <span class="bar" role="img" aria-label="${isEs() ? `${t.love} favoritos, ${t.yes} me gusta, ${t.no} no` : `${t.love} favorites, ${t.yes} likes, ${t.no} no`}"><i class="love" style="width:${t.love / all * 100}%"></i><i class="yes" style="width:${t.yes / all * 100}%"></i><i class="no" style="width:${t.no / all * 100}%"></i></span>
      <span class="tl">${icon('star', 12, 2.4)} ${t.love} · ${icon('heart', 12, 2.4)} ${t.yes} · ${icon('x', 12, 2.4)} ${t.no}</span></li>`; }).join('');
  // what the answers add up to so far
  const nos = (o) => hh().filter((h) => vote(h.id, o.id) === 'no').length;
  const short = rows.filter((o) => yesFrom(o).length >= 2 && !nos(o)), split = rows.filter((o) => yesFrom(o).length && nos(o)), out = rows.filter((o) => !yesFrom(o).length && nos(o));
  const shorts = (list, empty) => (list.length ? `<ul class="mini">${list.map((o, n) => `<li${n >= 6 ? ' class="x"' : ''}><button data-open="${esc(o.id)}"><img src="${esc(thumb(o))}" alt="" loading="lazy"><span><b>${esc(o.name)}</b><small>${esc(o.island)}${host && o.price ? ` · ${priceTag(o.price)}` : ''}</small></span></button></li>`).join('')}</ul>${list.length > 6 ? `<button class="minimore" data-minimore aria-expanded="false"><span class="a">${isEs() ? `Ver ${list.length - 6} más` : `Show ${list.length - 6} more`}</span><span class="b">${isEs() ? 'Ver menos' : 'Show fewer'}</span>${icon('chevron', 15, 2.2)}</button>` : ''}` : `<p class="hint">${empty}</p>`);
  const byReg = WHERE.map((r) => [r, vis.filter((o) => groupOf(o.region) === r).reduce((a, o) => a + yesFrom(o).length, 0), vis.filter((o) => groupOf(o.region) === r).length]).filter((x) => x[2]), top1 = Math.max(1, ...byReg.map((x) => x[1]));
  const liked = rows.filter((o) => yesFrom(o).length), pr = liked.map((o) => o.price && top(o.price.w)).filter(Boolean).sort((a, b) => a - b);
  const stat = (n, l) => `<div><b>${n}</b><span>${l}</span></div>`;
  const leftExtra = compact ? '' : `<div class="card stats">${stat(short.length, isEs() ? 'en la lista corta' : 'on the shortlist')}${stat(split.length, isEs() ? 'con opiniones divididas' : 'split opinions')}${stat(out.length, isEs() ? 'descartados' : 'ruled out')}${stat(rest, isEs() ? 'sin respuestas' : 'no answers yet')}</div>
    <div class="card c-regs"><h2>${isEs() ? 'Dónde están los me gusta' : 'Where the likes are'}</h2><ul class="regs">${byReg.map(([r, n, all]) => `<li><span>${esc(WHERE_ES[r] && isEs() ? WHERE_ES[r] : r)}</span><span class="rb"><i style="width:${n / top1 * 100}%"></i></span><b>${n}</b><small>${all} ${isEs() ? 'lugares' : 'places'}</small></li>`).join('')}</ul></div>
    ${host && pr.length ? `<div class="card c-budget"><div class="sh"><h2>${isEs() ? 'Presupuesto de lo que gusta' : 'Budget of what’s liked'}</h2>${onlyYou()}</div><p class="hint">${seasonName(season())}, ${tx('with flights')}</p><div class="stats in">${stat(`$${pr[0]}k`, isEs() ? 'el más barato' : 'cheapest')}${stat(`$${pr[Math.floor(pr.length / 2)]}k`, isEs() ? 'el del medio' : 'middle')}${stat(`$${pr[pr.length - 1]}k`, isEs() ? 'el más caro' : 'priciest')}${stat(liked.filter((o) => o.price?.closed).length, isEs() ? 'cerrados en esas fechas' : 'closed then')}</div></div>` : ''}`;
  const insights = compact ? '' : `<div class="ins">
    ${duelCards().group}
    <div class="card c-short"><h2>${isEs() ? 'Lista corta' : 'Shortlist'}</h2><p class="hint">${isEs() ? 'Les gusta a dos familias o más y nadie dijo que no.' : 'Liked by two or more households, and nobody said no.'}</p>${shorts(short, isEs() ? 'Todavía no hay ninguno.' : 'None yet.')}</div>
    <div class="card c-split"><h2>${isEs() ? 'Opiniones divididas' : 'Split opinions'}</h2><p class="hint">${isEs() ? 'Con algún sí y alguien dijo que no.' : 'Someone likes it and someone said no.'}</p>${shorts(split, isEs() ? 'Ninguno por ahora.' : 'None so far.')}</div>
  </div>`;
  const dc = compact ? { own: '', group: '' } : duelCards();
  return `<section class="answers">
    <div class="lft">
    ${dc.own}
    ${!compact && leadN ? `<button class="lead card" data-open="${esc(lead.id)}"><img src="${esc(thumb(lead))}" alt=""><span><span class="k">${tx('Most loved so far')}</span><b>${esc(lead.name)}</b><span class="n">${isEs() ? `A ${leadN} de ${hh().length} les gusta` : `${leadN} of ${hh().length} like it`}${lovesFrom(lead).length ? `, ${lovesFrom(lead).length}&nbsp;${isEs() ? (lovesFrom(lead).length === 1 ? 'favorito' : 'favoritos') : (lovesFrom(lead).length === 1 ? 'favorite' : 'favorites')}` : ''}</span></span></button>` : ''}
    ${!compact ? `<div class="card people"><h2>${tx('Who has answered')}</h2><ul>${people}</ul></div>` : ''}
    ${leftExtra}</div>
    <div class="card list"><div class="sh"><h2>${tx(rows.length ? 'Places with answers' : 'No answers yet')}</h2>${host ? onlyYou() : ''}</div>
      ${rows.length ? `<ul>${rows.map((o) => `<li><button data-open="${esc(o.id)}" class="${compact && S.deckIds[S.deckAt] === o.id ? 'sel' : ''}"><img src="${esc(thumb(o))}" alt="" loading="lazy"><span class="nm"><b>${esc(o.name)}</b><span>${esc(o.island)}${host && o.price ? `<span class="p1"><i> · </i>${priceTag(o.price)}</span>` : ''}</span></span>${!compact && host ? `<span class="two">${both(o)}</span>` : ''}<span class="faces">${hh().map((h) => face(h, o)).join('')}</span>${icon('chevron', 18)}</button></li>`).join('')}</ul>` : ''}
      ${rest ? `<p class="rest">${isEs() ? `${rest === 1 ? 'Queda 1 lugar' : `Quedan ${rest} lugares`} sin respuestas.` : `${rest} other place${rest === 1 ? '' : 's'} with no answers yet.`} <button class="link" data-mode="swipe">${tx('Go one by one')}</button></p>` : ''}
    </div>
    ${insights}
  </section>`;
}

// ── settings ─────────────────────────────────────────
// home-screen icons (files in icons/); the pick goes into the page's touch icon and the manifest,
// which is what a phone copies when someone adds the app
const ICON_STORE = 'trip27.icon';
const APP_ICONS = [['palm', 'Palm', 'Palmera'], ['plane', 'Plane', 'Avión'], ['pin', 'Pin', 'Pin'], ['suitcase', 'Suitcase', 'Valija']];
const appIcon = () => { const k = localStorage.getItem(ICON_STORE); return APP_ICONS.some(([x]) => x === k) ? k : 'palm'; };
// the painted icons, with their one accent (the pin, the plane's tips, the suitcase, the boat's sail) in the app colour
const FAV_CODE = { teal: 't', red: 'c', green: 'b', purple: 'i' };
const iconFile = (k) => k + (FAV_CODE[FAV] || 't');
// the other colours' icons are fetched once Settings is open, so changing colour never shows an empty tile
let iconsWarm = false;
const warmIcons = () => { if (iconsWarm) return; iconsWarm = true; for (const [k] of APP_ICONS) for (const f of Object.values(FAV_CODE)) new Image().src = `icons/${k}${f}-180.png?v=17`; };
function applyIcon() {
  const k = iconFile(appIcon());
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', `icons/${k}-180.png?v=17`);
  document.querySelector('link[rel="icon"]')?.setAttribute('href', `icons/${k}-192.png?v=17`);
  if (S.key) document.querySelector('link[rel="manifest"]')?.setAttribute('href', `app.webmanifest?k=${S.key}&i=${k}`);
}
function iconCard() {
  const es = isEs(), cur = appIcon(); warmIcons();
  return `<div class="card"><h2>${icon('grid', 19)} ${es ? 'Ícono de la app' : 'App icon'}</h2>
    <div class="aicons" role="group" aria-label="${es ? 'Ícono de la app' : 'App icon'}">${APP_ICONS.map(([k, en, sp]) => `<button class="aicon" data-appicon="${k}" aria-pressed="${cur === k}"><img src="icons/${iconFile(k)}-180.png?v=17" alt="" width="60" height="60" loading="lazy"><span>${es ? sp : en}</span></button>`).join('')}</div>
    <p class="hint">${standalone()
      ? (es ? 'Para cambiar el ícono que ya está en tu pantalla, bórralo y vuelve a agregarlo desde el navegador.' : 'To change the icon already on your home screen, remove it and add it again from the browser.')
      : (es ? 'Elígelo antes de agregar la app a tu pantalla de inicio.' : 'Pick one before you add the app to your home screen.')}</p></div>`;
}
function homeCard() {
  const es = isEs(), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const steps = ios
    ? (es ? ['Toca Compartir abajo en Safari', 'Elige “Agregar a inicio” (o “Añadir a pantalla de inicio”)', 'Toca Agregar'] : ['Tap Share at the bottom of Safari', 'Choose “Add to Home Screen”', 'Tap Add'])
    : (es ? ['Abre el menú ⋮ del navegador', 'Elige “Agregar a la pantalla principal” o “Instalar”', 'Confirma'] : ['Open the browser menu ⋮', 'Choose “Add to Home screen” or “Install”', 'Confirm']);
  return `<div class="card"><h2>${icon('share', 19)} ${es ? 'Tenlo en tu pantalla de inicio' : 'Put it on your home screen'}</h2>
    <ol class="steps">${steps.map((t) => `<li>${t}</li>`).join('')}</ol>
    <p class="hint">${es ? 'Se abre directo con tu familia y se actualiza solo. No hace falta volver a agregarlo.' : 'It opens straight to your household and updates itself. You never need to add it again.'}</p></div>`;
}
// Photo credits live here, at the bottom of Settings, rather than on every photo.
function creditsCard() {
  const rows = opts().map((o) => [o.name, [...new Set((o.photos || []).map((p) => p.by).filter(Boolean))].join(', ')]).filter((r) => r[1]).sort((a, b) => a[0].localeCompare(b[0]));
  if (!rows.length) return '';
  return `<details class="card credits"><summary>${tx('Photo credits')}</summary><p class="hint">${isEs() ? 'Las fotos pertenecen a sus autores y se muestran solo para planear este viaje.' : 'Photos belong to their owners and are shown only to plan this trip.'}</p><ul>${rows.map(([n, by]) => `<li><b>${esc(n)}</b><span>${esc(by)}</span></li>`).join('')}</ul></details>`;
}
function settingsView() {
  const opt = (l, label, sub) => `<button class="lang" data-lang="${l}" aria-pressed="${LANG === l}"><span><b>${label}</b><small>${sub}</small></span>${LANG === l ? icon('check', 20, 2.4) : ''}</button>`;
  return `<section class="settings">
    <div class="card"><h2>${icon('lang', 19)} ${tx('Language')}</h2>
      <div class="langs" role="group" aria-label="${tx('Language')}">${opt('en', 'English', 'Places and buttons in English')}${opt('es', 'Español', 'Lugares y botones en español')}</div>
      <p class="hint">${isEs() ? 'Solo cambia en este dispositivo. Cada familia elige el suyo.' : 'This only changes this device. Each household picks its own.'}</p></div>
    <div class="card"><h2>${icon('heart', 19)} ${tx('App color')}</h2>
      <div class="favs" role="group" aria-label="${tx('App color')}">${FAVS.map((c) => `<button class="fav" data-fav="${c}" aria-pressed="${FAV === c}"><i data-c="${c}">${icon('heart', 18, 2)}</i><span>${FAV_NAMES[c][isEs() ? 1 : 0]}</span></button>`).join('')}</div>
      <p class="hint">${isEs() ? 'Colorea los botones, los detalles y el corazón de “Me gusta”. Solo cambia en este dispositivo.' : 'Colors the buttons, the highlights and the “Like it” heart. This only changes this device.'}</p></div>
    ${iconCard()}
    ${standalone() ? '' : homeCard()}
    <div class="card"><h2>${icon('users', 19)} ${pair(me())}</h2>
      <p class="hint">${isEs() ? 'Lo que respondas aquí cuenta para toda tu familia.' : 'What you answer here counts for your whole household.'}</p>
      ${isHost() ? `<button class="btn" data-invite>${icon('link', 17)} ${tx('Links for everyone')}</button>` : ''}</div>
    ${creditsCard()}
  </section>`;
}

// ── filters sheet ────────────────────────────────────
const upTo = (k) => `${isEs() ? 'Hasta' : 'Up to'} $${k}k`;
function filtersSheet(keep) {
  const d = $('#filters'), f = S.f, host = isHost(), y = keep ? d.scrollTop : 0;
  const chip = (on, attr, label) => `<button class="chip" ${attr} aria-pressed="${on}">${label}</button>`;
  const prices = opts().filter((o) => o.price).map((o) => top(o.price.w));
  const lo = prices.length ? Math.floor(Math.min(...prices) / 10) * 10 : 0, hi = prices.length ? Math.ceil(Math.max(...prices) / 10) * 10 : 0;
  const n = visible().length;
  d.innerHTML = `<div class="grab" aria-hidden="true"></div>
    <div class="fh"><h2 id="filters-h">${tx('Filters')}</h2><button class="iconbtn" data-close aria-label="${tx('Close')}">${icon('x', 20, 2)}</button></div>
    <h3>${tx('Where')}</h3><div class="chips sel">${WHERE.map((w) => chip(f.where.includes(w), `data-where="${esc(w)}"`, `${icon('pin', 17, 2)}<span>${isEs() ? WHERE_ES[w] : esc(w)}</span>`)).join('')}</div>
    <h3>${tx('Kind of place')}</h3><div class="chips sel">${KINDS.map(([k, l]) => chip(f.kind.includes(k), `data-kind="${k}"`, `${icon(KIND_ICON[k], 17, 2)}<span>${tx(l)}</span>`)).join('')}</div>
    <h3>${tx('Must have')}</h3><div class="chips sel">${[...TAGS, ...TRAVEL].map(([t, l]) => chip(f.tags.includes(t), `data-tag="${t}"`, `${icon(FILTER_TAG_ICON[t], 17, 2)}<span>${tx(l)}</span>`)).join('')}</div>
    <h3>${tx('Type of stay')}</h3><div class="chips sel c2">${STAYS.map(([k, l]) => chip(f.stay === k, `data-stay="${k}"`, `${icon(STAY_ICON[k], 17, 2)}<span>${tx(l)}</span>`)).join('')}</div>
    <h3>${tx('Show')}</h3><div class="chips sel c2">${SHOW.map(([k, l]) => chip(f.show === k, `data-show="${k}"`, `${icon(SHOW_ICON[k], 17, 2)}<span>${tx(l)}</span>`)).join('')}</div>
    ${host ? `<div class="fhost"><p class="fhl">${onlyYou()}</p>
      <button class="fsw" role="switch" aria-checked="${!!f.avail}" data-avail><span><b>${tx('Hide closed or not bookable')}</b><small>${isEs() ? `${opts().filter(unavailable).length} lugares para ${seasonName(season())}` : `${opts().filter(unavailable).length} places for ${seasonName(season())}`}</small></span><i aria-hidden="true"></i></button>` : ''}
    ${host && hi ? `<h3 class="hosth">${tx('Price with flights')}</h3>
      <div class="range"><input type="range" min="${lo}" max="${hi}" step="5" value="${f.max || hi}" style="--v:${((f.max || hi) - lo) / ((hi - lo) || 1)}" data-max aria-label="${tx('Highest price')}"><output>${f.max && f.max < hi ? upTo(f.max) : tx('Any price')}</output></div>` : ''}${host ? '</div>' : ''}
    <div class="fa"><button class="btn" data-clear ${activeCount() ? '' : 'disabled'}>${tx('Clear')}</button><button class="btn go" data-close>${n ? `${isEs() ? 'Ver' : 'Show'} ${n}` : tx('None match')}</button></div>`;
  if (!d.open || d.leaving) { d.showModal(); d.focus({ preventScroll: true }); }
  d.scrollTop = y;
}
$('#filters').addEventListener('input', (e) => {
  const r = e.target.closest('[data-max]'); if (!r) return;
  r.style.setProperty('--v', (r.value - r.min) / ((r.max - r.min) || 1)); // the filled part of the track
  r.nextElementSibling.textContent = +r.value < +r.max ? upTo(r.value) : tx('Any price');
});
$('#filters').addEventListener('change', (e) => {
  const r = e.target.closest('[data-max]'); if (!r) return;
  setFilter((f) => { f.max = +r.value < +r.max ? +r.value : 0; });
});

// ── links (host) ─────────────────────────────────────
function invite() {
  const d = document.getElementById('invite');
  const base = location.origin + location.pathname;
  d.innerHTML = `<div class="grab" aria-hidden="true"></div><h2 id="invite-h">${tx('Links for everyone')}</h2><p>${isEs() ? 'Cada familia tiene su propio enlace. Cualquiera que lo tenga puede responder por esa familia, así que manda cada uno en privado.' : 'Each household gets its own link. Anyone with a link can answer for that household, so send each one privately.'}</p><ul>${hh().map((h) => `<li><span class="av sm">${ini(h)}</span><b>${pair(h)}${h.id === me().id ? (isEs() ? ' · tú' : ' · you') : ''}</b>${navigator.share ? `<button class="iconbtn" data-share="${esc(h.key)}" data-who="${esc(h.a)}" aria-label="${isEs() ? `Compartir el enlace de ${esc(h.a)}` : `Share ${esc(h.a)}’s link`}">${icon('share', 19)}</button>` : ''}<button class="iconbtn" data-copy="${esc(h.key)}" aria-label="${isEs() ? `Copiar el enlace de ${esc(h.a)}` : `Copy ${esc(h.a)}’s link`}">${icon('copy', 19)}</button></li>`).join('')}</ul><button class="btn go wide" data-close>${tx('Done')}</button>`;
  d.onclick = async (e) => {
    if (e.target === d) return d.close(); // tap outside
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close !== undefined) return d.close();
    const url = `${base}#k=${b.dataset.copy || b.dataset.share}`;
    if (b.dataset.share) { try { await navigator.share({ title: 'YOLO27', text: isEs() ? `${b.dataset.who}, estos son los sitios a los que podríamos ir el próximo verano.` : `${b.dataset.who}, here’s where we might go next summer.`, url }); } catch { /* cancelled */ } return; }
    try { await navigator.clipboard.writeText(url); b.innerHTML = icon('check', 19, 2.4); b.classList.add('copied'); setTimeout(() => { b.innerHTML = icon('copy', 19); b.classList.remove('copied'); }, 1600); }
    catch { prompt(tx('Copy this link'), url); }
  };
  { d.showModal(); d.focus({ preventScroll: true }); }
}


// ── this or that ─────────────────────────────────────
// After answering, a household narrows its likes to one: two places at a time, pick one, the other is out.
// It is a seeded knockout over the 32 strongest likes (favourites first, then what the others like too), so it
// takes at most 31 picks. Where each place got to is saved, and everyone's results add up to the group's finalists.
const DUEL_STORE = 'trip27.duel', DUEL_MAX = 32;
// The host can play any time; everyone else once they have answered every place, so they pick from all they like.
const DUEL_ON = () => isHost() || !leftAll();
const loadTops = async () => { try { S.tops = await rpc('trip27_tops', { p_key: S.key }); } catch { S.tops = S.tops || {}; } };
const duelPool = () => { const i = (o) => opts().indexOf(o);
  return opts().filter((o) => likes(myVote(o.id)) && !(isHost() && S.f.avail && unavailable(o))).sort((a, b) => (myVote(b.id) === 'love') - (myVote(a.id) === 'love') || score(b) - score(a) || i(a) - i(b)).slice(0, DUEL_MAX).map((o) => o.id); };
const duelLoad = () => { try { const d = JSON.parse(localStorage.getItem(DUEL_STORE)); return d && d.k === S.key && d.ids.concat(d.next, ...d.out).every(byId) ? d : null; } catch { return null; } };
const duelSave = (d) => { try { d ? localStorage.setItem(DUEL_STORE, JSON.stringify(d)) : localStorage.removeItem(DUEL_STORE); } catch { /* private mode */ } };
// this round's pairs: the top seed sits out when the count is odd, then best meets worst
const duelPairs = (d) => { const a = d.ids.slice(d.ids.length % 2), m = a.length; return Array.from({ length: m / 2 }, (_, k) => [a[k], a[m - 1 - k]]); };
const duelRound = (m) => (isEs() ? (m <= 2 ? 'Final' : m <= 4 ? 'Semifinal' : m <= 8 ? 'Cuartos de final' : `Ronda de ${m}`) : (m <= 2 ? 'Final' : m <= 4 ? 'Semifinal' : m <= 8 ? 'Quarterfinal' : `Round of ${m}`));
const duelRank = (d) => [d.ids[0], ...[...d.out].reverse().flat()];
const TOP_PTS = (n) => (n === 0 ? 10 : n === 1 ? 7 : n < 4 ? 5 : n < 8 ? 3 : 1);
// everyone's results added up: the group's finalists
function finalists() {
  const pts = new Map(), who = new Map();
  for (const h of hh()) (S.tops?.[h.id]?.top || []).slice(0, 16).forEach((id, n) => { if (!byId(id)) return; pts.set(id, (pts.get(id) || 0) + TOP_PTS(n)); if (n < 8) who.set(id, [...(who.get(id) || []), h]); });
  return [...pts].sort((a, b) => b[1] - a[1] || score(byId(b[0])) - score(byId(a[0]))).slice(0, 10).map(([id]) => ({ o: byId(id), who: who.get(id) || [] }));
}
// Every photo the game can show is fetched and decoded before the first pair, and the decoded picture itself is
// the element that goes into a card, so nothing ever loads or blinks in mid-game.
const duelSeen = new Map();
const duelImg = (u) => { if (!duelSeen.has(u)) { const im = new Image(); im.alt = ''; im.draggable = false; im.src = u; const e = { im, ok: false }; e.ready = (im.decode ? im.decode() : new Promise((r) => { im.onload = im.onerror = r; })).then(() => { e.ok = true; }, () => { e.ok = im.complete && im.naturalWidth > 0; }); duelSeen.set(u, e); } return duelSeen.get(u).ready; };
const duelPic = (u) => { const e = duelSeen.get(u); if (e?.ok) return e.im; const im = new Image(); im.alt = ''; im.src = u; return im; };
const duelLead = (id) => { const p = pics(byId(id))[0]; return p.m || p.src; };
const duelWait = (ms) => new Promise((r) => setTimeout(r, ms));
const DEASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
let duelBusy = false, duelRun = 0;

async function duelStart(fresh) {
  let d = fresh ? null : duelLoad();
  if (!d) { const ids = duelPool(); if (ids.length < 2) return toast(isEs() ? 'Necesitas al menos dos lugares que te gusten.' : 'You need at least two places you like.'); d = { k: S.key, ids, next: [], out: [], i: 0, r: 0, n0: ids.length, seed: ids }; duelSave(d); }
  S.duel = d; duelBusy = false; const run = ++duelRun;
  const dlg = $('#duel'), es = isEs(); $('#takeoff').close();
  dlg.innerHTML = `<div class="dw"><header class="dh"><div class="dhl"><b class="dround"></b><span class="dcount"></span></div><button class="dundo" data-duelback hidden aria-label="${es ? 'Deshacer' : 'Undo'}">${icon('undo', 16, 2.2)}<span>${es ? 'Deshacer' : 'Undo'}</span></button><button class="dx" data-close aria-label="${es ? 'Cerrar' : 'Close'}">${icon('x', 20, 2.2)}</button></header>
    <div class="dprog"><i></i></div><div class="dstage"></div>
    <footer class="dtray"><p class="dhint">${es ? 'Elige el que prefieras' : 'Pick the one you’d rather'}</p><small>${es ? 'Siguen' : 'Through'}</small><div class="dthumbs"></div></footer></div>`;
  if (!dlg.open || dlg.leaving) dlg.showModal();
  // load everything first, with the places filling in as they arrive
  const all = [...new Set([...d.seed])], stage = $('.dstage', dlg);
  stage.innerHTML = `<div class="dload"><h2 id="duel-h">${es ? 'Esto o aquello' : 'This or that'}</h2><p>${es ? `Preparando tus ${d.n0} favoritos` : `Getting your ${d.n0} ready`}</p><div class="dgrid">${all.map((id) => `<i data-g="${esc(id)}"></i>`).join('')}</div></div>`;
  $('.dw', dlg).classList.add('pre');
  let got = 0; const bar = $('.dprog i', dlg);
  await Promise.race([Promise.all(all.map((id) => Promise.all([duelImg(duelLead(id)), duelImg(thumb(byId(id)))]).then(() => {
    if (run !== duelRun) return; got++; bar.style.transform = `scaleX(${(got / all.length).toFixed(3)})`;
    const cell = stage.querySelector(`[data-g="${CSS.escape(id)}"]`); if (cell) { cell.append(duelPic(thumb(byId(id))).cloneNode()); cell.classList.add('ok'); }
  }))), duelWait(12000)]);
  if (run !== duelRun || !dlg.open) return;
  await duelWait(REDUCED.matches ? 0 : 380);
  if (run !== duelRun) return;
  $('.dw', dlg).classList.remove('pre'); bar.style.transition = 'none'; duelHead(); void bar.offsetWidth; bar.style.transition = '';
  duelTray();
  if (d.ids.length === 1) return duelDone();
  await duelTitle(run); if (run !== duelRun) return;
  duelPair(true);
}
// round, count, progress and undo
function duelHead() {
  const d = S.duel, dlg = $('#duel'), es = isEs(); if (!d || !$('.dround', dlg)) return;
  const over = d.ids.length === 1, pairs = over ? [] : duelPairs(d), total = d.n0 - 1, made = total - (d.ids.length - 1 - d.i);
  $('.dround', dlg).textContent = over ? (es ? 'Listo' : 'Done') : duelRound(d.ids.length);
  $('.dcount', dlg).textContent = over ? '' : `${Math.min(d.i + 1, pairs.length)} ${es ? 'de' : 'of'} ${pairs.length}`;
  $('.dprog i', dlg).style.transform = `scaleX(${(over ? 1 : made / total).toFixed(3)})`;
  $('.dundo', dlg).hidden = over || !d.hist?.length;
}
// the tray: who is through to the next round so far
const duelThrough = (d) => [...(d.ids.length % 2 ? [d.ids[0]] : []), ...d.next];
function duelTray(skip) {
  const d = S.duel, box = $('#duel .dthumbs'); if (!box) return;
  const need = duelPairs(d).length + (d.ids.length % 2), ids = duelThrough(d);
  box.replaceChildren(...Array.from({ length: Math.max(need, ids.length) }, (_, n) => { const s = document.createElement('span'); s.className = 'dth'; const id = ids[n]; if (id) { s.dataset.id = id; if (id !== skip) { s.append(duelPic(thumb(byId(id))).cloneNode()); s.classList.add('in'); } } return s; }));
}
// between rounds: the round's name and who is still in
async function duelTitle(run) {
  const d = S.duel, stage = $('#duel .dstage'), es = isEs(), n = d.ids.length;
  // straight after loading, the places are already laid out: only the words change
  const ld = stage.querySelector('.dload');
  if (ld && ld.querySelectorAll('.dgrid i').length === n) { const tx2 = [ld.querySelector('h2'), ld.querySelector('p')]; if (!REDUCED.matches) { tx2.forEach((t) => t.classList.add('swap')); await duelWait(170); }
    tx2[0].textContent = duelRound(n); tx2[1].textContent = es ? `Quedan ${n} lugares` : `${n} places left`; tx2.forEach((t) => t.classList.remove('swap'));
    return Promise.race([duelWait(REDUCED.matches ? 600 : 1150), new Promise((r) => ld.addEventListener('pointerdown', r, { once: true }))]); }
  const el = document.createElement('div'); el.className = 'dtitle';
  el.innerHTML = `<b>${duelRound(n)}</b><span>${es ? `Quedan ${n} lugares` : `${n} places left`}</span><div class="dgrid sm">${d.ids.map(() => '<i class="ok"></i>').join('')}</div>`;
  el.querySelectorAll('.dgrid i').forEach((c, k) => { c.append(duelPic(thumb(byId(d.ids[k]))).cloneNode()); c.style.setProperty('--k', k); });
  const old = stage.firstElementChild; stage.append(el);
  if (old) { old.classList.add('bye'); setTimeout(() => old.remove(), 220); }
  if (REDUCED.matches) return duelWait(700);
  await Promise.race([duelWait(1250), new Promise((r) => el.addEventListener('pointerdown', r, { once: true }))]);
}
function duelCard(o, side) {
  const ys = yesFrom(o), t = tripMins(o), host = isHost(), n = Math.min(5, pics(o).length);
  const el = document.createElement('div'); el.className = 'dc'; el.dataset.side = side; el.dataset.id = o.id;
  el.innerHTML = `<button class="dpick" data-duelpick="${esc(o.id)}" aria-label="${isEs() ? 'Elegir' : 'Choose'} ${esc(o.name)}"><span class="dph"></span>
      <span class="dtx">${myVote(o.id) === 'love' ? `<span class="dfav">${icon('star', 13, 2.4)} ${tx('Favorite')}</span>` : ''}<b>${esc(o.name)}</b><span class="dwh">${esc(where(o))}</span>
        <span class="dmeta">${t ? `<span>${icon('plane', 13, 2.2)} ${wayMins(t)}</span>` : ''}${ys.length ? `<span class="faces">${ys.map((h) => `<span class="face ${vote(h.id, o.id)}">${ini(h)}</span>`).join('')}</span>` : ''}${host && o.price ? `<span class="dpr">${icon('lock', 12, 2)} <span>${o.price.closed ? tx('Closed') : o.price.unknown ? (isEs() ? 'Sin precio' : 'No price') : priceTag(o.price)}</span></span>` : ''}</span></span>
      <span class="dchk" aria-hidden="true">${icon('check', 26, 2.6)}</span></button>
    ${n > 1 ? `<span class="dbars" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}<kbd class="dkey" aria-hidden="true">${side === 'a' ? '←' : '→'}</kbd><button class="dinfo" data-open="${esc(o.id)}" aria-label="${tx('More about this place')}">${icon('plus', 20, 2.4)}</button>`;
  $('.dph', el).append(duelPic(duelLead(o.id)));
  return el;
}
// put the current pair on stage
function duelPair(first) {
  const d = S.duel, dlg = $('#duel'), stage = $('.dstage', dlg); if (!d || !stage) return;
  const [a, b] = duelPairs(d)[d.i].map(byId), el = document.createElement('div'); el.className = `dpair${REDUCED.matches ? '' : ' in'}`;
  const or = document.createElement('span'); or.className = 'dorw'; or.innerHTML = `<span class="dor" aria-hidden="true">${isEs() ? 'o' : 'or'}</span>`;
  el.append(duelCard(a, 'a'), or, duelCard(b, 'b'));
  [...stage.children].forEach((c) => { if (c.classList.contains('dpair')) c.remove(); else { c.classList.add('bye'); setTimeout(() => c.remove(), 220); } });
  stage.append(el); duelHead();
  // the other photos of the two on stage, and of the two after them, are fetched quietly for the hover flip-through
  const ps = duelPairs(d); [ps[d.i], ps[d.i + 1]].forEach((p) => p?.forEach((id) => pics(byId(id)).slice(1, 5).forEach((q) => duelImg(q.m || q.src))));
  if (first) $('.dpick', el)?.focus({ preventScroll: true });
}
async function duelPick(id) {
  const d = S.duel, dlg = $('#duel'); if (!d || duelBusy || d.ids.length < 2) return;
  const pair = duelPairs(d)[d.i]; if (!pair?.includes(id)) return;
  const lost = pair.find((x) => x !== id), run = duelRun, calm = REDUCED.matches;
  duelBusy = true;
  d.hist = [...(d.hist || []).slice(-40), JSON.stringify({ ids: d.ids, next: d.next, out: d.out, i: d.i, r: d.r || 0 })];
  d.next.push(id); (d.out[d.r || 0] = d.out[d.r || 0] || []).push(lost); d.i++;
  const roundOver = d.i >= duelPairs(d).length;
  const pairEl = $('.dpair', dlg), wc = pairEl?.querySelector(`.dc[data-id="${CSS.escape(id)}"]`), lc = pairEl?.querySelector(`.dc[data-id="${CSS.escape(lost)}"]`);
  // 1. the winner takes the stage, the other one steps out
  pairEl?.classList.add('picked'); wc?.classList.add('won'); lc?.classList.add('lost');
  duelTray(id); // its place in the tray is laid out now, and filled when the photo lands
  if (!calm) await duelWait(680); // long enough to see the choice settle
  if (run !== duelRun) return;
  // 2. its photo flies down into the tray while the next pair comes in underneath
  const slot = dlg.querySelector(`.dth[data-id="${CSS.escape(id)}"]`), im = wc?.querySelector('.dph img');
  let landed = Promise.resolve();
  if (!calm && slot && im) {
    const a = wc.getBoundingClientRect(), s = slot.getBoundingClientRect(), fly = document.createElement('span'); fly.className = 'dfly';
    Object.assign(fly.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` }); fly.append(im.cloneNode()); dlg.append(fly);
    const k = s.width / Math.min(a.width, a.height), cx = s.left + s.width / 2 - (a.left + a.width / 2), cy = s.top + s.height / 2 - (a.top + a.height / 2);
    // it first becomes a circle where it stands, then travels: one continuous move, clipped, never stretched
    const side = Math.min(a.width, a.height), ix = (a.width - side) / 2, iy = (a.height - side) / 2;
    landed = fly.animate([{ transform: 'none', clipPath: 'inset(0 0 0 0 round 24px)' }, { offset: 0.38, transform: `translate(${cx * 0.12}px, ${cy * 0.12}px) scale(${1 - (1 - k) * 0.35})`, clipPath: `inset(${iy}px ${ix}px ${iy}px ${ix}px round ${side / 2}px)` }, { transform: `translate(${cx}px, ${cy}px) scale(${k})`, clipPath: `inset(${iy}px ${ix}px ${iy}px ${ix}px round ${side / 2}px)` }], { duration: 860, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' }).finished.catch(() => {});
    landed.then(() => { if (slot.isConnected && !slot.firstChild) { slot.append(duelPic(thumb(byId(id))).cloneNode()); slot.classList.add('in', 'pop'); } fly.remove(); });
    wc.classList.add('gone');
  } else if (slot && !slot.firstChild) { slot.append(duelPic(thumb(byId(id))).cloneNode()); slot.classList.add('in'); }
  // 3. what comes next
  if (roundOver) {
    const on = duelThrough(d).sort((x, y) => d.seed.indexOf(x) - d.seed.indexOf(y));
    d.out[d.r || 0].sort((x, y) => d.seed.indexOf(x) - d.seed.indexOf(y));
    d.ids = on; d.next = []; d.i = 0; d.r = (d.r || 0) + 1;
  }
  if (d.ids.length === 1) {
    const rank = duelRank(d); S.tops = { ...(S.tops || {}), [me().id]: { top: rank.slice(0, 16), pool: d.n0 } };
    rpc('trip27_top', { p_key: S.key, p_top: rank.slice(0, 16), p_pool: d.n0 }).catch(() => toast(tx('That didn’t save. Check your connection.')));
    duelSave(null); await landed; if (run !== duelRun) return; await duelWait(calm ? 0 : 160);
    duelBusy = false; duelDone(); if (S.mode === 'answers') render({ keepScroll: true });
    return;
  }
  duelSave(d);
  if (roundOver) { await landed; if (run !== duelRun) return; await duelWait(calm ? 0 : 260); duelHead(); await duelTitle(run); if (run !== duelRun) return; duelTray(); }
  if (run !== duelRun) return;
  duelPair(); duelBusy = false;
}
function duelDone() {
  const d = S.duel, dlg = $('#duel'), stage = $('.dstage', dlg), es = isEs(); if (!d || !stage) return;
  const rank = duelRank(d).map(byId).filter(Boolean), w = rank[0];
  duelHead(); $('.dw', dlg).classList.add('isover');
  const el = document.createElement('div'); el.className = 'ddone';
  el.innerHTML = `<p class="dk" id="duel-h">${es ? 'El ganador' : 'Your winner'}</p>
    <button class="dwin" data-open="${esc(w.id)}"><span class="dph"></span><span class="dwt"><b>${esc(w.name)}</b><span>${esc(where(w))}</span></span></button>
    ${rank.length > 1 ? `<p class="dk2">${es ? 'Los que llegaron más lejos' : 'The ones that got furthest'}</p><ol class="drun">${rank.slice(1, 5).map((o, n) => `<li style="--k:${n}"><button data-open="${esc(o.id)}"><i>${n + 2}</i><span class="dru"></span><span><b>${esc(o.name)}</b><small>${esc(where(o))}</small></span></button></li>`).join('')}</ol>` : ''}
    <p class="dnote">${es ? 'Guardado. Con los resultados de todos se arma la lista de finalistas.' : 'Saved. Everyone’s results add up to the group’s finalists.'}</p>
    <div class="dact"><button class="btn" data-duelagain>${icon('undo', 18)} ${es ? 'Jugar de nuevo' : 'Play again'}</button><button class="btn go" data-mode="answers">${es ? 'Ver las respuestas' : 'See the answers'}</button></div>`;
  $('.dph', el).append(duelPic(duelLead(w.id)));
  el.querySelectorAll('.dru').forEach((s, n) => s.append(duelPic(thumb(rank[n + 1])).cloneNode()));
  [...stage.children].forEach((c) => c.remove()); stage.append(el);
}
async function duelBack() {
  const d = S.duel, h = !duelBusy && d?.hist?.pop(); if (!h) return;
  Object.assign(d, JSON.parse(h)); duelSave(d); duelTray(); duelPair();
}
// moving the pointer across a card flips through its photos; they are layered over the lead photo, never swapped into it
$('#duel').addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const c = e.target.closest?.('.dpair:not(.picked) .dc'); if (!c) return;
  const o = byId(c.dataset.id), ps = pics(o).slice(0, 5); if (ps.length < 2) return;
  const r = c.getBoundingClientRect(), n = Math.max(0, Math.min(ps.length - 1, Math.floor((e.clientX - r.left) / r.width * ps.length)));
  if (c.dataset.n === String(n)) return; c.dataset.n = n;
  c.querySelectorAll('.dbars i').forEach((b, k) => b.classList.toggle('on', k === n));
  const ph = c.querySelector('.dph'), u = ps[n].m || ps[n].src;
  duelImg(u).then(() => { if (c.dataset.n !== String(n) || !c.isConnected) return;
    ph.querySelectorAll('.dalt').forEach((x) => { x.classList.remove('on'); setTimeout(() => x.remove(), 260); });
    if (!n) return; const im = duelPic(u).cloneNode(); im.className = 'dalt'; ph.append(im); void im.offsetWidth; im.classList.add('on'); });
});
$('#duel').addEventListener('pointerout', (e) => { const c = e.target.closest?.('.dc'); if (!c || c.contains(e.relatedTarget)) return; c.dataset.n = 0;
  c.querySelectorAll('.dbars i').forEach((b, k) => b.classList.toggle('on', !k)); c.querySelectorAll('.dalt').forEach((x) => { x.classList.remove('on'); setTimeout(() => x.remove(), 260); }); });
// Swiping moves the line between the two: up lets the lower one take over, down the upper one (left and right when
// they sit side by side). The cards follow the finger; past a third of the way, letting go makes the choice.
{ let g = null, swiped = 0;
  const dlg = $('#duel');
  const reset = (p) => { p.classList.remove('drag'); p.querySelectorAll('.dc').forEach((c) => { c.style.flexGrow = ''; c.classList.remove('lead', 'trail'); }); };
  const end = (e) => { if (!g || (e && e.pointerId !== g.id)) return; const { p, d, t0, drag, len } = g; g = null; if (!drag) return;
    const v = Math.abs(d) / Math.max(1, performance.now() - t0), go = Math.abs(d) > len * 0.3 || (v > 0.5 && Math.abs(d) > 30), win = p.querySelector(`.dc[data-side="${d < 0 ? 'b' : 'a'}"]`);
    swiped = performance.now(); reset(p);
    if (go && win) duelPick(win.dataset.id); };
  dlg.addEventListener('pointerdown', (e) => { const p = e.target.closest?.('.dpair:not(.picked)'); if (!p || duelBusy || e.target.closest('.dinfo') || (e.pointerType === 'mouse' && e.button)) return;
    const wide = matchMedia('(min-width: 760px)').matches, r = p.getBoundingClientRect(); g = { id: e.pointerId, p, wide, x: e.clientX, y: e.clientY, d: 0, t0: performance.now(), drag: false, len: (wide ? r.width : r.height) / 2 }; });
  dlg.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, along = g.wide ? dx : dy, across = g.wide ? dy : dx;
    if (!g.drag) { if (Math.abs(along) < 10 || Math.abs(along) < Math.abs(across) * 1.2) return; g.drag = true; g.p.classList.add('drag'); try { g.p.setPointerCapture(e.pointerId); } catch { /* gone */ } }
    g.d = along; const t = Math.max(-0.92, Math.min(0.92, along / g.len)), a = g.p.querySelector('.dc[data-side="a"]'), b = g.p.querySelector('.dc[data-side="b"]');
    a.style.flexGrow = (1 + t).toFixed(3); b.style.flexGrow = (1 - t).toFixed(3);
    const past = Math.abs(along) > g.len * 0.3; a.classList.toggle('lead', past && t > 0); b.classList.toggle('lead', past && t < 0); a.classList.toggle('trail', t < -0.08); b.classList.toggle('trail', t > 0.08); });
  dlg.addEventListener('pointerup', end); dlg.addEventListener('pointercancel', () => { if (g) { reset(g.p); g = null; } });
  // the tap that ends a swipe is not also a choice
  dlg.addEventListener('click', (e) => { if (performance.now() - swiped < 350) { e.stopPropagation(); e.preventDefault(); } }, true); }
$('#duel').addEventListener('close', () => { duelRun++; duelBusy = false; });
addEventListener('keydown', (e) => { const dlg = $('#duel'); if (!dlg.open || $('#detail').open || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const b = dlg.querySelector(`.dpair:not(.picked) .dc[data-side="${e.key === 'ArrowLeft' ? 'a' : 'b'}"] [data-duelpick]`); if (b) { e.preventDefault(); duelPick(b.dataset.duelpick); } }
  else if (e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); duelBack(); } });
// the Answers cards: your own this-or-that, and the group's finalists
function duelCards() {
  if (!DUEL_ON()) return { own: '', group: '' };
  const mine = S.tops?.[me().id], w = mine && byId(mine.top[0]), pool = duelPool().length, going = duelLoad(), es = isEs();
  const own = `<div class="card c-duel"><h2>${es ? 'Esto o aquello' : 'This or that'}</h2>${w ? `<button class="dmine" data-open="${esc(w.id)}"><img src="${esc(thumb(w))}" alt="" loading="lazy"><span><small>${es ? 'Tu ganador' : 'Your winner'}</small><b>${esc(w.name)}</b></span></button><button class="btn sm" data-duel="new">${icon('undo', 16)} ${es ? 'Jugar de nuevo' : 'Play again'}</button>`
    : pool < 2 ? `<p class="hint">${es ? 'Cuando te gusten al menos dos lugares, aquí podrás elegir un ganador, de dos en dos.' : 'Once you like at least two places, you can pick a winner here, two at a time.'}</p>`
    : `<p class="hint">${es ? `Reduce tus ${pool} favoritos a uno: te mostramos dos y eliges.` : `Narrow your top ${pool} likes down to one: we show two, you pick.`}</p><button class="btn go" data-duel>${going ? (es ? 'Continuar' : 'Carry on') : (es ? 'Empezar' : 'Start')}</button>`}</div>`;
  const fin = finalists(), done = hh().filter((h) => S.tops?.[h.id]?.top?.length).length;
  const group = fin.length ? `<div class="card c-fin"><h2>${es ? 'Finalistas del grupo' : 'The group’s finalists'}</h2><p class="hint">${es ? `Según el esto o aquello de ${done} de ${hh().length} familias.` : `From the this-or-that of ${done} of ${hh().length} households.`}</p><ol class="fin">${fin.map(({ o, who }, n) => `<li><button data-open="${esc(o.id)}"><i>${n + 1}</i><img src="${esc(thumb(o))}" alt="" loading="lazy"><span><b>${esc(o.name)}</b><small>${esc(o.island)}${isHost() && o.price ? ` · ${priceTag(o.price)}` : ''}</small></span><span class="faces">${who.map((h) => `<span class="face yes" data-tip="${pair(h)}">${ini(h)}</span>`).join('')}</span></button></li>`).join('')}</ol></div>` : '';
  return { own, group };
}

// ── events ───────────────────────────────────────────
const saved = (v) => { if (v === 'yes') toast(tx('Saved. Everyone can see you like it.'), 'check'); if (v === 'love') toast(tx('A favorite. Everyone can see you love it.'), 'check'); };
// small celebrations: a like pops its heart; a love, or the vote that gets every family on board,
// sends a few sparks out of it. The one that gets everyone on board also gets its own message.
function cheer(oid, v) {
  const o = byId(oid);
  if (!o || !likes(v)) return saved(v);
  const all = hh().length > 1 && yesFrom(o).length === hh().length, id = CSS.escape(oid);
  for (const b of document.querySelectorAll(`[data-oid="${id}"][data-vote="${v}"][aria-pressed="true"], [data-actmore="${id}"][aria-pressed="true"], .like.on[data-like="${id}"]`)) {
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if ((v === 'love' || all) && !REDUCED.matches) spark(b, v);
  }
  if (!all) return saved(v);
  toast(isEs() ? `A todos les gusta ${o.name}.` : `Everyone’s in on ${o.name}.`, 'star');
}
function spark(b, v) {
  const ic = b.querySelector('.i'), br = b.getBoundingClientRect(), ir = (ic || b).getBoundingClientRect();
  const s = document.createElement('i'); s.className = `spark ${v}`; s.setAttribute('aria-hidden', 'true');
  s.style.left = `${ir.left - br.left + ir.width / 2}px`; s.style.top = `${ir.top - br.top + ir.height / 2}px`;
  s.innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="--a:${i * 45 + 22}deg"></i>`).join('');
  b.append(s); setTimeout(() => s.remove(), 700);
}
// The first time a view is shown, its cards and rows fade up one after another. Barely there, and only for what is on screen;
// everything is already in place underneath, so nothing waits on it and a hidden tab just skips it.
const ARRIVED = new Set();
// Phones, on a tab change: the page's own colour covers the new screen and clears. One flat layer over it, never the
// cards themselves (see arrive, below, for why).
function unveil() {
  if (FINE.matches || REDUCED.matches) return;
  const v = document.createElement('div'); v.className = 'veil'; v.setAttribute('aria-hidden', 'true'); app.append(v);
  v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }).finished.catch(() => {}).then(() => v.remove());
}
function arrive(again) { // `again`: the content just changed under a filter, so what is now on screen eases in
  // Phones skip this. Animating a card makes the browser hold its whole photo strip (twenty photos wide) as one
  // layer, and two dozen of those at once ran iPhones out of memory: Safari reloaded the page until it gave up.
  if (!FINE.matches) return;
  if (!again && ARRIVED.has(S.mode)) return; // once a view has come in, it is in: coming back to it does not replay
  ARRIVED.add(S.mode);
  if (REDUCED.matches || document.hidden) return;
  const vh = innerHeight, seen = [];
  for (const el of document.querySelectorAll(again ? '.xc, .answers .list li, .mini li, .deck .card.top' : '.xc, .answers .card, .answers .list li, .settings .card')) {
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < vh && r.width) seen.push([el, r]);
    if (seen.length >= 24) break;
  }
  seen.sort((x, y) => (x[1].top - y[1].top) || (x[1].left - y[1].left));
  seen.forEach(([el], i) => el.animate(again ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: again ? 340 : 460, delay: Math.min(i, 14) * (again ? 16 : 26), easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }));
}
const go = (mode) => { document.getElementById('toast').hidden = true; S.mode = mode; localStorage.setItem(MODE_STORE, mode); if (mode === 'swipe') resetDeck();
  // The pill behind the current tab slides over from the old tab. It is animated by hand (not as a page
  // transition) so nothing on the page is ever held up while it moves, and a second click mid-slide just redirects it.
  const from = document.querySelector('.tabpill')?.getBoundingClientRect();
  const tint = {}; document.querySelectorAll('.tab').forEach((t) => { tint[t.dataset.mode] = getComputedStyle(t).color; });
  render(); scrollTo(0, 0);
  const pill = document.querySelector('.tabpill'), to = pill?.getBoundingClientRect();
  if (from?.width && to?.width && !REDUCED.matches) pill.animate([{ transform: `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  // The tabs are drawn afresh, so their colours ease from what was on screen, and the new one rises from where the finger pressed it.
  document.querySelectorAll('.tab').forEach((t) => {
    const was = tint[t.dataset.mode], now = getComputedStyle(t).color;
    if (was && was !== now) t.animate([{ color: was }, { color: now }], { duration: 240, easing: 'ease' });
    if (t.getAttribute('aria-current') === 'page' && !REDUCED.matches) t.animate([{ transform: 'translateY(3px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  });
  unveil();
  arrive();
};
document.addEventListener('touchstart', () => {}, { passive: true }); // Safari on iPhone shows :active presses only when something listens for touches
document.addEventListener('click', async (e) => {
  if (e.target.closest('#invite')) return;
  const dlg = e.target.closest('dialog');
  if (dlg && e.target === dlg) return dlg.close(); // tap on the backdrop
  const t = e.target.closest('button, [data-sel], [data-open]');
  // in the photo viewer a dimmed neighbour takes you to it, and the dark around the photos closes the viewer
  const side = !t && e.target.closest('#photos .lb figure:not(.cur)');
  if (side) { const g = side.parentElement; return galGo(g, [...g.children].indexOf(side) - galAt(g)); }
  if (!t && e.target.closest('#photos') && !e.target.closest('figure')) return $('#photos').close();
  // on a phone, a place's own photo opens all of them
  const hero = !t && !DESK.matches && e.target.closest('#detail .galw.hero');
  if (hero) return openPhotos(hero.dataset.gid, galAt(hero.querySelector('.gal')));
  // a card's photo opens the place, like its title does
  const pic = !t && !S.dragging && e.target.closest('.xc:not(.shut) .galw')?.closest('[data-card]');
  if (pic) return S.mode === 'map' && DESK.matches ? openPane(pic.dataset.card) : openDetail(pic.dataset.card);
  if (!t || S.dragging || t.disabled) return;
  const ds = t.dataset;
  if (ds.aboutmore !== undefined) { const open = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', open); easeHeight(t.previousElementSibling, (el) => el.classList.toggle('clamp', !open), !open && ((el) => el.classList.remove('clamp'))); return; }
  if (ds.pmcr !== undefined) return creditsOpen(t.closest('.pmcr'), !t.closest('.pmcr').classList.contains('on'));
  if (ds.pmtoggle !== undefined) { const w = t.closest('.pmap'); return miniOpen(w, !w.classList.contains('open')); }
  if (ds.pmz) { mini.map?.easeTo({ zoom: mini.map.getZoom() + Number(ds.pmz), duration: REDUCED.matches ? 0 : 260 }); return; }
  if (ds.minimore !== undefined) { const open = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', open); easeHeight(t.previousElementSibling, (el) => el.classList.toggle('open', open), !open && ((el) => el.classList.add('open'))); return; }
  if (ds.way) { // the pill slides to the new origin and the pass swaps underneath it
    const w = t.closest('.way'), o = byId(w.dataset.wayof);
    if (!o || t.getAttribute('aria-pressed') === 'true') return;
    const next = document.createElement('div'); next.innerHTML = wayThere(localize(o), ds.way);
    const seg = w.querySelector('.wseg'), btns = [...seg.querySelectorAll('button')];
    btns.forEach((b) => b.setAttribute('aria-pressed', b === t));
    seg.style.setProperty('--i', btns.indexOf(t));
    const body = w.querySelector('.wbody'); body.innerHTML = next.querySelector('.wbody').innerHTML;
    if (!REDUCED.matches) body.animate([{ opacity: 0, transform: 'translateY(6px)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    return;
  }
  if (ds.close !== undefined || ds.closeDetail !== undefined) return t.closest('dialog')?.close();
  if (ds.mode) { $('#filters').close(); $('#detail').close(); $('#takeoff').close(); $('#duel').close(); return go(ds.mode); }
  if (ds.invite !== undefined) return invite();
  if (ds.season) { // the pill slides across to the other dates while everything re-prices underneath
    const from = t.closest('.seg')?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
    localStorage.setItem(SEASON_STORE, ds.season); S.board = shown(S.raw); listKey = ''; render({ keepScroll: true }); if (S.pane) openPane(S.pane);
    const to = document.querySelector('.seg [data-season][aria-pressed="true"]'), seg = to?.closest('.seg');
    if (from?.width && to && !REDUCED.matches) {
      const r = to.getBoundingClientRect(), s = seg.getBoundingClientRect(), pill = document.createElement('i');
      pill.className = 'segpill'; pill.style.cssText = `left:${r.left - s.left}px;top:${r.top - s.top}px;width:${r.width}px;height:${r.height}px`;
      seg.append(pill); to.classList.add('sliding');
      pill.animate([{ transform: `translateX(${from.left - r.left}px) scaleX(${from.width / r.width})` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
        .finished.catch(() => {}).then(() => { pill.remove(); to.classList.remove('sliding'); });
    }
    return;
  }
  if (ds.shareplace) return sharePlace(ds.shareplace, t);
  if (ds.pdf) return pdfSheet(ds.pdf);
  if (ds.lang) return setLang(ds.lang);
  if (ds.fav) return setFav(ds.fav);
  if (ds.appicon) { localStorage.setItem(ICON_STORE, ds.appicon); applyIcon(); return render({ keepScroll: true }); }
  if (ds.filters !== undefined) return filtersSheet();
  if (ds.clear !== undefined) return setFilter((f) => Object.assign(f, { ...F0, sort: f.sort }));
  if (ds.stay) return setFilter((f) => { f.stay = f.stay === ds.stay ? '' : ds.stay; });
  if (ds.kind) return setFilter((f) => { f.kind = toggle(f.kind, ds.kind); });
  if (ds.where) return setFilter((f) => { f.where = toggle(f.where, ds.where); });
  if (ds.tag) return setFilter((f) => { f.tags = toggle(f.tags, ds.tag); });
  if (ds.show) return setFilter((f) => { f.show = f.show === ds.show ? 'all' : ds.show; });
  if (ds.avail !== undefined) return setFilter((f) => { f.avail = !f.avail; });
  if (ds.gal) { galGo(t.parentElement.querySelector('.gal'), +ds.gal); return; }
  if (ds.world !== undefined) { if (S.pane) closePane(); return fitAll(); }
  if (ds.zin !== undefined) { S.area = true; return glMap?.zoomIn(); }
  if (ds.zout !== undefined) { S.area = true; return glMap?.zoomOut(); }
  if (ds.mapretry !== undefined) { mapBox?.replaceChildren(); return mountMap(); }
  if (ds.unsel !== undefined) return closePane();
  if (ds.photo) return openPhotos(ds.oid, +ds.photo);
  if (ds.pick) { if (ds.pick === S.sel) return openDetail(ds.pick); scrollToCard(ds.pick); return; }
  if (ds.zoom !== undefined) { S.area = true; return zoomToGroup(+ds.g); }
  if (ds.sel) {
    if (DESK.matches) openPane(ds.sel);
    else { selectQuiet(ds.sel); scrollToCard(ds.sel); }
    return;
  }
  if (ds.open) return S.mode === 'map' && DESK.matches ? openPane(ds.open) : openDetail(ds.open);
  if (ds.info !== undefined) { const id = S.deckIds[S.deckAt]; if (id) openDetail(id); return; }
  if (ds.like) { const v = await setVote(ds.like, myVote(ds.like) === 'love' ? 'love' : 'yes'); render({ keepScroll: true }); cheer(ds.like, v); return; }
  if (ds.actmore) { S.actOpen = ds.actmore; await fluid(() => render({ keepScroll: true })); document.querySelector(`.act [data-vote][data-oid="${CSS.escape(ds.actmore)}"][aria-pressed="true"]`)?.focus({ preventScroll: true }); return; }
  if (ds.vote) { S.actOpen = null; const v = await setVote(ds.oid, ds.vote); await fluid(() => render({ keepScroll: true })); cheer(ds.oid, v); return; }
  if (ds.swipe) return decide(ds.swipe);
  if (ds.duel !== undefined) return duelStart(ds.duel === 'new');
  if (ds.duelagain !== undefined) return duelStart(true);
  if (ds.duelpick) return duelPick(ds.duelpick);
  if (ds.duelback !== undefined) return duelBack();
  if (ds.back !== undefined) { S.deckAt = Math.max(0, S.deckAt - 1); render(); if (!REDUCED.matches) app.querySelector('.card.top')?.animate([{ opacity: 0, transform: 'translateX(-90px) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }); return; }
  if (ds.again !== undefined) { S.deckIds = visible().map((o) => o.id); S.deckAt = 0; render(); return; }
});
document.addEventListener('change', (e) => {
  const s = e.target.closest('[data-sort]'); if (!s) return;
  setFilter((f) => { f.sort = s.value; });
});
$('#detail').addEventListener('close', () => { S.open = null; markPlace(null); });
// phone sheets close with a downward drag from the top, like a native sheet: past a quarter of
// the way, or a quick flick. Sideways swipes stay with the photos; scrolled sheets scroll first.
function dragToClose(d) {
  let x0, y0, dy = 0, on = false, known = false, trail = [];
  const reset = () => { d.style.transition = ''; d.style.transform = ''; d.classList.remove('dragging'); };
  d.addEventListener('touchstart', (e) => {
    if (DESK.matches || e.touches.length > 1 || on || e.target.closest?.('.pmap.open .pmslot')) return; // the open map moves itself
    ({ clientX: x0, clientY: y0 } = e.touches[0]); known = false; dy = 0;
  }, { passive: true });
  d.addEventListener('touchmove', (e) => {
    if (y0 == null) return;
    if (e.touches.length > 1) { y0 = null; if (on) { on = false; reset(); } return; }
    const t = e.touches[0];
    if (!known) {
      const mx = t.clientX - x0, my = t.clientY - y0;
      if (Math.hypot(mx, my) < 8) return;
      known = true; on = my > 0 && my > Math.abs(mx) * 1.2 && d.scrollTop <= 0;
      if (!on) { y0 = null; return; }
      y0 = t.clientY; trail = []; d.style.transition = 'none'; d.classList.add('dragging');
    }
    e.preventDefault();
    const raw = t.clientY - y0;
    dy = raw >= 0 ? raw : -Math.sqrt(-raw) * 2; // a little give upward, then friction
    d.style.transform = `translateY(${dy}px)`;
    const now = performance.now(); trail.push([now, dy]); while (trail.length > 2 && now - trail[0][0] > 100) trail.shift();
  }, { passive: false });
  const end = () => {
    y0 = null; if (!on) return; on = false;
    // speed over the last moment of the drag, so a flick counts even after a slow start
    const [a, z] = [trail[0], trail[trail.length - 1]], v = a && z && z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : 0;
    const go = dy > Math.min(160, d.offsetHeight * 0.25) || (v > 0.35 && dy > 24);
    if (go) d._y = dy; // the photo stack leaves from where the finger let go
    reset(); if (go) d.close();
  };
  d.addEventListener('touchend', end); d.addEventListener('touchcancel', end);
}
document.querySelectorAll('dialog:not(#duel)').forEach(dragToClose); // in this or that a swipe picks a card, so the screen itself stays put

// Table rows are cut to one line (see .row .v in app.css): a tap opens the whole value, a mouse gets it as a title.
const CUT = '.row .v, .units li > span:last-child, .sea dd';
const isCut = (el) => el.scrollWidth > el.clientWidth + 1;
document.addEventListener('click', (e) => { const el = e.target.closest?.(CUT); if (el && !e.target.closest('a, button') && (el.classList.contains('full') || isCut(el))) el.classList.toggle('full'); });
document.addEventListener('pointerover', (e) => { const el = e.target.closest?.(CUT); if (el && e.pointerType === 'mouse') { if (isCut(el)) el.title = el.textContent.trim(); else el.removeAttribute('title'); } });
// desktop list: the card under the pointer lifts its pin on the map
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse' || S.mode !== 'map') return;
  const c = e.target.closest?.('#lp [data-card]'), id = c?.dataset.card || null;
  if (id !== S.hot) hot(id);
  // and a pin under the pointer marks its card(s) in the list
  const pin = e.target.closest?.('.pin:not(.out)'), ids = pin?.dataset.ids.split(' ') || [];
  document.querySelectorAll('#lp .xc.hot').forEach((n) => ids.includes(n.dataset.card) || n.classList.remove('hot'));
  for (const i of ids) document.querySelector(`#lp [data-card="${CSS.escape(i)}"]`)?.classList.add('hot');
});
// which hand is driving: focus rings show only while the keyboard is
// (only Tab counts: arrow keys flip photos and Esc closes things, and neither should light up a ring)
addEventListener('keydown', (e) => { if (e.key === 'Tab') document.documentElement.classList.add('kbd'); }, true);
addEventListener('pointerdown', () => document.documentElement.classList.remove('kbd'), true);
// a photo that isn't ready shows a soft shimmer, then fades in when it arrives
// A photo that has already loaded once comes straight from the browser's cache, so it gets no shimmer and
// no fade: it is simply there. Only a photo still on its way after a moment shows the shimmer.
const seen = new Set();
const fadeIns = (root) => root.querySelectorAll?.('img:not(.ld)').forEach((im) => {
  if (im.complete || im._w) return;
  im.classList.add('wt'); // hidden until whole; one that lands at once just appears, a slower one shimmers and then fades in
  im._w = setTimeout(() => { im._w = 0; if (!im.complete && im.isConnected) im.classList.add('ld'); }, 120);
});
// Photos that land together come in one after another, top left first. Only the ones on screen take a turn, and
// a big batch goes quicker, so the last one is never left waiting long.
const showPhoto = (im, fade) => { im.classList.remove('wt', 'ld'); if (fade) im.classList.add('fi'); };
const queue = new Set(); let turn = 0;
function nextPhoto() {
  turn = 0;
  let best = null, bx = 0, by = 0;
  for (const im of queue) {
    const r = im.getBoundingClientRect();
    if (!im.isConnected || !r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) { queue.delete(im); showPhoto(im); continue; }
    if (!best || r.top < by - 8 || (r.top < by + 8 && r.left < bx)) { best = im; bx = r.left; by = r.top; }
  }
  if (!best) return;
  queue.delete(best); showPhoto(best, true);
  turn = setTimeout(nextPhoto, Math.min(55, 480 / (queue.size + 1)));
}
const loaded = (e) => {
  const im = e.target, c = im.classList; if (!c || im.tagName !== 'IMG') return;
  const ok = e.type === 'load', before = seen.has(im.src); if (ok) seen.add(im.src);
  c.toggle('bad', !ok);
  if (!c.contains('wt') && !c.contains('ld')) return;
  if (!ok || before || document.hidden || REDUCED.matches) return showPhoto(im, ok && c.contains('ld'));
  queue.add(im); turn ||= setTimeout(nextPhoto, 30); // a beat, so the ones landing together can be put in order
};
document.addEventListener('animationend', (e) => { if (e.animationName === 'img-in') e.target.classList.remove('fi'); }, true);
document.addEventListener('load', loaded, true); document.addEventListener('error', loaded, true);
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) n.tagName === 'IMG' ? fadeIns(n.parentNode) : fadeIns(n); }).observe(document.body, { childList: true, subtree: true });
// Left/Right flip the photo slider: the one in an open dialog, else the one under the pointer or the place pane's
function galStep(d) {
  const dlg = [...document.querySelectorAll('dialog[open]')].pop();
  const w = dlg ? dlg.querySelector('.galw') : [...document.querySelectorAll('.galw:hover')].pop() || (S.mode !== 'swipe' && document.querySelector('.galw.hero'));
  const g = w?.querySelector('.gal'); if (!g || g.children.length < 2) return !!dlg;
  fillGal(w); galGo(g, d);
  return true;
}
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && galStep(e.key === 'ArrowLeft' ? -1 : 1)) { e.preventDefault(); return; }
  if (e.key === 'Escape' && !document.querySelector('dialog[open]') && (S.pane || S.sel)) { e.preventDefault(); closePane(); return; }
  if (S.mode !== 'swipe' || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight') decide('yes');
  if (e.key === 'ArrowLeft') decide('no');
  if (e.key === 'ArrowUp') { e.preventDefault(); decide('love'); }
});

boot();

// the scrollbar is drawn by the app, floating over the content, so it never takes room or shifts the layout
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const bar = document.createElement('div'); bar.id = 'sb'; bar.innerHTML = '<i></i>'; document.body.append(bar);
  let el = null, hide = 0, drag = null;
  const scroller = (t) => {
    const e = t === document || t === document.documentElement || t === document.body ? document.scrollingElement : t;
    if (!e || e.nodeType !== 1 || e.scrollHeight <= e.clientHeight + 1) return null;
    return e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY) ? e : null;
  };
  const place = () => {
    if (!el || !el.isConnected || el.scrollHeight <= el.clientHeight + 1) return bar.classList.remove('on');
    const root = el === document.scrollingElement, r = root ? { top: 0, right: innerWidth, height: innerHeight } : el.getBoundingClientRect();
    const pad = 6, track = r.height - pad * 2, h = Math.max(36, track * el.clientHeight / el.scrollHeight);
    const y = (track - h) * el.scrollTop / (el.scrollHeight - el.clientHeight);
    bar.style.cssText = `top:${r.top + pad + y}px;left:${r.right - 14}px;height:${h}px`;
  };
  const show = (e) => { el = e; place(); bar.classList.add('on'); clearTimeout(hide); if (!drag) hide = setTimeout(() => bar.classList.remove('on'), 1100); };
  document.addEventListener('scroll', (e) => { const s = scroller(e.target); if (s) show(s); }, { capture: true, passive: true });
  document.addEventListener('pointermove', (e) => {
    if (drag || e.pointerType !== 'mouse') return;
    let n = e.target; while (n && n.nodeType === 1 && !scroller(n)) n = n.parentElement;
    const s = n && n.nodeType === 1 ? n : scroller(document);
    if (!s) return;
    const right = s === document.scrollingElement ? innerWidth : s.getBoundingClientRect().right;
    if (right - e.clientX < 28) show(s);
  }, { passive: true });
  bar.addEventListener('pointerdown', (e) => { if (!el) return; e.preventDefault(); bar.setPointerCapture(e.pointerId); drag = { y: e.clientY, top: el.scrollTop }; bar.classList.add('drag'); clearTimeout(hide); });
  bar.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const view = el === document.scrollingElement ? innerHeight : el.clientHeight, track = view - 12 - bar.offsetHeight;
    el.scrollTop = drag.top + (e.clientY - drag.y) * (el.scrollHeight - el.clientHeight) / Math.max(1, track);
  });
  const end = () => { if (!drag) return; drag = null; bar.classList.remove('drag'); hide = setTimeout(() => bar.classList.remove('on'), 900); };
  bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  addEventListener('resize', place, { passive: true });
})();
