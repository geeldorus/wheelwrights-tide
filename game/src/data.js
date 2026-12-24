// Wheelwright's Tide — the town that turns.
// Static town data: six wedge quarters on one great turning disc, the people
// who live on it, the parcels Juno Pell carries, and every named place the
// route ribbon can point at. Positions are polar (r, deg) on the disc; the
// wheel angle is added at run time, so the whole town can rotate under you.

export const DISC_R = 880;
export const QUARTER_DEG = 60;

export const QUARTERS = [
  { id: 'market',   name: 'Bellmarket',  ground: '#e8c98a', roof: '#b5502e', accent: '#8a3b1f', trade: 'stalls & spice' },
  { id: 'harbour',  name: 'Salt Harbour', ground: '#c9d6c0', roof: '#2e6f7e', accent: '#1d4c57', trade: 'boats & rope' },
  { id: 'orchard',  name: 'Orchard Steps', ground: '#a9cf8e', roof: '#5d7d2a', accent: '#415c1c', trade: 'plums & cider' },
  { id: 'kiln',     name: 'Kilnworks',   ground: '#dfa97e', roof: '#7a3b2e', accent: '#57281e', trade: 'pots & tiles' },
  { id: 'chapel',   name: 'Chapel Hill', ground: '#d9d2b8', roof: '#5b5f8f', accent: '#3f4266', trade: 'bells & books' },
  { id: 'netloft',  name: 'Netlofts',    ground: '#bcd0d8', roof: '#38618c', accent: '#26455f', trade: 'nets & sails' },
];

// 24 landmarks, four to a quarter. kind drives the drawing: hall, stall row,
// jetty, tree, kiln, chapel, loft, well, arch, crane, press, school.
export const LANDMARKS = [
  { id: 'bell-arch',    q: 0, r: 330, deg: 12,  name: 'Bell Arch',        kind: 'arch',   note: 'the market gate; clearance 3.1 m' },
  { id: 'spice-row',    q: 0, r: 560, deg: 26,  name: 'Spice Row',        kind: 'stalls', note: '14 stalls, saffron first' },
  { id: 'weigh-house',  q: 0, r: 700, deg: 44,  name: 'Weigh House',      kind: 'hall',   note: 'every parcel weighed twice' },
  { id: 'plum-cart',    q: 0, r: 800, deg: 8,   name: 'Plum Cart Corner', kind: 'stalls', note: 'Mara moves her cart to your route' },
  { id: 'ferry-slip',   q: 1, r: 820, deg: 88,  name: 'Ferry Slip',       kind: 'jetty',  note: 'first boat 06:10, last 19:40' },
  { id: 'rope-walk',    q: 1, r: 600, deg: 104, name: 'Rope Walk',        kind: 'loft',   note: 'a 90 m rope, laid straight' },
  { id: 'fish-market',  q: 1, r: 430, deg: 76,  name: 'Fish Market',      kind: 'stalls', note: 'herring by the crate' },
  { id: 'tide-gauge',   q: 1, r: 845, deg: 118, name: 'Tide Gauge Post',  kind: 'gauge',  note: 'read the water to 0.1 m' },
  { id: 'old-plum',     q: 2, r: 480, deg: 148, name: 'Old Plum',         kind: 'tree',   note: 'planted the year the wheel first turned' },
  { id: 'cider-press',  q: 2, r: 660, deg: 166, name: 'Cider Press',      kind: 'press',  note: 'three turns to a barrel' },
  { id: 'bee-steps',    q: 2, r: 340, deg: 132, name: 'Bee Steps',        kind: 'steps',  note: '40 hives, mind the hum' },
  { id: 'orchard-well', q: 2, r: 790, deg: 176, name: 'Orchard Well',     kind: 'well',   note: 'sweet water, 12 m down' },
  { id: 'great-kiln',   q: 3, r: 620, deg: 208, name: 'Great Kiln',       kind: 'kiln',   note: 'fires every third day' },
  { id: 'tile-yard',    q: 3, r: 430, deg: 226, name: 'Tile Yard',        kind: 'yard',   note: 'roof tiles in six glazes' },
  { id: 'clay-pit',     q: 3, r: 790, deg: 196, name: 'Clay Pit',         kind: 'pit',    note: 'floods first, drains last' },
  { id: 'potters-row',  q: 3, r: 540, deg: 238, name: "Potters' Row",     kind: 'hall',   note: 'nine wheels, one song' },
  { id: 'chapel',       q: 4, r: 520, deg: 268, name: 'Wheel Chapel',     kind: 'chapel', note: 'the bell that turns the town' },
  { id: 'school',       q: 4, r: 380, deg: 292, name: 'Notch School',     kind: 'school', note: 'children learn the six notches' },
  { id: 'library',      q: 4, r: 680, deg: 252, name: 'Tide Library',     kind: 'hall',   note: 'every tide table since 1887' },
  { id: 'herb-garden',  q: 4, r: 800, deg: 300, name: 'Herb Garden',      kind: 'garden', note: 'sage for the kiln cough' },
  { id: 'sail-loft',    q: 5, r: 580, deg: 328, name: 'Sail Loft',        kind: 'loft',   note: 'canvas for 40 boats' },
  { id: 'net-yard',     q: 5, r: 760, deg: 344, name: 'Net Yard',         kind: 'yard',   note: 'mended nets, hung like curtains' },
  { id: 'crane',        q: 5, r: 840, deg: 316, name: 'Harbour Crane',    kind: 'crane',  note: 'lifts 2 t, creaks at 1.8' },
  { id: 'lamp-store',   q: 5, r: 400, deg: 352, name: 'Lamp Store',       kind: 'hall',   note: 'oil by the litre, wicks free' },
];

