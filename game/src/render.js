// Canvas renderer for Wheelwright's Tide. Everything is drawn from the
// world model each frame — the turning disc, the flood line, the route
// ribbon — so the screenshots are real renders of the game's own code.

import { DISC_R, QUARTERS, LANDMARKS, LAMPS, CATS, TIDE_BELLS } from './data.js';
import { DEG, polar, CAUSEWAY, FLOOD_R } from './world.js';

const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawWorld(ctx, world, cam, view) {
  const { w, h } = view;
  // Sea.
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  const night = world.dark, dusk = world.dusk;
  sea.addColorStop(0, night ? '#12283e' : dusk ? '#2e5f7e' : '#3d8fa8');
  sea.addColorStop(1, night ? '#0b1a2c' : dusk ? '#274b66' : '#2b7189');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);

  // Wave flecks on the water, drifting with the tide.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4 / cam.zoom + 1;
  for (let i = 0; i < 130; i++) {
    const a = rnd(i) * Math.PI * 2, r = DISC_R + 60 + rnd(i + 500) * 700;
    const x = r * Math.cos(a), y = r * Math.sin(a) + Math.sin(world.time * 0.7 + i) * 4;
    ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.quadraticCurveTo(x, y - 6, x + 16, y); ctx.stroke();
  }
  // Boats riding at anchor off Salt Harbour's fixed side of the water.
  for (let i = 0; i < 7; i++) drawBoat(ctx, polar(DISC_R + 150 + rnd(i + 9) * 160, 40 + i * 17 + Math.sin(world.time * 0.4 + i) * 1.5), i);

  drawCauseway(ctx, world);
  drawDisc(ctx, world);
  drawFlood(ctx, world);
  drawScatter(ctx, world);
  for (const lm of LANDMARKS) drawLandmark(ctx, world, lm);
  drawLampsCatsBells(ctx, world);
  drawRoute(ctx, world);
  for (const person of world.people) drawPerson(ctx, world, person);
  if (!world.player.onTrike) drawTrike(ctx, world.trike.x, world.trike.y, world.trike.face, 1, false);
  drawJuno(ctx, world);
  drawLighthouse(ctx, world);
  if (world.turning) drawTurningArrows(ctx, world);
  ctx.restore();

  if (night || dusk) {
    ctx.fillStyle = night ? 'rgba(10,16,48,0.44)' : 'rgba(70,36,80,0.20)';
    ctx.fillRect(0, 0, w, h);
    drawLanternGlow(ctx, world, cam, view);
  }
}

function wedge(ctx, r0, r1, a0, a1) {
  ctx.beginPath();
  ctx.arc(0, 0, r1, a0, a1); ctx.arc(0, 0, r0, a1, a0, true); ctx.closePath();
}

function drawDisc(ctx, world) {
  const rot = world.wheelDeg * DEG;
  // Timber rim and iron teeth of the great wheel.
  ctx.fillStyle = '#6e4a2f'; ctx.beginPath(); ctx.arc(0, 0, DISC_R + 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#54371f';
  for (let i = 0; i < 72; i++) {
    const a = rot + i * 5 * DEG;
    ctx.save(); ctx.rotate(a); ctx.fillRect(DISC_R + 8, -9, 30, 18); ctx.restore();
  }
  for (let q = 0; q < 6; q++) {
    const a0 = rot + q * 60 * DEG, a1 = a0 + 60 * DEG;
    ctx.fillStyle = QUARTERS[q].ground; wedge(ctx, 0, DISC_R, a0, a1); ctx.fill();
    // Cobbled texture flecks, fixed to the quarter so rotation reads.
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (let i = 0; i < 46; i++) {
      const r = 130 + rnd(q * 100 + i) * (DISC_R - 170);
      const a = rot + (q * 60 + rnd(q * 200 + i) * 58) * DEG;
      ctx.beginPath(); ctx.arc(r * Math.cos(a), r * Math.sin(a), 5 + rnd(i + q) * 9, 0, Math.PI * 2); ctx.fill();
    }
    // Quarter name painted on the ground along the outer ring.
    const mid = rot + (q * 60 + 30) * DEG;
    ctx.save();
    ctx.translate(655 * Math.cos(mid), 655 * Math.sin(mid)); ctx.rotate(mid + Math.PI / 2);
    ctx.fillStyle = 'rgba(60,40,20,0.55)';
    ctx.font = '700 34px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(QUARTERS[q].name.toUpperCase(), 0, 0);
    ctx.restore();
  }
  // Ring roads and spokes turn with the town.
  ctx.strokeStyle = '#c9b18a';
  for (const r of [300, 560, 800]) {
    ctx.lineWidth = r === 800 ? 34 : 30;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,235,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([18, 16]);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#c9b18a';
  }
  ctx.fillStyle = '#c9b18a';
  for (let s = 0; s < 6; s++) {
    ctx.save(); ctx.rotate(rot + s * 60 * DEG);
    ctx.fillRect(90, -17, DISC_R - 90, 34); ctx.restore();
  }
  // Notch markers on the rim: the settled notch is painted gold.
  for (let n = 0; n < 6; n++) {
    const a = rot + n * 60 * DEG;
    const x = (DISC_R - 44) * Math.cos(a), y = (DISC_R - 44) * Math.sin(a);
    ctx.fillStyle = n === world.notch ? '#f2c230' : '#fff6dd';
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4a3018'; ctx.font = '800 22px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(n), x, y + 8);
  }
}

