// HUD for Wheelwright's Tide: progress pills, the turning minimap, the task
// card, the priced forecast table, what the town has learned, the PLAN line
// and the bottom totals strip. Panels hug the edges; the town stays centre.

import { DISC_R, QUARTERS, LANDMARKS, TOWN_LEARNS } from './data.js';
import { DEG } from './world.js';
import { roundRect } from './render.js';
import {
  ALMANAC_TOTALS, chainLinks, chainHeadline, parcelKind,
  journalLines, skyTable, festivalLedger, signedMetres,
} from './almanac.js';

const INK = '#33241a', PAPER = 'rgba(255,248,230,0.94)', RED = '#b23a1e';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; roundRect(ctx, x + 4, y + 6, w, h, 14); ctx.fill();
  ctx.fillStyle = PAPER; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(110,74,47,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, font, color = INK, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function drawHud(ctx, world, view, ui) {
  const { w, h } = view;
  // Title block, top-left.
  panel(ctx, 14, 12, 452, 74);
  text(ctx, "WHEELWRIGHT'S TIDE", 30, 44, '800 27px Georgia, serif', RED);
  text(ctx, 'the town that turns · every parcel turns it 60°', 30, 68, '600 14.5px system-ui', '#6b5138');

  // Progress pills, top-centre.
  const prog = world.progress();
  const pills = [
    `📦 parcels ${prog.parcels}`, `🏮 lamps ${prog.lamps}`, `🐱 cats ${prog.cats}`,
    `🔔 tide-bells ${prog.bells}`, `🧠 town learned ${prog.learned}`,
    `🪙 ${world.coins}`, `🛢 oil ${world.oil.toFixed(1)} L`,
  ];
  let px = 480, py = 14;
  ctx.font = '700 15px system-ui';
  for (const pill of pills) {
    const tw = ctx.measureText(pill).width + 20;
    if (px + tw > w - 244) { px = 480; py += 38; }
    ctx.fillStyle = 'rgba(38,38,44,0.82)'; roundRect(ctx, px, py, tw, 31, 15); ctx.fill();
    text(ctx, pill, px + tw / 2, py + 21, '700 15px system-ui', '#fff6dd', 'center');
    px += tw + 8;
  }
  // Clock, tide, front and notch pill under the title.
  const depth = world.depthAt(DISC_R - 30);
  panel(ctx, 14, 94, 452, 40);
  text(ctx, `🕗 ${world.clockText()}${world.dark ? ' · night' : world.dusk ? ' · dusk' : ''}   🌊 TIDE ${world.tide().toFixed(2)} m ${world.tideTrend()}   ${depth > 0 ? `ring under ${depth.toFixed(2)} m` : 'ring dry'}   ⚙ NOTCH ${world.notch}/6`,
    28, 120, '700 15.5px system-ui');

  drawMinimap(ctx, world, w - 232, 12, 218);
  drawTaskCard(ctx, world, 14, 142);
  if (ui.showForecast) drawForecast(ctx, world, w - 470, h - 372);
  if (ui.showLearned) drawLearned(ctx, world, 14, h - 326);
  if (ui.showAlmanac) drawAlmanac(ctx, world, w / 2 - 330, 118);
  drawLog(ctx, world, w);

  if (world.turning) {
    ctx.fillStyle = 'rgba(178,58,30,0.92)';
    roundRect(ctx, w / 2 - 330, 96, 660, 52, 14); ctx.fill();
    text(ctx, `🔔 THE TOWN IS TURNING → NOTCH ${world.notch} · everything moves 60°`,
      w / 2, 130, '800 20px system-ui', '#fff6dd', 'center');
  }
  // PLAN line with exact consequences, then the totals strip.
  ctx.fillStyle = 'rgba(38,38,44,0.88)'; ctx.fillRect(0, h - 66, w, 34);
  text(ctx, world.planLine(), 18, h - 43, '700 16.5px system-ui', '#ffd97a');
  ctx.fillStyle = '#33241a'; ctx.fillRect(0, h - 32, w, 32);
  text(ctx, ALMANAC_TOTALS, w / 2, h - 11, '700 15px system-ui', '#fff6dd', 'center');
  ctx.fillStyle = 'rgba(38,38,44,0.72)';
  roundRect(ctx, w - 470, 270, 456, 52, 13); ctx.fill();
  text(ctx, 'WASD move · SHIFT run · F trike · E interact · B bell',
    w - 242, 291, '600 13px system-ui', 'rgba(255,246,221,0.95)', 'center');
  text(ctx, 'TAB forecast · L learned · J almanac · M mute · P pause',
    w - 242, 312, '600 13px system-ui', 'rgba(255,246,221,0.95)', 'center');
}

function drawMinimap(ctx, world, x, y, size) {
  panel(ctx, x, y, size, size + 34);
  text(ctx, 'MAP — the disc as it sits now', x + size / 2, y + 24, '800 14px system-ui', RED, 'center');
  const cx = x + size / 2, cy = y + 34 + size / 2 - 8, R = size / 2 - 16;
  ctx.fillStyle = '#3d8fa8'; ctx.beginPath(); ctx.arc(cx, cy, R + 8, 0, Math.PI * 2); ctx.fill();
  for (let q = 0; q < 6; q++) {
    const a0 = (world.wheelDeg + q * 60) * DEG;
    ctx.fillStyle = QUARTERS[q].ground;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a0 + 60 * DEG); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,60,35,0.6)'; ctx.lineWidth = 1.6;
  for (const r of [300, 560, 800]) { ctx.beginPath(); ctx.arc(cx, cy, R * r / DISC_R, 0, Math.PI * 2); ctx.stroke(); }
  // Fixed causeway: east, always east, whatever the notch.
  ctx.fillStyle = '#9a8a72'; ctx.fillRect(cx + R - 4, cy - 5, 26, 10);
  text(ctx, 'dock→', x + size - 6, cy - 10, '700 11px system-ui', INK, 'right');
  for (const lm of LANDMARKS) {
    const p = world.landmarkPos(lm);
    ctx.fillStyle = QUARTERS[lm.q].accent;
    ctx.beginPath(); ctx.arc(cx + p.x / DISC_R * R, cy + p.y / DISC_R * R, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  const t = world.target();
  if (t) {
    ctx.strokeStyle = '#d94f30'; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(cx + world.player.x / DISC_R * R, cy + world.player.y / DISC_R * R);
    ctx.lineTo(cx + t.pos.x / DISC_R * R, cy + t.pos.y / DISC_R * R); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#d94f30';
    ctx.beginPath(); ctx.arc(cx + t.pos.x / DISC_R * R, cy + t.pos.y / DISC_R * R, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f2b61e'; ctx.strokeStyle = '#33241a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx + world.player.x / DISC_R * R, cy + world.player.y / DISC_R * R, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, 'Juno', cx + world.player.x / DISC_R * R, cy + world.player.y / DISC_R * R - 12, '800 12px system-ui', INK, 'center');
  text(ctx, `notch ${world.notch} · tide ${world.tide().toFixed(2)} m`, cx, y + size + 26, '700 13px system-ui', '#6b5138', 'center');
}

function drawTaskCard(ctx, world, x, y) {
  const t = world.target();
  panel(ctx, x, y, 452, t ? 172 : 128);
  if (!t) {
    text(ctx, '🎉 ALL 12 PARCELS DELIVERED', x + 16, y + 34, '800 19px system-ui', RED);
    text(ctx, 'Ring in the festival at the Wheel Chapel.', x + 16, y + 60, '600 15px system-ui');
    drawChainStrip(ctx, world, x + 16, y + 78);
    return;
  }
  const rules = parcelKind(world.parcelIndex);
  text(ctx, t.phase === 'collect'
    ? `${rules.badge} PARCEL ${world.parcelIndex + 1}/12 — COLLECT · ${rules.label.toUpperCase()}`
    : `${rules.badge} PARCEL ${world.parcelIndex + 1}/12 — DELIVER · ${rules.label.toUpperCase()}`,
    x + 16, y + 30, '800 17px system-ui', RED);
  const careLine = world.carrying && rules.kind === 'fragile'
    ? `fragile condition ${Math.round(world.parcelCare.condition)}% — 90%+ pays +6, fords and running wear it`
    : world.carrying && rules.kind === 'timed' && world.parcelCare.deadline !== null
      ? `market bell ${world.clockTextAt(world.parcelCare.deadline)} — early +5, late decays 1 per 10 min`
      : rules.care;
  const lines = [
    `${t.parcel.item} (${t.parcel.kg} kg)`,
    t.phase === 'collect'
      ? `from ${t.person.name}, ${t.person.job} — follow the red route`
      : `to ${t.person.name}, ${t.person.job} — hand-over turns the town 60°`,
    careLine,
    `oil, two exact uses: 0.5 L a lamp · 0.4 L a shortcut ring`,
  ];
  lines.forEach((line, i) => text(ctx, line, x + 16, y + 54 + i * 21, '600 14px system-ui'));
  drawChainStrip(ctx, world, x + 16, y + 140);
}

// The parcel chain as twelve links in a row: finished links checked
// off, the link in hand lit red, the rest waiting their turn. Each link
// carries the initials of the neighbour it ends with, so the strip is
// the rounds themselves — who is done, who is next, who is last.
function drawChainStrip(ctx, world, x, y) {
  const links = chainLinks(world.delivered, world.parcelIndex, world.carrying);
  const cell = 33, gap = 2;
  links.forEach((link, i) => {
    const cx = x + i * (cell + gap);
    const done = link.state === 'done';
    const current = link.state === 'carrying' || link.state === 'collect';
    ctx.fillStyle = done ? '#4e8c3a' : current ? RED : 'rgba(110,74,47,0.22)';
    roundRect(ctx, cx, y, cell, 26, 7); ctx.fill();
    if (current) {
      ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2.4;
      roundRect(ctx, cx, y, cell, 26, 7); ctx.stroke();
    }
    text(ctx, done ? '✓' : link.toInitials, cx + cell / 2, y + 18,
      '800 12.5px system-ui', done || current ? '#fff6dd' : '#7a5c3e', 'center');
    if (i < links.length - 1) {
      text(ctx, '›', cx + cell + gap / 2, y + 18, '800 13px system-ui', '#7a5c3e', 'center');
    }
  });
}

function drawForecast(ctx, world, x, y) {
  const rows = world.forecast();
  panel(ctx, x, y, 456, 302);
  text(ctx, 'FORECAST — five ways there, priced exactly', x + 16, y + 28, '800 16px system-ui', RED);
  rows.forEach((row, i) => {
    const ry = y + 56 + i * 50;
    text(ctx, row.how, x + 16, ry, '800 14.5px system-ui');
    text(ctx, row.price, x + 16, ry + 18, '600 13px system-ui', '#4a3826');
    text(ctx, `↳ ${row.meta}`, x + 16, ry + 35, 'italic 600 12px system-ui', '#7a5c3e');
  });
}

function drawLearned(ctx, world, x, y) {
  panel(ctx, x, y, 456, 240);
  text(ctx, `WHAT THE TOWN HAS LEARNED · ${world.learned.size}/8`, x + 16, y + 28, '800 16px system-ui', RED);
  TOWN_LEARNS.forEach((row, i) => {
    const known = world.learned.has(row.id);
    const ry = y + 56 + i * 23;
    text(ctx, known ? '✓' : '·', x + 16, ry, '800 15px system-ui', known ? '#4e8c3a' : '#b8a888');
    text(ctx, known ? row.text : 'a habit the town has not noticed yet…', x + 38, ry,
      '600 12.8px system-ui', known ? INK : '#a08b6d');
  });
}

function drawLog(ctx, world, w) {
  const lines = world.log.slice(0, 2);
  ctx.font = '600 13px system-ui';
  lines.forEach((entry, i) => {
    const s = `${entry.at}  ${entry.text}`;
    const tw = Math.min(ctx.measureText(s).width + 22, 620);
    ctx.fillStyle = `rgba(38,38,44,${0.8 - i * 0.22})`;
    roundRect(ctx, 14, 322 + i * 30, tw, 25, 8); ctx.fill();
    text(ctx, s, 25, 339 + i * 30, '600 13px system-ui', '#fff6dd');
  });
  void w;
}

function wrap(ctx, s, x, y, maxW, font, color) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = s.split(' '); let line = '';
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, y); return; }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), x, y);
}

