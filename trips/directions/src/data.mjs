export const crew = [
  { id: 'j', name: 'Johnnie & Danny', short: 'J&D', kids: 2, color: '#ff5a36' },
  { id: 't', name: 'Tommy & Gabby', short: 'T&G', kids: 1, color: '#2f7bff' },
  { id: 'g', name: 'Gonza & Lau', short: 'G&L', kids: 0, color: '#18b66a' },
  { id: 'b', name: 'Bruno & Sabella', short: 'B&S', kids: 0, color: '#c04bff' },
];
// group totals in USD thousands for 11 travellers (8 adults, 3 kids)
export const trips = [
  { id: 'tul', code: 'TUL', name: 'Tulum & Riviera Maya', country: 'Mexico', lon: -87.46, lat: 20.21, land: 54, all: 72, nights: 7, vibe: 'Cenotes, beach villa, ruins' },
  { id: 'gua', code: 'LIR', name: 'Guanacaste', country: 'Costa Rica', lon: -85.6, lat: 10.6, land: 58, all: 79, nights: 8, vibe: 'Surf, sloths, jungle house' },
  { id: 'alg', code: 'FAO', name: 'Algarve', country: 'Portugal', lon: -8.4, lat: 37.1, land: 66, all: 98, nights: 8, vibe: 'Cliffs, quinta, slow lunches' },
  { id: 'mar', code: 'RAK', name: 'Marrakech & Atlas', country: 'Morocco', lon: -7.99, lat: 31.63, land: 61, all: 95, nights: 8, vibe: 'Riad takeover, desert camp' },
  { id: 'ice', code: 'KEF', name: 'Iceland Ring Road', country: 'Iceland', lon: -19.0, lat: 64.9, land: 88, all: 118, nights: 9, vibe: 'Glaciers, hot springs, 4x4s' },
  { id: 'ama', code: 'NAP', name: 'Amalfi Coast', country: 'Italy', lon: 14.6, lat: 40.63, land: 112, all: 146, nights: 9, vibe: 'Cliff villa, boat days, pasta' },
  { id: 'gre', code: 'PAS', name: 'Paros & Naxos', country: 'Greece', lon: 25.15, lat: 37.08, land: 96, all: 132, nights: 10, vibe: 'Island hopping, white villas' },
  { id: 'swi', code: 'ZRH', name: 'Zermatt & the Alps', country: 'Switzerland', lon: 7.75, lat: 46.02, land: 124, all: 158, nights: 8, vibe: 'Chalet, trains, Matterhorn' },
  { id: 'jap', code: 'TYO', name: 'Tokyo → Kyoto', country: 'Japan', lon: 138.5, lat: 35.7, land: 128, all: 182, nights: 12, vibe: 'Ryokan, bullet trains, Nara deer' },
  { id: 'bal', code: 'DPS', name: 'Ubud & Uluwatu', country: 'Bali', lon: 115.19, lat: -8.4, land: 74, all: 131, nights: 11, vibe: 'Rice terraces, villa w/ staff' },
  { id: 'ken', code: 'NBO', name: 'Masai Mara + Zanzibar', country: 'Kenya · Tanzania', lon: 35.1, lat: -1.5, land: 148, all: 196, nights: 10, vibe: 'Family safari, then beach' },
  { id: 'mal', code: 'MLE', name: 'Maldives Overwater', country: 'Maldives', lon: 73.5, lat: 3.2, land: 162, all: 199, nights: 8, vibe: 'Overwater villas, reef snorkel' },
  { id: 'pat', code: 'FTE', name: 'Patagonia', country: 'Argentina · Chile', lon: -72.9, lat: -50.4, land: 104, all: 141, nights: 10, vibe: 'Glaciers, estancia, hikes' },
  { id: 'tci', code: 'PLS', name: 'Turks & Caicos', country: 'Caribbean', lon: -72.2, lat: 21.8, land: 118, all: 139, nights: 7, vibe: 'Grace Bay villa, turquoise' },
  { id: 'cpt', code: 'CPT', name: 'Cape Town & Winelands', country: 'South Africa', lon: 18.42, lat: -33.92, land: 92, all: 145, nights: 10, vibe: 'Penguins, wine, Table Mtn' },
  { id: 'nzl', code: 'ZQN', name: 'Queenstown', country: 'New Zealand', lon: 168.66, lat: -45.03, land: 116, all: 189, nights: 12, vibe: 'Campervans, fjords, bungee' },
  { id: 'cro', code: 'SPU', name: 'Dalmatian Sail', country: 'Croatia', lon: 16.44, lat: 43.5, land: 99, all: 135, nights: 8, vibe: 'Private gulet, islands' },
  { id: 'haw', code: 'OGG', name: 'Maui', country: 'Hawaii', lon: -156.33, lat: 20.8, land: 121, all: 156, nights: 9, vibe: 'Road to Hana, turtles' },
];
export const k = (n) => `$${n}k`;