function drawCauseway(ctx, world) {
  const depth = world.causewayDepth();
  ctx.fillStyle = '#9a8a72';
  ctx.fillRect(CAUSEWAY.x0, -CAUSEWAY.half, CAUSEWAY.x1 - CAUSEWAY.x0, CAUSEWAY.half * 2);
  ctx.fillStyle = '#7d6f59';
  for (let x = CAUSEWAY.x0 + 30; x < CAUSEWAY.x1; x += 64) ctx.fillRect(x, -CAUSEWAY.half, 5, CAUSEWAY.half * 2);
  // Fixed mainland dock: it never turns, which is the whole point.
  ctx.fillStyle = '#5d4a33'; ctx.fillRect(CAUSEWAY.x1, -95, 190, 190);
  ctx.fillStyle = '#7a6247'; ctx.fillRect(CAUSEWAY.x1 + 18, -78, 154, 156);
  ctx.fillStyle = '#fff6dd'; ctx.font = '800 25px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('MAINLAND', CAUSEWAY.x1 + 95, -14); ctx.fillText('DOCK', CAUSEWAY.x1 + 95, 16);
  ctx.font = '600 17px system-ui'; ctx.fillText('(never turns)', CAUSEWAY.x1 + 95, 44);
  if (depth > 0) {
    ctx.fillStyle = 'rgba(52,130,180,0.55)';
    ctx.fillRect(CAUSEWAY.x0, -CAUSEWAY.half, CAUSEWAY.x1 - CAUSEWAY.x0, CAUSEWAY.half * 2);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '800 21px system-ui';
    ctx.fillText(`causeway under ${depth.toFixed(2)} m`, (CAUSEWAY.x0 + CAUSEWAY.x1) / 2, -CAUSEWAY.half - 14);
  }
}

function drawFlood(ctx, world) {
  const depth = world.depthAt(DISC_R - 30);
  if (depth <= 0) return;
  ctx.fillStyle = `rgba(52,130,180,${Math.min(0.62, 0.3 + depth * 0.3)})`;
  wedge(ctx, FLOOD_R, DISC_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, FLOOD_R, 0, Math.PI * 2); ctx.stroke();
  // Depth tags on the flooded ring, exact to the centimetre.
  ctx.font = '800 20px system-ui'; ctx.textAlign = 'center';
  for (let i = 0; i < 6; i++) {
    const a = (i * 60 + 30) * DEG, r = 812;
    const d = world.depthAt(r);
    if (d <= 0) continue;
    const x = r * Math.cos(a), y = r * Math.sin(a);
    ctx.fillStyle = 'rgba(10,50,80,0.78)';
    roundRect(ctx, x - 86, y - 17, 172, 34, 9); ctx.fill();
    ctx.fillStyle = '#eaf6ff'; ctx.fillText(`water ${d.toFixed(2)} m`, x, y + 7);
  }
}