// 18 townsfolk. Each keeps a home landmark, a job, and one line they say when
// Juno passes; several own the parcels in the delivery chain below.
export const PEOPLE = [
  { id: 'mara',   name: 'Mara Venn',     job: 'plum seller',    home: 'plum-cart',    coat: '#c94f6d', line: 'Plums first, questions after.' },
  { id: 'tomas',  name: 'Tomas Rill',    job: 'ferryman',       home: 'ferry-slip',   coat: '#2e6f7e', line: 'Tide waits for nobody, Juno.' },
  { id: 'priya',  name: 'Priya Anand',   job: 'spice merchant', home: 'spice-row',    coat: '#e08a1e', line: 'Smell that? Cardamom, fresh in.' },
  { id: 'oldfen', name: 'Old Fen',       job: 'weighmaster',    home: 'weigh-house',  coat: '#6b5b3e', line: 'Weighed twice, argued once.' },
  { id: 'suki',   name: 'Suki Maro',     job: 'rope maker',     home: 'rope-walk',    coat: '#4f7d5a', line: 'Ninety metres, not a kink in it.' },
  { id: 'bram',   name: 'Bram Odo',      job: 'fishmonger',     home: 'fish-market',  coat: '#38618c', line: 'Herring came in with the bell.' },
  { id: 'ines',   name: 'Ines Vidal',    job: 'cider presser',  home: 'cider-press',  coat: '#8a9a2e', line: 'Three turns, then we taste.' },
  { id: 'halla',  name: 'Halla Berg',    job: 'beekeeper',      home: 'bee-steps',    coat: '#d9a441', line: 'The bees know the notch before we do.' },
  { id: 'otto',   name: 'Otto Kranz',    job: 'kiln master',    home: 'great-kiln',   coat: '#7a3b2e', line: 'Mind the heat shimmer, warden.' },
  { id: 'lise',   name: 'Lise Moreau',   job: 'potter',         home: 'potters-row',  coat: '#a85b7a', line: 'This glaze only fires true at notch four.' },
  { id: 'anselm', name: 'Brother Anselm', job: 'bell keeper',   home: 'chapel',       coat: '#5b5f8f', line: 'Ring true and the town turns true.' },
  { id: 'nina',   name: 'Nina Pell',     job: 'schoolteacher',  home: 'school',       coat: '#c46a2e', line: 'Your sister still owes me a slate, Juno.' },
  { id: 'casp',   name: 'Casp Wren',     job: 'librarian',      home: 'library',      coat: '#4a5d23', line: '1887 had a tide like this one.' },
  { id: 'yara',   name: 'Yara Haddad',   job: 'herbalist',      home: 'herb-garden',  coat: '#3e7d6b', line: 'Sage, then sleep. In that order.' },
  { id: 'dario',  name: 'Dario Fenn',    job: 'sail maker',     home: 'sail-loft',    coat: '#7d6b4f', line: 'Canvas remembers every wind.' },
  { id: 'mireille', name: 'Mireille Cho', job: 'net mender',    home: 'net-yard',     coat: '#5a7d8c', line: 'A net is just holes, held together.' },
  { id: 'gust',   name: 'Gust Halvar',   job: 'crane driver',   home: 'crane',        coat: '#8c4a2e', line: 'Two tonnes, and she creaks at 1.8.' },
  { id: 'wren',   name: 'Wren Ilves',    job: 'lamp keeper',    home: 'lamp-store',   coat: '#b5892e', line: 'Nine lamps, Juno. Keep them lit.' },
];