// The almanac page (J): Juno's journal for right now, the sky-table of
// coming fronts, and the festival ledger — the three lists a tide-warden
// checks before choosing a route. Drawn centre-frame, over the town,
// because reading it is a deliberate stop.
function drawAlmanac(ctx, world, x, y) {
  panel(ctx, x, y, 660, 500);
  text(ctx, '📖 THE TOWN ALMANAC', x + 24, y + 38, '800 22px Georgia, serif', RED);
  text(ctx, chainHeadline(world.delivered, world.parcelIndex, world.carrying, world.notch),
    x + 24, y + 62, '700 13.5px system-ui', '#6b5138');
  const journal = journalLines(world);
  journal.forEach((line, i) => {
    text(ctx, line, x + 24, y + 90 + i * 19, '600 14px system-ui');
  });
  const skyY = y + 90 + journal.length * 19 + 12;
  text(ctx, 'SKY-TABLE — fronts still to come', x + 24, skyY, '800 15px system-ui', RED);
  skyTable(world.clockMin, 4).forEach((row, i) => {
    const ry = skyY + 22 + i * 19;
    text(ctx, row.current ? '▶' : '·', x + 24, ry, '800 14px system-ui', RED);
    text(ctx, `${row.from}  ${row.name}`, x + 48, ry, '700 14px system-ui');
    text(ctx, `wind ${row.windKmh} km/h · tide ${signedMetres(row.tideOffset)}${row.rain > 0.02 ? ` · rain ${Math.round(row.rain * 100)}%` : ''}`,
      x + 300, ry, '600 13.5px system-ui', '#4a3826');
  });
  const ledger = festivalLedger({
    delivered: world.delivered,
    lampsLit: world.lampsLit.size,
    catsFound: world.catsFound.size,
    bellsFound: world.bellsFound.size,
    learned: world.learned.size,
  });
  const festY = skyY + 22 + 4 * 19 + 14;
  text(ctx, `🎉 FESTIVAL LEDGER — ${ledger.headline}`, x + 24, festY, '800 14.5px system-ui', RED);
  ledger.rows.forEach((row, i) => {
    const ry = festY + 21 + i * 18;
    text(ctx, row.done ? '✓' : '·', x + 24, ry, '800 14px system-ui', row.done ? '#4e8c3a' : '#b8a888');
    text(ctx, `${row.label} — ${row.detail}`, x + 48, ry, '600 13.5px system-ui',
      row.done ? INK : '#6b5138');
  });
  text(ctx, 'J closes the almanac', x + 660 - 24, y + 500 - 14, 'italic 600 12.5px system-ui', '#7a5c3e', 'right');
}

