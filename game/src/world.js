// World model for Wheelwright's Tide. No DOM in here: the same module runs
// in the browser and under Node for the headless simulation check.
//
// The two state variables that own the game:
//   WHEEL NOTCH — which of the six 60-degree turns the town disc sits at.
//     Every parcel hand-over rings the chapel bell and the disc turns one
//     notch, carrying streets, stalls and people with it. The causeway and
//     the tide gauge are fixed to the mainland, so routes truly change.
//   TIDE (metres) — a slow sine. The outer ring road floods first; depth on
//     a street is exact, the trike stops at 0.25 m of water, wading slows
//     Juno by a priced percentage, and the forecast table quotes all of it.

import { DISC_R, LANDMARKS, PEOPLE, PARCELS, LAMPS, CATS, TIDE_BELLS, TOWN_LEARNS } from './data.js';
import { frontAt, parcelKind, deliveryBonus, fragileWear, signedMetres } from './almanac.js';

export const DEG = Math.PI / 180;
export const polar = (r, deg) => ({ x: r * Math.cos(deg * DEG), y: r * Math.sin(deg * DEG) });
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const SPEEDS = { walk: 150, run: 235, trike: 360 }; // world units / second
export const TRIKE_MAX_DEPTH = 0.25; // metres of water the trike can ford
export const FLOOD_R = 740;          // radius where streets start to flood
export const CAUSEWAY = { x0: DISC_R - 10, x1: 1280, half: 46 }; // fixed, east

