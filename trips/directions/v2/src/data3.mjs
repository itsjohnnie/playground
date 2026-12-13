// 32 sample options across 15 destinations (2–3 properties each). Prices are placeholders (USD k, group of 11).
import { trips as dests, crew } from './data2.mjs';
export { crew };
export const D = Object.fromEntries(dests.map((d) => [d.id, d]));
const moods = { yuc: ['relax', 'culture', 'kids'], mar: ['culture', 'food'], por: ['food', 'culture', 'relax'], bal: ['relax', 'food', 'active'], ice: ['active', 'kids'], kau: ['relax', 'active', 'kids'], san: ['relax', 'food'], ven: ['culture', 'food', 'active'], pat: ['active'], cpt: ['food', 'active', 'kids'], swi: ['active', 'kids', 'relax'], kyo: ['culture', 'food'], nzl: ['active', 'kids'], ken: ['kids', 'active'], mal: ['relax', 'kids'] };
const raw = [
  ['yuc', 'Hacienda near Valladolid', 'house', 48, 66, 'Cenote on the grounds'], ['yuc', 'Beach house, Tulum', 'house', 58, 76, 'Sargassum risk in July'],
  ['mar', 'Riad takeover, medina', 'house', 52, 86, 'Hot: 38°C in late June'], ['mar', 'Kasbah in the Atlas', 'hotel', 70, 104, 'Rooms, not one house'],
  ['por', 'Quinta in the Douro', 'house', 62, 94, 'Pool, no sea'], ['por', 'Townhouse in Ribeira', 'house', 54, 86, 'Steep streets with strollers'],
  ['bal', 'Cliff villa, Uluwatu', 'house', 70, 127, 'Long flights from Europe'], ['bal', 'Jungle villa, Ubud', 'house', 64, 121, 'No beach on site'], ['bal', 'Family villas, Nusa Dua', 'resort', 82, 139, 'Resort feel'],
  ['ice', 'Lodge on the South Coast', 'hotel', 88, 118, 'Weather is a coin toss'], ['ice', 'Farmhouse + two 4×4s', 'house', 79, 109, 'Lots of driving'],
  ['kau', 'House on Hanalei Bay', 'house', 121, 156, 'North shore rain'], ['kau', 'Resort villas, Poʻipū', 'resort', 108, 143, 'Separate villas'],
  ['san', 'Caldera villa, Oia', 'house', 112, 148, 'Crowds at sunset'], ['san', 'Island house, Paros', 'house', 84, 120, 'Ferry from Athens'], ['san', 'Two villas, Antiparos', 'house', 96, 132, 'Two-week minimum, Sat to Sat'],
  ['ven', 'Palazzo + Dolomites chalet', 'house', 104, 138, 'Two bases'], ['ven', 'Dolomites hotel, half-board', 'hotel', 92, 126, 'Rooms, not one house'],
  ['pat', 'Estancia, Torres del Paine', 'house', 104, 141, 'Winter in June'], ['pat', 'Lodge, El Calafate', 'hotel', 86, 123, 'Winter in June'],
  ['cpt', 'Villa, Camps Bay', 'house', 78, 131, 'Winter, cool sea'], ['cpt', 'Wine farm, Franschhoek', 'house', 92, 145, 'Winter, cool sea'],
  ['swi', 'Chalet facing the Matterhorn', 'house', 124, 158, 'No beach'], ['swi', 'Grand hotel, Wengen', 'hotel', 110, 144, 'Rooms, not one house'],
  ['kyo', 'Ryokan, Hakone + Kyoto', 'hotel', 128, 182, 'Rainy season'], ['kyo', 'Machiya houses, Kyoto', 'house', 98, 152, 'Three small houses'],
  ['nzl', 'Lodge, Queenstown', 'hotel', 116, 189, 'Winter: ski season'], ['nzl', 'Campervans, both islands', 'house', 64, 137, 'Winter on the road'],
  ['ken', 'Tented camp + Zanzibar villa', 'resort', 148, 196, 'Malaria pills, vaccines'], ['ken', 'Lodge, Laikipia', 'hotel', 132, 180, 'Malaria pills, vaccines'],
  ['mal', 'Overwater villas', 'resort', 162, 199, 'Nothing to do but this'], ['mal', 'Island resort, family villas', 'resort', 138, 175, 'Separate villas'],
];
// deterministic votes: 'y' yes, 'm' maybe, null
const pat = { j: ['san', 'kyo', 'mal', 'kau', 'yuc'], t: ['kyo', 'ken', 'swi', 'san'], g: ['san', 'por', 'ven', 'mar'], b: ['ice', 'pat', 'kyo'] };
export const opts = raw.map(([dest, prop, kind, land, all, cat], i) => {
  const votes = {};
  for (const h of Object.keys(pat)) { const r = pat[h].indexOf(dest); votes[h] = r === -1 ? null : (i % 3 === 0 || r < 2) ? 'y' : 'm'; }
  return { id: `${dest}${i}`, n: i + 1, dest, d: D[dest], prop, kind, land, all, cat, moods: moods[dest], votes };
});
export const k = (n) => `$${n}k`;
export const img = (o) => `photos/${o.dest}.jpg`;
export const yes = (o) => Object.values(o.votes).filter((v) => v === 'y').length;