// The 12-parcel chain: pick up from one person, carry across the turning
// town, hand to another. Every hand-over rings the chapel bell and the disc
// turns one notch (60 degrees), so the next route is never the last route.
export const PARCELS = [
  { item: 'a crate of plums',        from: 'mara',   to: 'ines',    kg: 9 },
  { item: 'a barrel hoop',           from: 'ines',   to: 'otto',    kg: 4 },
  { item: 'six glazed tiles',        from: 'lise',   to: 'nina',    kg: 11 },
  { item: 'a box of chalk',          from: 'nina',   to: 'casp',    kg: 2 },
  { item: 'the 1887 tide table',     from: 'casp',   to: 'tomas',   kg: 1 },
  { item: 'a coil of new rope',      from: 'suki',   to: 'gust',    kg: 14 },
  { item: 'a crane hook, oiled',     from: 'gust',   to: 'dario',   kg: 7 },
  { item: 'a folded sail',           from: 'dario',  to: 'mireille', kg: 12 },
  { item: 'a mended net',            from: 'mireille', to: 'bram',  kg: 6 },
  { item: 'a crate of herring',      from: 'bram',   to: 'priya',   kg: 10 },
  { item: 'a sack of cardamom',      from: 'priya',  to: 'yara',    kg: 3 },
  { item: 'sage for the kiln cough', from: 'yara',   to: 'otto',    kg: 1 },
];

// Side work scattered over the disc: nine lamps to light before dark, five
// cats that ride the wheel and hide, seven tide-bells the water uncovers.
export const LAMPS = [
  { r: 300, deg: 30 }, { r: 560, deg: 90 }, { r: 800, deg: 150 },
  { r: 300, deg: 210 }, { r: 560, deg: 270 }, { r: 800, deg: 330 },
  { r: 800, deg: 30 }, { r: 300, deg: 150 }, { r: 560, deg: 210 },
];
export const CATS = [
  { name: 'Pilot',  r: 470, deg: 40 }, { name: 'Biscuit', r: 720, deg: 130 },
  { name: 'Notch',  r: 380, deg: 200 }, { name: 'Sable',   r: 640, deg: 285 },
  { name: 'Moth',   r: 820, deg: 355 },
];
export const TIDE_BELLS = [
  { r: 845, deg: 55 }, { r: 850, deg: 115 }, { r: 845, deg: 175 },
  { r: 850, deg: 235 }, { r: 845, deg: 295 }, { r: 850, deg: 345 },
  { r: 838, deg: 85 },
];

// What the town learns about Juno. Each habit, once noticed, changes a price,
// a line or a shortcut — and the panel on the cover lists them x/8.
export const TOWN_LEARNS = [
  { id: 'orchard-cut',  text: 'Orchard shortcut → the plum cart follows your line (−10%)' },
  { id: 'trike-rider',  text: 'Trike rider → Gust oils the causeway gate (+20% faster)' },
  { id: 'tide-waiter',  text: 'Tide-waiter → Tomas holds the ferry 3 min past the bell' },
  { id: 'bell-ringer',  text: 'Bell-ringer → Anselm leaves the chapel rope down' },
  { id: 'lamp-keeper',  text: 'Lamp-keeper → Wren refills your oil free, daily' },
  { id: 'cat-friend',   text: 'Cat friend → Pilot rides the basket, points at bells' },
  { id: 'heavy-hauler', text: 'Heavy hauler → Old Fen stamps parcels “trusted”' },
  { id: 'night-owl',    text: 'Night owl → Nina leaves a lantern in the window' },
];

export const TOTALS_LINE =
  '6 quarters × 12 parcels × 4 tides × 3 lights = 864 rounds · 24 landmarks · 18 townsfolk · 9 lamps · 5 cats · 7 tide-bells';