export function drawTitle(ctx, world, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(20,26,38,0.45)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 380, h / 2 - 196, 760, 392);
  text(ctx, "WHEELWRIGHT'S TIDE", w / 2, h / 2 - 118, '800 46px Georgia, serif', RED, 'center');
  text(ctx, 'the town that turns', w / 2, h / 2 - 82, 'italic 700 22px Georgia, serif', '#6b5138', 'center');
  const lines = [
    'Six quarters on one great wheel. You are Juno Pell, tide-warden.',
    'Carry 12 parcels across the town — every hand-over rings the chapel',
    'bell and the whole town turns 60°, streets, stalls and neighbours alike.',
    'The causeway never turns. The tide floods the outer ring to an exact',
    'depth, and named weather fronts push it higher or let it fall early.',
    'Fragile parcels rattle in the fords; timed ones race the market bell.',
    'Light 9 lamps, find 5 cats, ring 7 tide-bells, and mind what the',
    'town learns about the way you work.',
    '',
    'WASD / arrows move · SHIFT run · F ride Moth the trike · E interact',
    'B ring the bell (0.4 L oil) · TAB forecast · L learned · J almanac',
  ];
  lines.forEach((line, i) => text(ctx, line, w / 2, h / 2 - 40 + i * 26, '600 16.5px system-ui', INK, 'center'));
  text(ctx, 'Press ENTER to start the rounds', w / 2, h / 2 + 168, '800 20px system-ui', RED, 'center');
  void world;
}

