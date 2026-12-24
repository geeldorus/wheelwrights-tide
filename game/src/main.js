// Wheelwright's Tide — entry point. Wires keyboard and mouse to the world
// model, keeps the camera on Juno, and stages the four screenshot states
// (?shot=cover|map|causeway|night) as real, reachable moments of the game:
// mid-rounds, mid-turn, mid-flood and after dark — never an opening frame.

import { World, polar } from './world.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawEnd } from './hud.js';
import { drawWeather } from './weatherfx.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const VIEW = { w: 1280, h: 720 };
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

let world = new World(seed);
let mode = shot ? 'play' : 'title'; // title | play | end
let paused = false;
const ui = { showForecast: true, showLearned: true, showAlmanac: false };
const cam = { x: 0, y: 0, zoom: 0.72 };
const keys = new Set();

function stageShot(name) {
  world.log = [];
  // A lived-in town, deep into the rounds, for every screenshot.
  world.delivered = 7; world.parcelIndex = 7; world.carrying = true;
  world.coins = 63; world.oil = 3.4;
  world.lampsLit = new Set([0, 1, 2, 3, 4]);
  world.catsFound = new Set([0, 1, 2]);
  world.bellsFound = new Set([0, 1, 2, 3]);
  world.learned = new Set(['orchard-cut', 'trike-rider', 'lamp-keeper', 'cat-friend']);
  world.habits = { orchard: 9, trike: 5, waited: 1, rang: 2, night: 4, heavy: 3 };
  // The parcel in hand is the folded sail (link 8, heavy): its care
  // ledger is staged too, so the chain strip and task card agree.
  world.parcelCare = { condition: 100, pickedAt: world.clockMin - 24, deadline: null, warned: false };
  if (name === 'cover') {
    // Mid-turn in Bellmarket, on the trike, parcel aboard: the twist in motion.
    world.clockMin = 13 * 60 + 40; world.tidePhase = 0.58;
    world.notch = 4; world.wheelDeg = 4 * 60 - 26; world.wheelTarget = 4 * 60; world.turning = true;
    const p = polar(545, 30 + world.wheelDeg);
    world.player = { x: p.x, y: p.y, vx: 0, vy: 0, face: 1, moving: 1, onTrike: true };
    world.trike = { x: p.x, y: p.y, face: 1 };
    // Juno centre-frame and complete, between the task card and the
    // forecast: the protagonist reads before any panel does.
    cam.x = p.x - 24; cam.y = p.y - 6; cam.zoom = 1.55;
    ui.showLearned = false;
    world.say('Delivered six glazed tiles to Nina Pell (+15 coins, 7/12). The bell turns the town.');
  } else if (name === 'map') {
    world.clockMin = 10 * 60 + 5; world.tidePhase = 0.55;
    world.notch = 2; world.wheelDeg = 120; world.wheelTarget = 120;
    const p = polar(430, 76 + 120);
    world.player = { x: p.x, y: p.y, vx: 0, vy: 0, face: -1, moving: 0, onTrike: false };
    world.trike = { x: p.x + 80, y: p.y + 40, face: -1 };
    cam.x = 150; cam.y = 0; cam.zoom = 0.345;
    ui.showForecast = false; ui.showLearned = false;
  } else if (name === 'causeway') {
    world.delivered = 9; world.parcelIndex = 9; world.carrying = true;
    world.clockMin = 16 * 60 + 50; world.tidePhase = 0.25; // tide 2.60 m, causeway drowned
    world.notch = 5; world.wheelDeg = 300; world.wheelTarget = 300;
    world.player = { x: 1040, y: 0, vx: 0, vy: 0, face: 1, moving: 1, onTrike: true };
    world.trike = { x: 1040, y: 0, face: 1 };
    cam.x = 820; cam.y = 95; cam.zoom = 0.78;
    ui.showLearned = false;
    world.say('Tide 2.60 m — the causeway is under 0.70 m. Moth fords 0.25 m; the rest is wading.');
  } else if (name === 'night') {
    world.delivered = 10; world.parcelIndex = 10; world.carrying = true;
    world.clockMin = 19 * 60 + 20; world.tidePhase = 0.78;
    world.notch = 1; world.wheelDeg = 60; world.wheelTarget = 60;
    world.lampsLit = new Set([0, 1, 2, 3, 4, 5, 6, 7]);
    world.learned.add('night-owl'); world.learned.add('bell-ringer');
    const p = polar(500, 268 + 60);
    world.player = { x: p.x, y: p.y, vx: 0, vy: 0, face: 1, moving: 1, onTrike: false };
    world.trike = { x: p.x - 120, y: p.y + 60, face: 1 };
    cam.x = p.x - 170; cam.y = p.y - 60; cam.zoom = 1.05;
    ui.showForecast = false;
    world.say('Eight of nine lamps lit. The last one stands by the Net Yard, past the flooded ring.');
  }
  // The sky belongs to the staged clock: cover is a harbour squall,
  // the map a working breeze, the causeway slack water, night a dusk
  // calm that lets the tide fall early. Same timetable as live play.
  world.refreshWeather(false);
}
if (shot) stageShot(shot);

