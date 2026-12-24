// The Town Almanac for Wheelwright's Tide.
//
// Three systems live here, all of them priced in the open like the tide:
//   WEATHER FRONTS — named fronts roll over the harbour on a town-clock
//     timetable. Each front pushes the tide up or lets it fall by an exact
//     number of metres, carries a wind speed, and may bring rain that the
//     renderer draws over the disc. The forecast table quotes the front,
//     so a route priced at noon is not the route priced in a squall.
//   PARCEL KINDS — every parcel in the chain is standard, fragile, timed
//     or heavy. Fragile parcels lose condition when the trike fords water
//     or Juno runs with them; timed parcels carry a deadline in town
//     minutes and pay a bonus that decays exactly; heavy parcels already
//     teach the town, and now pay a hauling premium too.
//   THE FESTIVAL LEDGER — what the Festival of the Sixth Notch still
//     needs, checked line by line, so the end of the rounds is a list the
//     player can finish rather than a door that simply opens.
//
// Nothing here touches the DOM. The world model, the HUD and the headless
// simulation all read the same tables, so the numbers on the cover are
// the numbers the game actually charges.

import { PARCELS, PEOPLE } from './data.js';

// ---------------------------------------------------------------- fronts
// The timetable is by town clock. A front owns the sky from its start
// minute until the next front's start; after the last one the day wraps
// to the night calm. tideOffset is added to the astronomical tide, so a
// squall can drown a street the tide table alone called dry.
export const FRONTS = [
  { start: 0,    id: 'night-calm',   name: 'Night calm',    windKmh: 6,  tideOffset: -0.08, rain: 0.0,
    note: 'the harbour holds its breath; lamps carry far' },
  { start: 360,  id: 'dawn-fair',    name: 'Dawn fair',     windKmh: 11, tideOffset: 0.05,  rain: 0.0,
    note: 'first light on the axle, gulls over the ferry slip' },
  { start: 540,  id: 'harbour-breeze', name: 'Harbour breeze', windKmh: 19, tideOffset: 0.10, rain: 0.1,
    note: 'a working breeze; sails and washing both fill' },
  { start: 700,  id: 'kiln-haze',    name: 'Kiln haze',     windKmh: 8,  tideOffset: 0.0,   rain: 0.0,
    note: 'heat shimmer over Kilnworks, the tide left to itself' },
  { start: 780,  id: 'harbour-squall', name: 'Harbour squall', windKmh: 38, tideOffset: 0.18, rain: 0.65,
    note: 'rain slanting off the mainland; the sea stands 0.18 m higher' },
  { start: 875,  id: 'clearing',     name: 'Clearing',      windKmh: 14, tideOffset: -0.04, rain: 0.15,
    note: 'the squall spends itself; puddles keep the sky' },
  { start: 990,  id: 'slack-water',  name: 'Slack water',   windKmh: 9,  tideOffset: 0.0,   rain: 0.0,
    note: 'neither wind nor tide argues; the causeway decides' },
  { start: 1110, id: 'dusk-calm',    name: 'Dusk calm',     windKmh: 7,  tideOffset: -0.10, rain: 0.0,
    note: 'the sea lets go early; lamp-light doubles on wet stone' },
  { start: 1260, id: 'night-rain',   name: 'Night rain',    windKmh: 24, tideOffset: 0.12,  rain: 0.5,
    note: 'rain on the chapel roof, tide-bells muffled' },
];

// Which front owns the sky at a town-clock minute, how long it has left,
// and which front follows it. Pure and deterministic: the same minute
// always gives the same sky, in the browser and in the simulation.
export function frontAt(clockMin) {
  const minute = ((Math.floor(clockMin) % 1440) + 1440) % 1440;
  let index = 0;
  for (let i = 0; i < FRONTS.length; i++) {
    if (minute >= FRONTS[i].start) index = i;
  }
  const front = FRONTS[index];
  const next = FRONTS[(index + 1) % FRONTS.length];
  const endsAt = index + 1 < FRONTS.length ? next.start : next.start + 1440;
  const minsLeft = endsAt - minute;
  const span = endsAt - front.start;
  return {
    front,
    next,
    index,
    minsLeft,
    progress: span > 0 ? 1 - minsLeft / span : 0,
    label: `${front.name} · wind ${front.windKmh} km/h · tide ${signedMetres(front.tideOffset)}`,
  };
}

export function signedMetres(value) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '±';
  return `${sign}${Math.abs(value).toFixed(2)} m`;
}

// The next few fronts as a readable sky-table for the almanac panel:
// name, the clock time it arrives, and what it does to the water.
export function skyTable(clockMin, rows = 4) {
  const now = frontAt(clockMin);
  const out = [];
  let cursor = ((Math.floor(clockMin) % 1440) + 1440) % 1440;
  for (let i = 0; i < rows; i++) {
    const slot = frontAt(cursor);
    out.push({
      name: slot.front.name,
      from: clockLabel(cursor),
      windKmh: slot.front.windKmh,
      tideOffset: slot.front.tideOffset,
      rain: slot.front.rain,
      current: i === 0,
    });
    cursor = (cursor + slot.minsLeft) % 1440;
  }
  void now;
  return out;
}

