// Demo data for the multi-location network prototype (/tinklas). Fictional bar network, no real data.
export const NET = { name: 'Gastrobarų tinklas', short: 'GB tinklas', city: 'Lietuva', accent: '#E8592B' };

const L = (id, name, city, address, screens) => ({ id, name, city, address, screens });
const S = (id, model, size, zone, kind, status = 'online') => ({ id, model, size, zone, kind, status });

// kind: 'tv' (Samsung QM/QB, Tizen + MagicInfo/URL Launcher), 'wall' (LED wall), 'window' (high-brightness window display)
export const LOCATIONS = [
  L('vln-ged', 'Gedimino pr.', 'Vilnius', 'Gedimino pr. 9', [S('vln-ged-1', 'Samsung QM75C', '75"', 'Prie baro', 'tv'), S('vln-ged-2', 'Samsung QM75C', '75"', 'Prie baro', 'tv'), S('vln-ged-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-ged-4', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-ged-5', 'Samsung OM55B', '55"', 'Vitrina', 'window'), S('vln-ged-6', 'LED siena 3×2 m', 'P2.5', 'Salė', 'wall')]),
  L('vln-uzu', 'Užupis', 'Vilnius', 'Užupio g. 2', [S('vln-uzu-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('vln-uzu-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-uzu-3', 'Samsung QM55C', '55"', 'Salė', 'tv', 'offline'), S('vln-uzu-4', 'Samsung QM55C', '55"', 'Terasa', 'tv'), S('vln-uzu-5', 'Samsung OM46B', '46"', 'Vitrina', 'window')]),
  L('vln-sny', 'Šnipiškės', 'Vilnius', 'Konstitucijos pr. 7', [S('vln-sny-1', 'Samsung QM85C', '85"', 'Prie baro', 'tv'), S('vln-sny-2', 'Samsung QM65C', '65"', 'Salė', 'tv'), S('vln-sny-3', 'Samsung QM65C', '65"', 'Salė', 'tv'), S('vln-sny-4', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-sny-5', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-sny-6', 'Samsung OM55B', '55"', 'Vitrina', 'window')]),
  L('vln-akr', 'Akropolis', 'Vilnius', 'Ozo g. 25', [S('vln-akr-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('vln-akr-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-akr-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-akr-4', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-akr-5', 'Samsung OM55B', '55"', 'Vitrina', 'window')]),
  L('vln-pil', 'Pilaitė', 'Vilnius', 'Karaliaučiaus g. 16', [S('vln-pil-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('vln-pil-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-pil-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('vln-pil-4', 'Samsung QM43C', '43"', 'Terasa', 'tv')]),
  L('kau-lai', 'Laisvės al.', 'Kaunas', 'Laisvės al. 53', [S('kau-lai-1', 'LED siena 5×3 m', 'P2.5', 'Salė', 'wall'), S('kau-lai-2', 'LED siena 4×2 m', 'P2.5', 'Salė', 'wall'), S('kau-lai-3', 'Samsung QM85C', '85"', 'Prie baro', 'tv'), S('kau-lai-4', 'Samsung QM75C', '75"', 'Prie baro', 'tv'), S('kau-lai-5', 'Samsung QM65C', '65"', 'Salė', 'tv'), S('kau-lai-6', 'Samsung QM65C', '65"', 'Salė', 'tv'), S('kau-lai-7', 'Samsung OM55B', '55"', 'Vitrina', 'window')]),
  L('kau-meg', 'Mega', 'Kaunas', 'Islandijos pl. 32', [S('kau-meg-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('kau-meg-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('kau-meg-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('kau-meg-4', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('kau-meg-5', 'Samsung OM46B', '46"', 'Vitrina', 'window')]),
  L('kau-sil', 'Šilainiai', 'Kaunas', 'Baltų pr. 16', [S('kau-sil-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('kau-sil-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('kau-sil-3', 'Samsung QM55C', '55"', 'Salė', 'tv', 'offline'), S('kau-sil-4', 'Samsung QM43C', '43"', 'Terasa', 'tv')]),
  L('klp-sen', 'Senamiestis', 'Klaipėda', 'Tiltų g. 1', [S('klp-sen-1', 'Samsung QM75C', '75"', 'Prie baro', 'tv'), S('klp-sen-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('klp-sen-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('klp-sen-4', 'Samsung QM55C', '55"', 'Terasa', 'tv'), S('klp-sen-5', 'Samsung OM55B', '55"', 'Vitrina', 'window'), S('klp-sen-6', 'LED siena 3×2 m', 'P2.5', 'Salė', 'wall')]),
  L('klp-aki', 'Akropolis', 'Klaipėda', 'Taikos pr. 61', [S('klp-aki-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('klp-aki-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('klp-aki-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('klp-aki-4', 'Samsung OM46B', '46"', 'Vitrina', 'window')]),
  L('sia-til', 'Tilžės g.', 'Šiauliai', 'Tilžės g. 109', [S('sia-til-1', 'Samsung QM65C', '65"', 'Prie baro', 'tv'), S('sia-til-2', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('sia-til-3', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('sia-til-4', 'Samsung QM55C', '55"', 'Salė', 'tv'), S('sia-til-5', 'Samsung OM46B', '46"', 'Vitrina', 'window'), S('sia-til-6', 'Samsung QM43C', '43"', 'Terasa', 'tv')]),
];
export const ALL_SCREENS = LOCATIONS.flatMap((l) => l.screens.map((s) => ({ ...s, locationId: l.id, location: l.name, city: l.city })));
export const CITIES = [...new Set(LOCATIONS.map((l) => l.city))];

// Visitors per week per location (demo estimates from receipts × guests per table)
export const VISITORS = { 'vln-ged': 5200, 'vln-uzu': 3100, 'vln-sny': 4600, 'vln-akr': 3900, 'vln-pil': 2400, 'kau-lai': 6800, 'kau-meg': 3500, 'kau-sil': 2200, 'klp-sen': 4100, 'klp-aki': 2900, 'sia-til': 2700 };

// Packages for advertisers: price per screen per week depends on reach
export const PACKAGES = [
  { id: 'local', name: 'Vienas baras', desc: 'Visi pasirinkto baro ekranai', perWeek: 149 },
  { id: 'city', name: 'Visas miestas', desc: 'Visi miesto barai', perWeek: 390 },
  { id: 'all', name: 'Visas tinklas', desc: '11 barų · ~60 ekranų · 4 miestai', perWeek: 990 },
];

// Demo campaigns. scope: { type: 'all' } | { type: 'city', city } | { type: 'location', id } | { type: 'screens', ids }
export const CAMPAIGNS = [
  { id: 'c1', name: 'Tinklo meniu – žiemos pasiūlymai', client: 'Vidinis', kind: 'own', scope: { type: 'all' }, start: '2026-12-01', end: '2027-02-28', zones: ['Prie baro', 'Salė'], playsPerHour: 6, status: 'active' },
  { id: 'c2', name: 'Krepšinio vakarai – Eurolyga', client: 'Vidinis', kind: 'own', scope: { type: 'all' }, start: '2026-12-15', end: '2027-01-31', zones: ['Salė'], playsPerHour: 4, status: 'active' },
  { id: 'c3', name: 'Alaus darykla – naujas lageris', client: 'Švyturys-Utenos alus (demo)', kind: 'paid', scope: { type: 'all' }, start: '2026-12-20', end: '2027-01-10', zones: ['Prie baro', 'Salė', 'Vitrina'], playsPerHour: 6, status: 'active', priceEur: 2970 },
  { id: 'c4', name: 'Taksi programėlė – parvežk saugiai', client: 'Taksi app (demo)', kind: 'paid', scope: { type: 'city', city: 'Vilnius' }, start: '2026-12-22', end: '2027-01-05', zones: ['Salė', 'Vitrina'], playsPerHour: 4, status: 'active', priceEur: 780 },
  { id: 'c5', name: 'Gedimino pr. – gyva muzika penktadieniais', client: 'Vidinis', kind: 'own', scope: { type: 'location', id: 'vln-ged' }, start: '2026-12-01', end: '2027-03-31', zones: ['Vitrina', 'Salė'], playsPerHour: 6, status: 'active' },
  { id: 'c6', name: 'Kaunas – Žalgirio rungtynių transliacijos', client: 'Vidinis', kind: 'own', scope: { type: 'city', city: 'Kaunas' }, start: '2026-12-01', end: '2027-05-31', zones: ['Salė'], playsPerHour: 4, status: 'active' },
  { id: 'c7', name: 'Energetinis gėrimas – NY naktis', client: 'Energy (demo)', kind: 'paid', scope: { type: 'all' }, start: '2026-12-28', end: '2027-01-03', zones: ['Prie baro', 'Salė'], playsPerHour: 6, status: 'scheduled', priceEur: 990 },
  { id: 'c8', name: 'Klaipėdos festivalis', client: 'Renginių agentūra (demo)', kind: 'pending', scope: { type: 'city', city: 'Klaipėda' }, start: '2027-01-08', end: '2027-01-21', zones: ['Salė', 'Vitrina'], playsPerHour: 4, status: 'pending', priceEur: 780 },
];
export const ZONES = ['Prie baro', 'Salė', 'Terasa', 'Vitrina'];
export const KIND_LT = { tv: 'Samsung ekranas', wall: 'LED siena', window: 'Vitrininis ekranas' };