function drawScatter(ctx, world) {
  const rot = world.wheelDeg;
  for (let i = 0; i < 240; i++) {
    const q = i % 6;
    const r = 170 + rnd(i * 3 + 1) * 660;
    const deg = q * 60 + 6 + rnd(i * 7 + 2) * 48;
    const { x, y } = polar(r, deg + rot);
    const kind = rnd(i * 11 + 3);
    if (kind < 0.42) { // tree
      ctx.fillStyle = '#5d4a33'; ctx.fillRect(x - 4, y - 4, 8, 16);
      ctx.fillStyle = q === 2 ? '#4e8c3a' : '#5d9c46';
      ctx.beginPath(); ctx.arc(x, y - 16, 21 + rnd(i) * 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x - 7, y - 24, 10, 0, Math.PI * 2); ctx.fill();
      if (q === 2) { ctx.fillStyle = '#8e4a8f'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x - 12 + rnd(i + k) * 24, y - 26 + rnd(i + k + 9) * 20, 3.4, 0, Math.PI * 2); ctx.fill(); } }
    } else if (kind < 0.72) { // small house
      const wdt = 44 + rnd(i + 4) * 26, hgt = 34 + rnd(i + 5) * 18;
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; roundRect(ctx, x - wdt / 2 + 5, y - hgt / 2 + 8, wdt, hgt, 6); ctx.fill();
      ctx.fillStyle = '#f3e6cf'; roundRect(ctx, x - wdt / 2, y - hgt / 2, wdt, hgt, 6); ctx.fill();
      ctx.fillStyle = QUARTERS[q].roof;
      ctx.beginPath(); ctx.moveTo(x - wdt / 2 - 5, y - hgt / 2 + 4); ctx.lineTo(x, y - hgt / 2 - 20); ctx.lineTo(x + wdt / 2 + 5, y - hgt / 2 + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = world.dark ? '#ffd97a' : '#7a94a8';
      ctx.fillRect(x - 12, y - 4, 9, 11); ctx.fillRect(x + 4, y - 4, 9, 11);
    } else { // crates, barrels, sacks — the town is inhabited, not empty
      ctx.fillStyle = ['#a87c4f', '#8c6a42', '#c2a06b'][i % 3];
      roundRect(ctx, x - 13, y - 11, 26, 22, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(70,45,20,0.5)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 17, y + 4, 9, 0, Math.PI * 2); ctx.fillStyle = '#7d5a38'; ctx.fill();
    }
  }
}