export function drawEnd(ctx, world, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(20,26,38,0.5)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 360, h / 2 - 190, 720, 380);
  text(ctx, '🎉 THE FESTIVAL OF THE SIXTH NOTCH', w / 2, h / 2 - 112, '800 32px Georgia, serif', RED, 'center');
  const prog = world.progress();
  const ledger = festivalLedger({
    delivered: world.delivered,
    lampsLit: world.lampsLit.size,
    catsFound: world.catsFound.size,
    bellsFound: world.bellsFound.size,
    learned: world.learned.size,
  });
  const lines = [
    `All 12 parcels delivered. The town turned ${world.delivered} times for you,`,
    `and settled, this once, with every quarter facing home.`,
    '',
    `lamps lit ${prog.lamps} · cats found ${prog.cats} · tide-bells ${prog.bells}`,
    `the town learned ${prog.learned} of your habits · coins ${world.coins} · oil ${world.oil.toFixed(1)} L left`,
    `finished at ${world.clockText()} under the ${world.weather.front.name.toLowerCase()}, ` +
      `tide ${world.tide().toFixed(2)} m, notch ${world.notch}`,
    ledger.headline + '.',
    '',
    'Press R to run the rounds again on a fresh wheel.',
  ];
  lines.forEach((line, i) => text(ctx, line, w / 2, h / 2 - 58 + i * 28, '600 17px system-ui', INK, 'center'));
}
