// 15 candidate trips. Group totals in USD thousands, 11 travellers (8 adults, 3 kids).
// Every photo was checked by eye to show the named place (Unsplash).
export const crew = [
  { id: 'j', name: 'Johnnie & Danny', a: 'Johnnie', b: 'Danny', kids: 2 },
  { id: 't', name: 'Tommy & Gabby', a: 'Tommy', b: 'Gabby', kids: 1 },
  { id: 'g', name: 'Gonza & Lau', a: 'Gonza', b: 'Lau', kids: 0 },
  { id: 'b', name: 'Bruno & Sabella', a: 'Bruno', b: 'Sabella', kids: 0 },
];
export const trips = [
  { id: 'yuc', code: 'MID', name: 'Yucatán', place: 'Valladolid & Tulum', country: 'Mexico', lon: -88.2, lat: 20.69, land: 54, all: 72, nights: 7, line: 'Colonial streets, cenotes before breakfast, a beach house in Tulum.', photo: '1518105779142-d975f22f1b0a' },
  { id: 'mar', code: 'RAK', name: 'Marrakech', place: 'Medina & the Atlas', country: 'Morocco', lon: -7.99, lat: 31.63, land: 61, all: 95, nights: 8, line: 'A seven-room riad all to ourselves, then two nights under desert stars.', photo: '1597212618440-806262de4f6b' },
  { id: 'por', code: 'OPO', name: 'Porto', place: 'Porto & the Douro', country: 'Portugal', lon: -8.61, lat: 41.15, land: 66, all: 98, nights: 8, line: 'Ribeira at dusk, a quinta in the vineyards, river boats for the kids.', photo: '1555881400-74d7acaacd8b' },
  { id: 'bal', code: 'DPS', name: 'Bali', place: 'Ubud & Uluwatu', country: 'Indonesia', lon: 115.26, lat: -8.5, land: 74, all: 131, nights: 11, line: 'Rice terraces in the morning, a cliff villa with staff, surf lessons.', photo: '1555400038-63f5ba517a47' },
  { id: 'ice', code: 'KEF', name: 'Iceland', place: 'The South Coast', country: 'Iceland', lon: -19.99, lat: 63.6, land: 88, all: 118, nights: 9, line: 'Waterfalls you can walk behind, black-sand beaches, midnight sun.', photo: '1476610182048-b716b8518aae' },
  { id: 'kau', code: 'LIH', name: 'Kauaʻi', place: 'Nā Pali & Hanalei', country: 'Hawaiʻi', lon: -159.6, lat: 22.1, land: 121, all: 156, nights: 9, line: 'The Nā Pali coast by boat, turtles at Poʻipū, a house on Hanalei Bay.', photo: '1505852679233-d9fd70aff56d' },
  { id: 'san', code: 'JTR', name: 'Santorini', place: 'Santorini & Paros', country: 'Greece', lon: 25.43, lat: 36.39, land: 96, all: 132, nights: 10, line: 'Caldera sunsets, then a slower island with a long table by the sea.', photo: '1570077188670-e3a8d69ac5ff' },
  { id: 'ven', code: 'VCE', name: 'Venice', place: 'Venice & the Dolomites', country: 'Italy', lon: 12.33, lat: 45.44, land: 104, all: 138, nights: 9, line: 'Three days on the canals, then a chalet under the Dolomites.', photo: '1534113414509-0eec2bfb493f' },
  { id: 'pat', code: 'PNT', name: 'Patagonia', place: 'Torres del Paine', country: 'Chile', lon: -73.0, lat: -51.0, land: 104, all: 141, nights: 10, line: 'An estancia, horses for the kids, the towers at sunrise.', photo: '1478827387698-1527781a4887' },
  { id: 'cpt', code: 'CPT', name: 'Cape Town', place: 'Cape Town & Winelands', country: 'South Africa', lon: 18.42, lat: -33.92, land: 92, all: 145, nights: 10, line: 'Table Mountain, penguins at Boulders, long lunches in Franschhoek.', photo: '1580060839134-75a5edca2e99' },
  { id: 'swi', code: 'ZRH', name: 'The Alps', place: 'Lauterbrunnen & Zermatt', country: 'Switzerland', lon: 7.9, lat: 46.59, land: 124, all: 158, nights: 8, line: 'Seventy-two waterfalls, cogwheel trains, a chalet facing the Matterhorn.', photo: '1530122037265-a5f1f91d3b99' },
  { id: 'kyo', code: 'KIX', name: 'Japan', place: 'Tokyo → Kyoto', country: 'Japan', lon: 135.77, lat: 35.0, land: 128, all: 182, nights: 12, line: 'Bullet trains, a ryokan with a private onsen, deer in Nara.', photo: '1493976040374-85c8e12f0c0e' },
  { id: 'nzl', code: 'AKL', name: 'New Zealand', place: 'Auckland → Queenstown', country: 'New Zealand', lon: 174.76, lat: -36.85, land: 116, all: 189, nights: 12, line: 'Two islands in campervans, fjords, and the world’s first bungee.', photo: '1507699622108-4be3abd695ad' },
  { id: 'ken', code: 'NBO', name: 'Kenya', place: 'Masai Mara + Zanzibar', country: 'Kenya · Tanzania', lon: 35.1, lat: -1.5, land: 148, all: 196, nights: 10, line: 'The great migration from a tented camp, then the spice coast.', photo: '1516426122078-c23e76319801' },
  { id: 'mal', code: 'MLE', name: 'Maldives', place: 'An overwater atoll', country: 'Maldives', lon: 73.5, lat: 3.2, land: 162, all: 199, nights: 8, line: 'Villas on stilts, a house reef off the deck, nothing else at all.', photo: '1514282401047-d79a71a590e8' },
];
export const k = (n) => `$${n}k`;
export const T = (id) => trips.find((t) => t.id === id);
export const img = (t) => `photos/${t.id}.jpg`;