export function clockLabel(clockMin) {
  const minute = ((Math.floor(clockMin) % 1440) + 1440) % 1440;
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ------------------------------------------------------------ parcel kinds
// The chain deals one kind per parcel, fixed by position so a returning
// player can plan: the tiles and the tide table are fragile, the herring
// and the cardamom are timed against the market bell, the rope and the
// sail are heavy, and the rest travel standard.
const KIND_BY_INDEX = [
  'standard', 'standard', 'fragile', 'standard',
  'fragile', 'heavy', 'standard', 'heavy',
  'standard', 'timed', 'timed', 'standard',
];

export const KIND_RULES = {
  standard: {
    label: 'standard', badge: '📦',
    care: 'no special care; the bell is the only deadline',
  },
  fragile: {
    label: 'fragile', badge: '🫙',
    care: 'condition falls in ford water and at a run; 90%+ pays +6',
  },
  timed: {
    label: 'timed', badge: '⏳',
    care: 'market bell deadline; early pays +5, each late 10 min −1',
  },
  heavy: {
    label: 'heavy', badge: '⚓',
    care: 'hauling premium +4, and Old Fen is watching',
  },
};

export function parcelKind(index) {
  const kind = KIND_BY_INDEX[index] ?? 'standard';
  const parcel = PARCELS[index] ?? null;
  return {
    kind,
    ...KIND_RULES[kind],
    // Timed parcels allow a generous but real window: the herring must
    // cross two quarters, the cardamom one, and the town will turn
    // under both of them on the way.
    deadlineMin: kind === 'timed' ? (index === 9 ? 150 : 110) : null,
    item: parcel ? parcel.item : null,
  };
}

// What a delivery actually pays, beyond the base 4 + kilograms. Kept as
// one pure function so the HUD can quote the bonus before Juno sets off
// and the world can charge exactly the quoted figure on arrival.
export function deliveryBonus(index, care, clockMin) {
  const rules = parcelKind(index);
  if (rules.kind === 'fragile') {
    const condition = care?.condition ?? 100;
    if (condition >= 90) return { coins: 6, why: `fragile, condition ${Math.round(condition)}% — unchipped` };
    if (condition >= 70) return { coins: 3, why: `fragile, condition ${Math.round(condition)}% — a corner knocked` };
    if (condition >= 50) return { coins: 0, why: `fragile, condition ${Math.round(condition)}% — rattling audibly` };
    return { coins: -2, why: `fragile, condition ${Math.round(condition)}% — opened at the weigh house` };
  }
  if (rules.kind === 'timed') {
    const deadline = care?.deadline ?? null;
    if (deadline === null) return { coins: 0, why: 'timed, but no bell was set' };
    const lateBy = Math.floor(clockMin - deadline);
    if (lateBy <= 0) return { coins: 5, why: `timed, ${-lateBy} min before the market bell` };
    const docked = Math.min(5, Math.floor(lateBy / 10) + 1);
    return { coins: 5 - docked, why: `timed, ${lateBy} min past the market bell (−${docked})` };
  }
  if (rules.kind === 'heavy') {
    return { coins: 4, why: 'heavy — hauling premium, stamped by Old Fen' };
  }
  return { coins: 0, why: 'standard parcel, standard thanks' };
}

// How fast a fragile parcel loses condition, per town minute, in the
// situation Juno is in right now. Dry streets at a walk cost nothing;
// the price list is short enough to memorise and exact enough to plan.
export function fragileWear({ onTrike, running, depth }) {
  let wear = 0;
  if (depth > 0.1) wear += onTrike ? 2.4 : 1.1;   // ford water slaps the crate
  if (running && !onTrike) wear += 0.9;            // a running carry rattles
  if (onTrike && depth > 0) wear += 0.6;           // wet cobbles under the wheels
  return wear;
}

// ------------------------------------------------------------- chain links
// The parcel chain as twelve links, for the progress strip on the cover:
// finished links checked off, the link in hand lit, the rest waiting —
// each one naming who hands to whom, so the strip proves the rounds are
// a chain of neighbours and not a counter.
export function chainLinks(delivered, parcelIndex, carrying) {
  return PARCELS.map((parcel, i) => {
    const from = PEOPLE.find((p) => p.id === parcel.from);
    const to = PEOPLE.find((p) => p.id === parcel.to);
    const state = i < delivered ? 'done'
      : i === parcelIndex ? (carrying ? 'carrying' : 'collect')
      : 'waiting';
    return {
      n: i + 1,
      item: parcel.item,
      kg: parcel.kg,
      kind: parcelKind(i).kind,
      badge: parcelKind(i).badge,
      fromName: from ? from.name : parcel.from,
      toName: to ? to.name : parcel.to,
      fromInitials: initials(from ? from.name : parcel.from),
      toInitials: initials(to ? to.name : parcel.to),
      state,
    };
  });
}

function initials(name) {
  return name.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase();
}

// One line naming the link in hand and the lock it opens: the next
// hand-over turns the town, so finishing this link is what moves every
// street the following link depends on.
export function chainHeadline(delivered, parcelIndex, carrying, notch) {
  if (delivered >= PARCELS.length) {
    return 'chain complete — twelve hand-overs, twelve turns of the town';
  }
  const link = chainLinks(delivered, parcelIndex, carrying)[parcelIndex];
  const verb = carrying ? `deliver to ${link.toName}` : `collect from ${link.fromName}`;
  return `link ${link.n}/12 ${link.badge} ${link.kind} — ${verb}; hand-over turns the town to notch ${(notch + 1) % 6}`;
}

// ---------------------------------------------------------- festival ledger
// The Festival of the Sixth Notch, as a checklist the town itself keeps.
// Parcels are the gate; lamps, cats, tide-bells and learned habits are
// the trimmings, each with its exact remaining count.
export function festivalLedger(state) {
  const rows = [
    {
      label: 'parcels delivered',
      done: state.delivered >= PARCELS.length,
      detail: `${state.delivered}/${PARCELS.length} — the gate of the festival`,
    },
    {
      label: 'lamps lit for the procession',
      done: state.lampsLit >= 9,
      detail: `${state.lampsLit}/9${state.lampsLit >= 9 ? ' — every street can see' : ` — ${9 - state.lampsLit} still dark`}`,
    },
    {
      label: 'cats found and counted',
      done: state.catsFound >= 5,
      detail: `${state.catsFound}/5${state.catsFound >= 5 ? ' — all five ride the wheel home' : ` — ${5 - state.catsFound} still hiding`}`,
    },
    {
      label: 'tide-bells rung',
      done: state.bellsFound >= 7,
      detail: `${state.bellsFound}/7${state.bellsFound >= 7 ? ' — the waterline has sung' : ` — ${7 - state.bellsFound} under the tide`}`,
    },
    {
      label: 'habits the town has learned',
      done: state.learned >= 8,
      detail: `${state.learned}/8${state.learned >= 8 ? ' — the town knows its warden' : ` — ${8 - state.learned} not yet noticed`}`,
    },
  ];
  const ready = rows[0].done;
  const trimmings = rows.slice(1).filter((row) => row.done).length;
  return {
    rows,
    ready,
    trimmings,
    headline: ready
      ? `the festival can begin — ${trimmings}/4 trimmings in place`
      : `the festival waits on the parcels — ${trimmings}/4 trimmings ready meanwhile`,
  };
}

// ------------------------------------------------------------ journal lines
// Juno's almanac page for right now: the sky, the water, the link in
// hand and the festival, written the way the Tide Library would file it.
// The HUD draws these lines verbatim; nothing is invented at draw time.
export function journalLines(world) {
  const sky = frontAt(world.clockMin);
  const ledger = festivalLedger({
    delivered: world.delivered,
    lampsLit: world.lampsLit.size,
    catsFound: world.catsFound.size,
    bellsFound: world.bellsFound.size,
    learned: world.learned.size,
  });
  const lines = [
    `${clockLabel(world.clockMin)} — ${sky.front.name.toLowerCase()} over the harbour, wind ${sky.front.windKmh} km/h.`,
    `  ${sky.front.note}.`,
    `  tide stands ${signedMetres(sky.front.tideOffset)} against the table; ${sky.next.name.toLowerCase()} in ${sky.minsLeft} min.`,
    `wheel at notch ${world.notch} of 6; the causeway, as ever, points east.`,
    chainHeadline(world.delivered, world.parcelIndex, world.carrying, world.notch) + '.',
  ];
  if (world.carrying && world.parcelCare) {
    const rules = parcelKind(world.parcelIndex);
    if (rules.kind === 'fragile') {
      lines.push(`  fragile cargo at ${Math.round(world.parcelCare.condition)}% condition — mind the fords.`);
    }
    if (rules.kind === 'timed' && world.parcelCare.deadline !== null) {
      const left = Math.floor(world.parcelCare.deadline - world.clockMin);
      lines.push(left >= 0
        ? `  market bell in ${left} min; early is worth +5.`
        : `  market bell went ${-left} min ago; the bonus is decaying.`);
    }
  }
  lines.push(ledger.headline + '.');
  lines.push(`purse ${world.coins} coins · oil ${world.oil.toFixed(1)} L · lamps ${world.lampsLit.size}/9.`);
  return lines;
}

// The multiplication the totals strip prints, kept beside the systems it
// counts so the strip can never drift from the game: quarters, parcels,
// fronts in a day, and the three lights (dawn, day, lamp-lit night).
export const ALMANAC_TOTALS =
  `6 quarters × 12 parcels × ${FRONTS.length} weather fronts × 3 lights = ${6 * 12 * FRONTS.length * 3} rounds` +
  ' · 24 landmarks · 18 townsfolk · 9 lamps · 5 cats · 7 tide-bells';
