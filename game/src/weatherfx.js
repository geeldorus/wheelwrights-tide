// Weather and festival drawing for Wheelwright's Tide.
//
// The almanac decides what the sky is doing; this file makes it visible:
// rain slanting with the front's wind, cloud shadows drifting over the
// quarters, gulls working the harbour breeze, and — once the twelfth
// parcel lands — the paper lanterns of the Festival of the Sixth Notch
// rising off the disc. Everything is a function of world state and the
// clock, so a screenshot of a squall is a squall the player can stand in.

import { frontAt } from './almanac.js';

// A small deterministic hash, so rain and lanterns hold still between
// frames instead of boiling: the same streak keeps its place and only
// slides along its own fall.
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Rain over the whole frame, density and slant from the front. A squall
// at 38 km/h throws its rain sideways; night rain falls straighter and
// catches the lamp-light. Drawn in screen space, after the world, so it
// reads as weather between the player and the town.
export function drawRain(ctx, world, view) {
  const sky = frontAt(world.clockMin);
  const rain = sky.front.rain;
  if (rain <= 0.02) return;
  const { w, h } = view;
  const count = Math.round(rain * 340);
  const slant = (sky.front.windKmh / 38) * 26;
  const fall = 620 + sky.front.windKmh * 9;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const seedX = hash(i * 3 + 1) * (w + 160) - 80;
    const seedY = hash(i * 7 + 2) * (h + 120) - 60;
    const travel = (world.time * fall + hash(i * 11) * 900) % (h + 160);
    const x = seedX + travel * (slant / 90);
    const y = seedY + travel - 80;
    const length = 13 + hash(i * 13) * 15;
    const alpha = 0.16 + hash(i * 17) * 0.3;
    ctx.strokeStyle = world.dark
      ? `rgba(190,214,255,${alpha})`
      : `rgba(226,242,255,${alpha + 0.08})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - slant * 0.55, y + length);
    ctx.stroke();
  }
  // A soft grey veil while it rains, thicker in a true squall, so the
  // bright town dims exactly as much as the front says it should.
  ctx.fillStyle = `rgba(52,72,92,${rain * 0.13})`;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// Cloud shadows: broad soft ellipses that drift across the disc with the
// wind, in world space, so they pass over streets and stalls alike and
// the turning town slides out from under them.
export function drawCloudShadows(ctx, world, cam, view) {
  const sky = frontAt(world.clockMin);
  if (world.dark) return;
  const cover = 0.25 + sky.front.rain * 0.9 + (sky.front.windKmh > 24 ? 0.2 : 0);
  const drift = world.time * (6 + sky.front.windKmh * 0.9);
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  for (let i = 0; i < 7; i++) {
    const span = 2600;
    const x = ((hash(i * 31) * span + drift * (0.7 + hash(i) * 0.6)) % span) - span / 2;
    const y = (hash(i * 41) - 0.5) * 1900;
    const rx = 300 + hash(i * 53) * 340;
    const ry = rx * (0.34 + hash(i * 59) * 0.2);
    const grad = ctx.createRadialGradient(x, y, 10, x, y, rx);
    grad.addColorStop(0, `rgba(38,54,72,${0.16 * cover})`);
    grad.addColorStop(1, 'rgba(38,54,72,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Gulls over the harbour side of the water. They circle the fixed
// causeway, not the turning disc — even the birds know which part of
// town moves — and they sit out the rain.
export function drawGulls(ctx, world, cam, view) {
  const sky = frontAt(world.clockMin);
  if (world.dark || sky.front.rain > 0.3) return;
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  ctx.strokeStyle = 'rgba(250,252,255,0.92)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const orbit = 980 + hash(i * 23) * 260;
    const angle = hash(i * 29) * Math.PI * 2 + world.time * (0.05 + hash(i) * 0.04);
    const x = Math.cos(angle) * orbit;
    const y = Math.sin(angle) * orbit * 0.72 - 120;
    const flap = Math.sin(world.time * 6 + i * 1.7) * 7;
    const size = 15 + hash(i * 37) * 9;
    ctx.beginPath();
    ctx.moveTo(x - size, y - flap);
    ctx.quadraticCurveTo(x - size * 0.4, y + 4, x, y);
    ctx.quadraticCurveTo(x + size * 0.4, y + 4, x + size, y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

// The festival lanterns. When the twelfth hand-over rings the bell, the
// town lets go a lantern for every lamp Juno lit, every cat she found
// and every tide-bell she rang — the trimmings made visible, rising off
// the disc in screen space while the end panel keeps the ledger.
export function drawFestivalLanterns(ctx, world, view) {
  if (!world.festival || !world.festival.started) return;
  const { w, h } = view;
  const total = 12 + world.lampsLit.size + world.catsFound.size + world.bellsFound.size;
  const elapsed = world.festival.timer;
  const colours = ['#ffb347', '#ff7a59', '#ffd97a', '#f2b61e', '#ff9d76'];
  ctx.save();
  for (let i = 0; i < total; i++) {
    const rise = (elapsed * (26 + hash(i * 43) * 22) + hash(i * 47) * 160) % (h + 220);
    const x = hash(i * 61) * w + Math.sin(elapsed * 0.7 + i * 2.1) * 26;
    const y = h + 70 - rise;
    const r = 9 + hash(i * 67) * 10;
    const colour = colours[i % colours.length];
    const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 3.4);
    glow.addColorStop(0, 'rgba(255,196,92,0.5)');
    glow.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,64,24,0.55)';
    ctx.lineWidth = 1.4;
    for (const rib of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x, y, Math.abs(r * rib) + 1.5, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a3b1e';
    ctx.fillRect(x - r * 0.34, y + r * 0.92, r * 0.68, 4);
  }
  ctx.restore();
}

// One call for the frame loop: shadows and gulls under the HUD, rain
// over the town but under the panels, lanterns over everything but the
// end ledger. The order is the depth cue.
export function drawWeather(ctx, world, cam, view) {
  drawCloudShadows(ctx, world, cam, view);
  drawGulls(ctx, world, cam, view);
  drawRain(ctx, world, view);
  drawFestivalLanterns(ctx, world, view);
}