export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id); }
export function personById(id) { return PEOPLE.find((p) => p.id === id); }

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.time = 0;              // seconds of play
    this.clockMin = 8 * 60 + 20; // town clock, starts 08:20
    this.notch = 0;             // settled wheel notch 0..5
    this.wheelDeg = 0;          // animated wheel angle, degrees
    this.wheelTarget = 0;
    this.turning = false;
    this.tidePhase = 0.32;      // 0..1 through the tide cycle
    this.oil = 6.0;             // litres of lamp oil (two exact uses)
    this.coins = 14;
    this.parcelIndex = 0;       // next parcel in the chain
    this.carrying = false;
    this.delivered = 0;
    this.lampsLit = new Set();
    this.catsFound = new Set();
    this.bellsFound = new Set();
    this.learned = new Set();
    this.habits = { orchard: 0, trike: 0, waited: 0, rang: 0, night: 0, heavy: 0 };
    // Almanac state: the front owning the sky, the care the parcel in
    // hand is owed, and the festival that waits on the twelfth link.
    this.weather = frontAt(this.clockMin);
    this.parcelCare = { condition: 100, pickedAt: null, deadline: null, warned: false };
    this.festival = { started: false, timer: 0 };
    this.log = [];
    this.player = { x: 120, y: 60, vx: 0, vy: 0, face: 1, moving: 0, onTrike: false };
    this.trike = { x: 190, y: 110, face: 1 };
    this.people = PEOPLE.map((p, i) => {
      const home = landmarkById(p.home);
      return { ...p, r: home.r + (i % 3) * 26 - 26, deg: home.deg + (i % 5) * 4 - 8,
               wander: (seed * 37 + i * 61) % 360, speed: 0.55 + (i % 4) * 0.14 };
    });
    this.say('08:20 — the wheel sits at notch 0. First parcel: Mara Venn, Plum Cart Corner.');
  }

  say(text) {
    this.log.unshift({ at: this.clockText(), text });
    if (this.log.length > 40) this.log.pop();
  }
  clockText() {
    const h = Math.floor(this.clockMin / 60) % 24, m = Math.floor(this.clockMin % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  // The same town clock, read at a future minute — deadlines, ferry
  // times and front arrivals are all quoted this way.
  clockTextAt(clockMin) {
    const minute = ((Math.floor(clockMin) % 1440) + 1440) % 1440;
    const h = Math.floor(minute / 60), m = minute % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  get dark() { const h = (this.clockMin / 60) % 24; return h >= 18.4 || h < 6.2; }
  get dusk() { const h = (this.clockMin / 60) % 24; return h >= 16.8 && h < 18.4; }

  // Tide height in metres: the astronomical cycle (0.4 .. 2.6, one full
  // turn every 6 town hours) plus the weather front's exact push. A
  // harbour squall stands the sea 0.18 m higher than the table; a dusk
  // calm lets it fall 0.10 m early. Clamped so no front drowns the axle.
  tide() {
    const table = 1.5 + 1.1 * Math.sin(this.tidePhase * Math.PI * 2);
    const pushed = table + (this.weather ? this.weather.front.tideOffset : 0);
    return Math.max(0.2, Math.min(2.9, pushed));
  }
  // The sky right now, refreshed from the town clock. Announced when it
  // changes, because a new front reprices every route in the forecast.
  refreshWeather(announce = false) {
    const sky = frontAt(this.clockMin);
    if (this.weather && sky.front.id !== this.weather.front.id) {
      if (announce) {
        this.say(`🌦 ${sky.front.name} rolls in — wind ${sky.front.windKmh} km/h, ` +
          `tide ${signedMetres(sky.front.tideOffset)} against the table. ${sky.front.note}.`);
      }
    }
    this.weather = sky;
    return sky;
  }
  tideTrend() { return Math.cos(this.tidePhase * Math.PI * 2) >= 0 ? 'rising' : 'falling'; }
  // Exact water depth on a street at radius r (metres, 0 when dry).
  depthAt(r) {
    if (r > DISC_R) return this.causewayDepth();
    if (r < FLOOD_R) return 0;
    const streetLevel = 1.15 + (DISC_R - r) / (DISC_R - FLOOD_R) * 0.85;
    return Math.max(0, this.tide() - streetLevel);
  }
  causewayDepth() { return Math.max(0, this.tide() - 1.9); }

  posOf(polarPos) { return polar(polarPos.r, polarPos.deg + this.wheelDeg); }
  landmarkPos(lm) { return this.posOf(lm); }
  personPos(p) { return this.posOf(p); }

  currentParcel() { return PARCELS[this.parcelIndex] ?? null; }
  target() {
    const parcel = this.currentParcel();
    if (!parcel) return null;
    const person = personById(this.carrying ? parcel.to : parcel.from);
    const live = this.people.find((p) => p.id === person.id);
    return { person: live, pos: this.personPos(live), parcel, phase: this.carrying ? 'deliver' : 'collect' };
  }

  // Ring the chapel bell: the whole disc turns one notch, carrying Juno too
  // when she stands on it. Costs nothing after a hand-over; a manual ring
  // for a shortcut burns 0.4 L of oil to work the winch lamps.
  ringBell(reason, manual = false) {
    if (this.turning) return false;
    if (manual) {
      if (this.oil < 0.4) { this.say('Not enough oil to work the winch lamps (needs 0.4 L).'); return false; }
      this.oil = +(this.oil - 0.4).toFixed(2);
      this.habits.rang += 1;
      this.learn('bell-ringer');
    }
    this.turning = true;
    this.wheelTarget += 60;
    this.notch = (this.notch + 1) % 6;
    this.say(`🔔 The chapel bell rings (${reason}) — the whole town turns to notch ${this.notch}.`);
    return true;
  }
  learn(id) {
    if (this.learned.has(id)) return;
    this.learned.add(id);
    const row = TOWN_LEARNS.find((t) => t.id === id);
    if (row) this.say(`The town has learned: ${row.text}`);
  }

  interact() {
    const t = this.target();
    if (t && dist(this.player, t.pos) < 95) {
      if (!this.carrying) {
        this.carrying = true;
        const rules = parcelKind(this.parcelIndex);
        this.parcelCare = {
          condition: 100,
          pickedAt: this.clockMin,
          deadline: rules.deadlineMin ? this.clockMin + rules.deadlineMin : null,
          warned: false,
        };
        this.say(`Collected ${t.parcel.item} (${t.parcel.kg} kg, ${rules.badge} ${rules.label}) from ${t.person.name}. ` +
          `Carry it to ${personById(t.parcel.to).name} — ${rules.care}.`);
        if (this.parcelCare.deadline !== null) {
          this.say(`⏳ Market bell at ${this.clockTextAt(this.parcelCare.deadline)}; early is worth +5 coins.`);
        }
        if (t.parcel.kg >= 10) { this.habits.heavy += 1; if (this.habits.heavy >= 2) this.learn('heavy-hauler'); }
        return 'collect';
      }
      this.carrying = false;
      const bonus = deliveryBonus(this.parcelIndex, this.parcelCare, this.clockMin);
      this.delivered += 1;
      this.parcelIndex += 1;
      const pay = 4 + t.parcel.kg + bonus.coins;
      this.coins += pay;
      this.say(`Delivered ${t.parcel.item} to ${t.person.name} (+${pay} coins, ${this.delivered}/12) — ${bonus.why}.`);
      this.parcelCare = { condition: 100, pickedAt: null, deadline: null, warned: false };
      if (this.delivered >= PARCELS.length && !this.festival.started) {
        this.festival.started = true;
        this.festival.timer = 0;
        this.say('🎉 The twelfth hand-over. Lanterns rise over the disc — the Festival of the Sixth Notch begins.');
      }
      this.ringBell('parcel hand-over');
      return 'deliver';
    }
    // Lamps, cats and tide-bells are close-range interactions too.
    for (let i = 0; i < LAMPS.length; i++) {
      if (!this.lampsLit.has(i) && dist(this.player, this.posOf(LAMPS[i])) < 80) {
        if (this.oil < 0.5) { this.say('A lamp needs 0.5 L of oil; Wren Ilves sells it at the Lamp Store.'); return 'lamp-dry'; }
        this.oil = +(this.oil - 0.5).toFixed(2);
        this.lampsLit.add(i);
        this.say(`Lamp ${this.lampsLit.size}/9 lit (−0.5 L oil, ${this.oil.toFixed(1)} L left).`);
        if (this.lampsLit.size >= 5) this.learn('lamp-keeper');
        return 'lamp';
      }
    }
    for (let i = 0; i < CATS.length; i++) {
      if (!this.catsFound.has(i) && dist(this.player, this.posOf(CATS[i])) < 80) {
        this.catsFound.add(i);
        this.say(`Found ${CATS[i].name} the cat (${this.catsFound.size}/5). ${CATS[i].name} rides the wheel like everyone.`);
        if (this.catsFound.size >= 3) this.learn('cat-friend');
        return 'cat';
      }
    }
    for (let i = 0; i < TIDE_BELLS.length; i++) {
      if (!this.bellsFound.has(i) && dist(this.player, this.posOf(TIDE_BELLS[i])) < 80) {
        if (this.depthAt(TIDE_BELLS[i].r) > 0.15) { this.say('That tide-bell is under water; come back as the tide falls.'); return 'bell-wet'; }
        this.bellsFound.add(i);
        this.coins += 6;
        this.say(`Tide-bell ${this.bellsFound.size}/7 rung at the waterline (+6 coins).`);
        return 'tide-bell';
      }
    }
    return null;
  }

  toggleTrike() {
    const p = this.player;
    if (p.onTrike) { p.onTrike = false; this.trike = { x: p.x, y: p.y, face: p.face }; this.say('Parked Moth the trike.'); return true; }
    if (dist(p, this.trike) > 110) { this.say('Moth the trike is not beside you.'); return false; }
    const depth = this.depthAt(Math.hypot(p.x, p.y));
    if (depth > TRIKE_MAX_DEPTH) { this.say(`Too deep for the trike here: ${depth.toFixed(2)} m (limit ${TRIKE_MAX_DEPTH} m). Wade, or wait.`); return false; }
    p.onTrike = true;
    this.habits.trike += 1;
    if (this.habits.trike >= 3) this.learn('trike-rider');
    this.say('On Moth the cargo trike — 360 u/s on dry streets, stopped by 0.25 m of water.');
    return true;
  }

  // The forecast table: four priced ways to reach the current target, each
  // with exact minutes, water depth on the line, oil cost, and what the
  // choice teaches the town (the meta-cost column).
  forecast() {
    const t = this.target();
    if (!t) return [];
    const d = dist(this.player, t.pos);
    const rOut = Math.max(Math.hypot(this.player.x, this.player.y), Math.hypot(t.pos.x, t.pos.y));
    const depth = this.depthAt(rOut);
    const mins = (speed) => (d / speed).toFixed(1); // town minutes (1 s of play = 1 town minute)
    const wade = depth > 0 ? Math.min(65, Math.round(depth * 90)) : 0;
    const rows = [
      { how: 'Walk it', price: `${mins(SPEEDS.walk * Math.max(0.35, 1 - wade / 130))} min · ${depth > 0 ? `wade ${depth.toFixed(2)} m, −${wade}% pace` : 'dry streets'}`,
        meta: 'teaches the town nothing new' },
      { how: 'Ride Moth (trike)', price: depth > TRIKE_MAX_DEPTH
          ? `BLOCKED — ${depth.toFixed(2)} m on the line (limit ${TRIKE_MAX_DEPTH} m)`
          : `${mins(SPEEDS.trike)} min · fords ${depth.toFixed(2)} m of the ${TRIKE_MAX_DEPTH} m limit`,
        meta: 'Mara notes you ride; her cart follows your line' },
      { how: 'Wait for the tide', price: this.minutesToDepth(0.1) === 0
          ? `no wait — already under 0.10 m (tide ${this.tide().toFixed(2)} m, ${this.tideTrend()})`
          : `${this.minutesToDepth(0.1)} min until under 0.10 m (tide ${this.tide().toFixed(2)} m, ${this.tideTrend()})`,
        meta: 'Tomas holds the ferry 3 min for tide-waiters' },
      { how: 'Ring the bell first', price: `route ${Math.round(d)} → ${Math.round(this.routeAfterTurn())} u · 0.4 L winch oil`,
        meta: 'Anselm leaves the chapel rope down for ringers' },
      { how: `Mind the front — ${this.weather.front.name}`,
        price: `wind ${this.weather.front.windKmh} km/h · tide ${signedMetres(this.weather.front.tideOffset)} · ` +
          `${this.weather.next.name} in ${this.weather.minsLeft} min (${signedMetres(this.weather.next.tideOffset)})`,
        meta: this.weather.front.note },
    ];
    return rows;
  }
  minutesToDepth(maxDepth) {
    // Priced with the fronts included: each future minute reads the
    // front that will own its sky, so waiting out a squall is quoted
    // differently from waiting out the tide alone.
    for (let m = 0; m <= 360; m += 5) {
      const phase = this.tidePhase + m / 360;
      const table = 1.5 + 1.1 * Math.sin(phase * Math.PI * 2);
      const pushed = table + frontAt(this.clockMin + m).front.tideOffset;
      if (Math.max(0, pushed - 1.15) <= maxDepth) return m;
    }
    return 360;
  }
  routeAfterTurn() {
    const t = this.target();
    if (!t) return 0;
    const turned = polar(t.person.r, t.person.deg + this.wheelDeg + 60);
    return dist(this.player, turned);
  }
  planLine() {
    const t = this.target();
    if (!t) return 'PLAN: all 12 parcels delivered — light the last lamps and ring in the festival.';
    const d = Math.round(dist(this.player, t.pos));
    const depth = this.depthAt(Math.max(Math.hypot(this.player.x, this.player.y), Math.hypot(t.pos.x, t.pos.y)));
    const verb = this.carrying ? `deliver ${t.parcel.item} to ${t.person.name}` : `collect ${t.parcel.item} from ${t.person.name}`;
    const rules = parcelKind(this.parcelIndex);
    const care = !this.carrying ? ''
      : rules.kind === 'fragile' ? `, fragile at ${Math.round(this.parcelCare.condition)}%`
      : rules.kind === 'timed' && this.parcelCare.deadline !== null
        ? `, market bell ${this.clockTextAt(this.parcelCare.deadline)}`
        : '';
    return `PLAN: ${verb} — ${d} u ${this.bearing(t.pos)}, ${depth > 0 ? `${depth.toFixed(2)} m of water on the outer ring` : 'streets dry'}, ` +
      `tide ${this.tide().toFixed(2)} m ${this.tideTrend()}, ${this.weather.front.name.toLowerCase()} ` +
      `(${signedMetres(this.weather.front.tideOffset)}), notch ${this.notch}${care}.`;
  }
  bearing(pos) {
    const names = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
    const a = Math.atan2(pos.y - this.player.y, pos.x - this.player.x) / DEG;
    return names[Math.round(((a % 360) + 360) % 360 / 45) % 8];
  }

  step(dt, input = {}) {
    this.time += dt;
    this.clockMin += dt * 1.0; // 1 real second = 1 town minute
    this.tidePhase = (this.tidePhase + dt / 360) % 1;
    this.refreshWeather(true);
    if (this.festival.started) this.festival.timer += dt;
    if (this.dark && (input.x || input.y)) { this.habits.night += dt; if (this.habits.night > 20) this.learn('night-owl'); }
    // The parcel in hand keeps its own ledger: fragile cargo wears in
    // ford water and at a run, timed cargo warns once as its market
    // bell comes inside half an hour.
    if (this.carrying) {
      const rules = parcelKind(this.parcelIndex);
      if (rules.kind === 'fragile') {
        const depthHere = this.depthAt(Math.hypot(this.player.x, this.player.y));
        const wear = fragileWear({
          onTrike: this.player.onTrike,
          running: Boolean(input.run && (input.x || input.y)),
          depth: depthHere,
        });
        if (wear > 0) {
          const before = this.parcelCare.condition;
          this.parcelCare.condition = Math.max(0, before - wear * dt);
          if (before >= 90 && this.parcelCare.condition < 90) {
            this.say('🫙 The fragile parcel rattles — condition under 90%, the +6 is gone.');
          } else if (before >= 70 && this.parcelCare.condition < 70) {
            this.say('🫙 A corner knocks inside the crate — condition under 70%.');
          }
        }
      }
      if (rules.kind === 'timed' && this.parcelCare.deadline !== null && !this.parcelCare.warned) {
        const left = this.parcelCare.deadline - this.clockMin;
        if (left <= 30 && left > 0) {
          this.parcelCare.warned = true;
          this.say(`⏳ Market bell in ${Math.ceil(left)} min — the timed bonus is still whole.`);
        }
      }
    }

    if (this.turning) {
      const before = this.wheelDeg;
      const stepDeg = Math.min(15 * dt, this.wheelTarget - this.wheelDeg);
      this.wheelDeg += stepDeg;
      // Juno and the parked trike stand on the disc: carry them with it.
      for (const body of [this.player, this.trike]) {
        const r = Math.hypot(body.x, body.y);
        if (r < DISC_R && r > 1) {
          const a = Math.atan2(body.y, body.x) + stepDeg * DEG;
          body.x = r * Math.cos(a); body.y = r * Math.sin(a);
        }
      }
      if (this.wheelDeg >= this.wheelTarget) { this.turning = false; this.say(`The town settles at notch ${this.notch}. Streets, stalls and neighbours have all moved 60°.`); }
      void before;
    }

    const p = this.player;
    const ix = input.x ?? 0, iy = input.y ?? 0;
    const len = Math.hypot(ix, iy) || 1;
    let speed = p.onTrike ? SPEEDS.trike : (input.run ? SPEEDS.run : SPEEDS.walk);
    const r = Math.hypot(p.x, p.y);
    const depth = this.depthAt(r);
    if (p.onTrike && depth > TRIKE_MAX_DEPTH) speed = 0;
    else if (!p.onTrike && depth > 0) speed *= Math.max(0.35, 1 - depth * 0.9);
    if (ix || iy) {
      p.x += (ix / len) * speed * dt;
      p.y += (iy / len) * speed * dt;
      p.face = ix !== 0 ? Math.sign(ix) : p.face;
      p.moving = Math.min(1, p.moving + dt * 6);
      // Habit: crossing Orchard Steps (quarter 2 in disc space) teaches Mara.
      const discDeg = ((Math.atan2(p.y, p.x) / DEG - this.wheelDeg) % 360 + 360) % 360;
      if (discDeg >= 120 && discDeg < 180 && r > 300) { this.habits.orchard += dt; if (this.habits.orchard > 6) this.learn('orchard-cut'); }
    } else p.moving = Math.max(0, p.moving - dt * 6);

    // Keep Juno on the disc or the fixed causeway; the sea is not a street.
    const rr = Math.hypot(p.x, p.y);
    const onCauseway = p.x > CAUSEWAY.x0 && p.x < CAUSEWAY.x1 && Math.abs(p.y) < CAUSEWAY.half;
    if (rr > DISC_R - 24 && !onCauseway) {
      const s = (DISC_R - 24) / rr; p.x *= s; p.y *= s;
    }
    if (onCauseway && this.causewayDepth() > 0.35 && !p.onTrike) speed *= 0.6;
    // Building push-out so the town feels solid.
    for (const lm of LANDMARKS) {
      const lp = this.landmarkPos(lm);
      const d = dist(p, lp);
      const rad = lm.kind === 'stalls' ? 62 : 52;
      if (d < rad && d > 0.01) { p.x = lp.x + (p.x - lp.x) / d * rad; p.y = lp.y + (p.y - lp.y) / d * rad; }
    }
    if (p.onTrike) { this.trike.x = p.x; this.trike.y = p.y; this.trike.face = p.face; }

    // Townsfolk stroll their quarter; they ride the wheel with their homes.
    for (const person of this.people) {
      person.wander += dt * person.speed * 14;
      person.deg += Math.sin(person.wander * DEG) * dt * 0.55;
      person.r += Math.cos(person.wander * 0.7 * DEG) * dt * 2.2;
      person.r = Math.max(240, Math.min(830, person.r));
    }
  }

  get won() { return this.delivered >= PARCELS.length; }
  progress() {
    return {
      parcels: `${this.delivered}/12`, lamps: `${this.lampsLit.size}/9`,
      cats: `${this.catsFound.size}/5`, bells: `${this.bellsFound.size}/7`,
      learned: `${this.learned.size}/8`,
    };
  }
}