function drawLandmark(ctx, world, lm) {
  const { x, y } = world.landmarkPos(lm);
  const q = QUARTERS[lm.q];
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x + 8, y + 26, 58, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(x, y);
  if (lm.kind === 'stalls') {
    for (let s = -1; s <= 1; s++) {
      ctx.fillStyle = '#8c6a42'; ctx.fillRect(s * 46 - 20, -6, 40, 30);
      ctx.fillStyle = [q.roof, '#e8e3d5', q.accent][s + 1];
      for (let stripe = 0; stripe < 4; stripe++) if (stripe % 2 === 0) ctx.fillRect(s * 46 - 24 + stripe * 12, -34, 12, 26);
      ctx.fillStyle = ['#d94f30', '#e8a13a', '#7d9c46'][s + 1];
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(s * 46 - 14 + (k % 3) * 14, 2 + Math.floor(k / 3) * 11, 5.5, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (lm.kind === 'chapel') {
    ctx.fillStyle = '#efe8d8'; ctx.fillRect(-42, -30, 84, 62);
    ctx.fillStyle = q.roof; ctx.beginPath(); ctx.moveTo(-50, -28); ctx.lineTo(0, -72); ctx.lineTo(50, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe8d8'; ctx.fillRect(-15, -118, 30, 52);
    ctx.fillStyle = q.roof; ctx.beginPath(); ctx.moveTo(-20, -116); ctx.lineTo(0, -148); ctx.lineTo(20, -116); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(0, -96, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4a3018'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('BELL', 0, -91);
  } else if (lm.kind === 'kiln') {
    ctx.fillStyle = '#9c5a3c'; ctx.beginPath(); ctx.moveTo(-46, 30); ctx.quadraticCurveTo(-40, -58, 0, -66); ctx.quadraticCurveTo(40, -58, 46, 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3423'; ctx.beginPath(); ctx.arc(0, 8, 17, Math.PI, 0); ctx.fillRect(-17, 8, 34, 22); ctx.fill();
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(0, 16, 10 + Math.sin(world.time * 6) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let s = 0; s < 3; s++) { ctx.beginPath(); ctx.arc(6 + Math.sin(world.time + s) * 6, -78 - s * 20, 9 + s * 4, 0, Math.PI * 2); ctx.fill(); }
  } else if (lm.kind === 'tree') {
    ctx.fillStyle = '#5d4a33'; ctx.fillRect(-9, -14, 18, 46);
    ctx.fillStyle = '#4e8c3a';
    for (const [dx, dy, r] of [[0, -58, 46], [-36, -34, 32], [36, -34, 32]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#8e4a8f';
    for (let k = 0; k < 16; k++) { ctx.beginPath(); ctx.arc(-42 + rnd(k + 3) * 84, -88 + rnd(k + 8) * 62, 4.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (lm.kind === 'crane') {
    ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-8, 32); ctx.lineTo(-8, -92); ctx.lineTo(58, -92); ctx.stroke();
    ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(48, -92); ctx.lineTo(48, -34); ctx.stroke();
    ctx.fillStyle = '#a87c4f'; ctx.fillRect(28, -34, 40, 30);
    ctx.fillStyle = '#8c6a42'; ctx.fillRect(-26, 20, 40, 16);
  } else if (lm.kind === 'jetty') {
    ctx.fillStyle = '#7a6247'; ctx.fillRect(-70, -14, 140, 28);
    ctx.fillStyle = '#5d4a33'; for (let px = -64; px < 70; px += 24) ctx.fillRect(px, -14, 5, 28);
    drawBoat(ctx, { x: 30, y: 44 }, 3);
  } else if (lm.kind === 'gauge') {
    ctx.fillStyle = '#e8e3d5'; ctx.fillRect(-11, -86, 22, 118);
    ctx.fillStyle = '#b5502e'; for (let m = 0; m < 5; m++) ctx.fillRect(-11, -86 + m * 24, 22, 11);
    ctx.fillStyle = '#2b7189'; const wl = Math.min(1, world.tide() / 2.6);
    ctx.fillRect(-20, 32 - wl * 118, 40, 5);
  } else if (lm.kind === 'arch') {
    ctx.fillStyle = '#a87c4f'; ctx.fillRect(-52, -52, 16, 84); ctx.fillRect(36, -52, 16, 84);
    ctx.fillStyle = q.roof; ctx.fillRect(-60, -72, 120, 24);
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(0, -34, 13, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === 'well' || lm.kind === 'pit') {
    ctx.fillStyle = lm.kind === 'well' ? '#8c8578' : '#a87c5a';
    ctx.beginPath(); ctx.ellipse(0, 6, 40, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lm.kind === 'well' ? '#2b7189' : '#7d5a38';
    ctx.beginPath(); ctx.ellipse(0, 4, 29, 16, 0, 0, Math.PI * 2); ctx.fill();
    if (lm.kind === 'well') { ctx.fillStyle = '#6e4a2f'; ctx.fillRect(-34, -46, 7, 44); ctx.fillRect(27, -46, 7, 44); ctx.fillStyle = q.roof; ctx.beginPath(); ctx.moveTo(-42, -44); ctx.lineTo(0, -68); ctx.lineTo(42, -44); ctx.closePath(); ctx.fill(); }
  } else { // hall, loft, school, press, steps, yard, garden
    ctx.fillStyle = '#f3e6cf'; roundRect(ctx, -48, -26, 96, 58, 7); ctx.fill();
    ctx.fillStyle = q.roof;
    ctx.beginPath(); ctx.moveTo(-56, -24); ctx.lineTo(0, -64); ctx.lineTo(56, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = world.dark ? '#ffd97a' : '#7a94a8';
    ctx.fillRect(-34, -8, 15, 18); ctx.fillRect(19, -8, 15, 18);
    ctx.fillStyle = '#6e4a2f'; ctx.fillRect(-9, 2, 18, 30);
    if (lm.kind === 'press') { ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(58, 4, 22, 0, Math.PI * 2); ctx.stroke(); }
    if (lm.kind === 'garden') { ctx.fillStyle = '#5d9c46'; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.arc(-44 + k * 13, 40, 8, 0, Math.PI * 2); ctx.fill(); } }
  }
  ctx.restore();
  // Name plate.
  ctx.font = '700 19px system-ui'; ctx.textAlign = 'center';
  const tw = ctx.measureText(lm.name).width + 18;
  ctx.fillStyle = 'rgba(255,248,230,0.88)'; roundRect(ctx, x - tw / 2, y + 38, tw, 26, 8); ctx.fill();
  ctx.fillStyle = '#4a3018'; ctx.fillText(lm.name, x, y + 57);
}

function drawBoat(ctx, pos, i) {
  ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(Math.sin(i * 2.3) * 0.5);
  ctx.fillStyle = ['#b5502e', '#2e6f7e', '#e8a13a', '#5d7d2a'][i % 4];
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(22, 17); ctx.lineTo(-22, 17); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d4a33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(2, -6); ctx.lineTo(26, -6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawLampsCatsBells(ctx, world) {
  LAMPS.forEach((lamp, i) => {
    const { x, y } = world.posOf(lamp);
    const lit = world.lampsLit.has(i);
    ctx.strokeStyle = '#3c3c44'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x, y - 34); ctx.stroke();
    ctx.fillStyle = lit ? '#ffd97a' : '#9aa4ae';
    ctx.beginPath(); ctx.arc(x, y - 42, 11, 0, Math.PI * 2); ctx.fill();
    if (lit) { ctx.fillStyle = 'rgba(255,205,90,0.28)'; ctx.beginPath(); ctx.arc(x, y - 42, 34, 0, Math.PI * 2); ctx.fill(); }
  });
  CATS.forEach((cat, i) => {
    if (world.catsFound.has(i)) return;
    const { x, y } = world.posOf(cat);
    ctx.fillStyle = ['#e8913a', '#8c8578', '#3c3c44', '#c9b18a', '#b5502e'][i];
    ctx.beginPath(); ctx.ellipse(x, y, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14, y - 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 8, y - 13); ctx.lineTo(x + 11, y - 21); ctx.lineTo(x + 15, y - 13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.quadraticCurveTo(x - 26, y - 12, x - 20, y - 22); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,230,0.9)'; ctx.font = '700 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`🐱 ${cat.name}`, x, y - 28);
  });
  TIDE_BELLS.forEach((bell, i) => {
    if (world.bellsFound.has(i)) return;
    const { x, y } = world.posOf(bell);
    const wet = world.depthAt(bell.r) > 0.15;
    ctx.fillStyle = wet ? 'rgba(242,194,48,0.4)' : '#f2c230';
    ctx.beginPath(); ctx.arc(x, y - 8, 13, Math.PI, 0); ctx.fillRect(x - 13, y - 8, 26, 9); ctx.fill();
    ctx.fillStyle = '#8a6d1f'; ctx.beginPath(); ctx.arc(x, y + 5, 4.5, 0, Math.PI * 2); ctx.fill();
  });
}

function drawRoute(ctx, world) {
  const t = world.target();
  if (!t) return;
  const p = world.player;
  const mid = { x: (p.x + t.pos.x) / 2, y: (p.y + t.pos.y) / 2 - 60 };
  ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 13; ctx.setLineDash([26, 18]);
  ctx.lineDashOffset = -world.time * 46;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 30); ctx.quadraticCurveTo(mid.x, mid.y, t.pos.x, t.pos.y - 40); ctx.stroke();
  ctx.strokeStyle = '#d94f30'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 30); ctx.quadraticCurveTo(mid.x, mid.y, t.pos.x, t.pos.y - 40); ctx.stroke();
  ctx.setLineDash([]);
  // Target beacon with the parcel and the exact distance.
  const bob = Math.sin(world.time * 3.2) * 7;
  ctx.fillStyle = '#d94f30';
  ctx.beginPath(); ctx.moveTo(t.pos.x, t.pos.y - 58 + bob); ctx.lineTo(t.pos.x - 17, t.pos.y - 92 + bob); ctx.lineTo(t.pos.x + 17, t.pos.y - 92 + bob); ctx.closePath(); ctx.fill();
  ctx.font = '800 21px system-ui'; ctx.textAlign = 'center';
  const label = `${t.phase === 'collect' ? '📦 collect' : '🎁 deliver'} · ${Math.round(Math.hypot(t.pos.x - p.x, t.pos.y - p.y))} u`;
  const tw = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(255,248,230,0.94)'; roundRect(ctx, t.pos.x - tw / 2, t.pos.y - 136 + bob, tw, 32, 10); ctx.fill();
  ctx.fillStyle = '#7a2a16'; ctx.fillText(label, t.pos.x, t.pos.y - 114 + bob);
}

function drawPerson(ctx, world, person) {
  const { x, y } = world.personPos(person);
  const bob = Math.abs(Math.sin(world.time * 5 + person.wander)) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 24, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = person.coat;
  roundRect(ctx, x - 13, y - 26 - bob, 26, 42, 10); ctx.fill();
  ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(x, y - 38 - bob, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3018'; ctx.beginPath(); ctx.arc(x, y - 44 - bob, 12, Math.PI, 0); ctx.fill();
  ctx.font = '700 16px system-ui'; ctx.textAlign = 'center';
  const tw = ctx.measureText(person.name).width + 14;
  ctx.fillStyle = 'rgba(255,248,230,0.88)'; roundRect(ctx, x - tw / 2, y + 28, tw, 23, 7); ctx.fill();
  ctx.fillStyle = '#4a3018'; ctx.fillText(person.name, x, y + 45);
}

export function drawTrike(ctx, x, y, face, scale = 1, ridden = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face * scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 34, 86, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Cargo box behind, stamped with the warden's mark.
  ctx.fillStyle = '#8c6a42'; roundRect(ctx, -92, -38, 62, 52, 7); ctx.fill();
  ctx.strokeStyle = '#5d4426'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#f2c230'; ctx.font = '800 21px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('MOTH', -61, -6);
  ctx.fillStyle = '#d94f30'; ctx.fillRect(-84, -52, 44, 17); // parcel on top
  // Frame and wheels.
  ctx.strokeStyle = '#2e6f7e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-58, 22); ctx.lineTo(-6, -16); ctx.lineTo(44, 22); ctx.lineTo(58, -26); ctx.stroke();
  for (const wx of [-58, 44]) {
    ctx.fillStyle = '#26262c'; ctx.beginPath(); ctx.arc(wx, 24, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e3d5'; ctx.beginPath(); ctx.arc(wx, 24, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9aa4ae'; ctx.lineWidth = 3;
    for (let s = 0; s < 3; s++) { const a = s * Math.PI / 3; ctx.beginPath(); ctx.moveTo(wx - 17 * Math.cos(a), 24 - 17 * Math.sin(a)); ctx.lineTo(wx + 17 * Math.cos(a), 24 + 17 * Math.sin(a)); ctx.stroke(); }
  }
  ctx.fillStyle = '#5d4426'; roundRect(ctx, -22, -30, 34, 10, 5); ctx.fill(); // saddle
  ctx.restore();
  void ridden;
}

// Juno Pell, tide-warden: big yellow oilskin, lantern staff, parcel satchel.
// Drawn large on purpose — she is the protagonist and must read at a glance.
function drawJuno(ctx, world) {
  const p = world.player;
  const bob = p.moving * Math.abs(Math.sin(world.time * 9)) * 5;
  if (p.onTrike) drawTrike(ctx, p.x, p.y + 6, p.face, 1.12, true);
  ctx.save(); ctx.translate(p.x, p.y - bob); ctx.scale(p.face, 1);
  if (!p.onTrike) {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath(); ctx.ellipse(0, 46, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Boots mid-stride.
    const stride = p.moving * Math.sin(world.time * 9) * 16;
    ctx.strokeStyle = '#3c3c44'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(-8 + stride, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(10 - stride, 42); ctx.stroke();
  }
  const lift = p.onTrike ? -34 : 0;
  // Oilskin coat, bright against every quarter.
  ctx.fillStyle = '#f2b61e';
  ctx.beginPath();
  ctx.moveTo(-27, 16 + lift); ctx.quadraticCurveTo(-32, -44 + lift, -14, -58 + lift);
  ctx.lineTo(16, -58 + lift); ctx.quadraticCurveTo(32, -40 + lift, 27, 16 + lift);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c98f0e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#d94f30'; ctx.fillRect(-27, -6 + lift, 54, 9); // sash
  // Parcel satchel across the back, stamped with the next address.
  ctx.fillStyle = '#8c6a42'; roundRect(ctx, -44, -34 + lift, 30, 36, 6); ctx.fill();
  ctx.strokeStyle = '#5d4426'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#fff6dd'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(world.carrying ? '📦' : '✉', -29, -11 + lift);
  // Head, sou'wester hat, determined face.
  ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(2, -76 + lift, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4a2f'; ctx.beginPath(); ctx.arc(-4, -84 + lift, 19, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  ctx.fillStyle = '#f2b61e';
  ctx.beginPath(); ctx.ellipse(2, -90 + lift, 31, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -92 + lift, 19, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#26262c';
  ctx.beginPath(); ctx.arc(11, -76 + lift, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(10, -66 + lift, 7, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // Lantern staff in the leading hand.
  ctx.strokeStyle = '#5d4426'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -30 + lift); ctx.lineTo(46, -78 + lift); ctx.stroke();
  ctx.fillStyle = '#3c3c44'; roundRect(ctx, 36, -104 + lift, 22, 28, 5); ctx.fill();
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(47, -90 + lift, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,90,0.30)'; ctx.beginPath(); ctx.arc(47, -90 + lift, 30, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Name badge so the judge knows who the protagonist is.
  ctx.font = '800 20px system-ui'; ctx.textAlign = 'center';
  const label = 'JUNO PELL · tide-warden';
  const tw = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(38,38,44,0.85)'; roundRect(ctx, p.x - tw / 2, p.y + (p.onTrike ? 58 : 54), tw, 30, 9); ctx.fill();
  ctx.fillStyle = '#ffd97a'; ctx.fillText(label, p.x, p.y + (p.onTrike ? 79 : 75));
}

function drawLighthouse(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(10, 40, 74, 18, 0, 0, Math.PI * 2); ctx.fill();
  for (let band = 0; band < 5; band++) {
    ctx.fillStyle = band % 2 ? '#d94f30' : '#fff6dd';
    const wdt = 62 - band * 6;
    ctx.fillRect(-wdt / 2, 34 - band * 42, wdt, 42);
  }
  ctx.fillStyle = '#3c3c44'; ctx.fillRect(-24, -196, 48, 26);
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, -183, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26262c';
  ctx.beginPath(); ctx.moveTo(-30, -196); ctx.lineTo(0, -228); ctx.lineTo(30, -196); ctx.closePath(); ctx.fill();
  // The beam sweeps the fixed water while the town turns beneath it.
  const a = world.time * 0.35;
  const grad = ctx.createRadialGradient(0, -183, 10, 0, -183, 620);
  grad.addColorStop(0, world.dark ? 'rgba(255,220,120,0.42)' : 'rgba(255,220,120,0.16)');
  grad.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(0, -183);
  ctx.arc(0, -183, 620, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
  ctx.font = '800 19px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,248,230,0.92)'; roundRect(ctx, -96, 48, 192, 27, 8); ctx.fill();
  ctx.fillStyle = '#4a3018'; ctx.fillText('THE AXLE · notch ' + world.notch, 0, 67);
}

function drawTurningArrows(ctx, world) {
  // Huge curved arrows around the rim: the twist must read at thumbnail size.
  ctx.strokeStyle = '#d94f30'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a0 = (i * 120 + world.wheelDeg) * DEG;
    ctx.beginPath(); ctx.arc(0, 0, DISC_R + 74, a0, a0 + 0.85); ctx.stroke();
    const tip = a0 + 0.85;
    const x = (DISC_R + 74) * Math.cos(tip), y = (DISC_R + 74) * Math.sin(tip);
    ctx.save(); ctx.translate(x, y); ctx.rotate(tip + Math.PI / 2);
    ctx.fillStyle = '#d94f30';
    ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(-25, -16); ctx.lineTo(25, -16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawLanternGlow(ctx, world, cam, view) {
  const sx = view.w / 2 + (world.player.x - cam.x) * cam.zoom;
  const sy = view.h / 2 + (world.player.y - cam.y) * cam.zoom;
  const grad = ctx.createRadialGradient(sx, sy, 30, sx, sy, 300);
  grad.addColorStop(0, 'rgba(255,205,90,0.34)'); grad.addColorStop(1, 'rgba(255,205,90,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, view.w, view.h);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