function fit() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = VIEW.w; canvas.height = VIEW.h;
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
}
addEventListener('resize', fit); fit();

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (mode === 'title' && (k === 'enter' || k === ' ')) { mode = 'play'; sfx.bell(); return; }
  if (mode === 'end' && k === 'r') { world = new World(seed + 1); mode = 'play'; return; }
  if (k === 'p') paused = !paused;
  if (k === 'tab') { e.preventDefault(); ui.showForecast = !ui.showForecast; }
  if (k === 'l') ui.showLearned = !ui.showLearned;
  if (k === 'j') ui.showAlmanac = !ui.showAlmanac;
  if (k === 'm') sfx.toggleMute();
  if (mode !== 'play' || paused) return;
  if (k === 'e') {
    const result = world.interact();
    if (result === 'collect') sfx.collect();
    else if (result === 'deliver') sfx.deliver();
    else if (result === 'lamp') sfx.lamp();
    else if (result === 'cat') sfx.cat();
    else if (result) sfx.denied();
  }
  if (k === 'f') { if (!world.toggleTrike()) sfx.denied(); }
  if (k === 'b') { if (world.ringBell('Juno rang for a shortcut', true)) sfx.bell(); else sfx.denied(); }
  keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => {
  if (mode === 'title') { mode = 'play'; sfx.bell(); }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'play' && !paused && !shot) {
    const input = {
      x: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0),
      y: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0),
      run: keys.has('shift'),
    };
    const wasTurning = world.turning;
    const frontBefore = world.weather.front.id;
    world.step(dt, input);
    if (!wasTurning && world.turning) sfx.bell();
    if (world.weather.front.id !== frontBefore) sfx.front();
    if (world.won && mode !== 'end') { mode = 'end'; sfx.festival(); }
    // Camera eases after Juno; zoom breathes out on the trike.
    const targetZoom = world.player.onTrike ? 0.62 : 0.78;
    cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 2.5);
    cam.x += (world.player.x - cam.x) * Math.min(1, dt * 4);
    cam.y += (world.player.y - cam.y) * Math.min(1, dt * 4);
    status.textContent = world.planLine();
  }
  if (shot) world.time += dt; // gentle life in staged shots, state stays put
  if (mode === 'end' && world.festival.started) world.festival.timer += dt;
  drawWorld(ctx, world, cam, VIEW);
  drawWeather(ctx, world, cam, VIEW);
  drawHud(ctx, world, VIEW, ui);
  if (mode === 'title') drawTitle(ctx, world, VIEW);
  if (mode === 'end') drawEnd(ctx, world, VIEW);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
