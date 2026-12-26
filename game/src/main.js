// Lantern Vale: the game loop and the rules of the task. The lighthouse lamp
// has gone out; gather the Mill, Grove and Harbour embers — on foot, on
// horseback or by boat — and carry them to the Vale Lighthouse to relight it.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SPEED, REACH } from './config.js';
import { createWorld, walkerGround, isWater, START, LAMP } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const world = createWorld(seed);
const input = createInput();
const renderer = createRenderer(canvas);

const state = {
  world,
  player: { x: START.player.x, y: START.player.y, vx: 0, vy: 0, face: 1, moving: false },
  horse: { x: START.horse.x, y: START.horse.y, face: -1, moving: false },
  boat: { x: START.boat.x, y: START.boat.y, face: -1 },
  npcs: world.npcs.map((n) => ({ ...n, wp: 1, pause: 0, face: 1, moving: false })),
  mode: 'walk', // 'walk' | 'horse' | 'boat'
  embers: 0,
  lanterns: 0,
  started: false,
  won: false,
  quiet: false, // staged screenshots ask the banners to keep out of the way
  mapOpen: false,
  hint: '',
  timeMs: 0,
  startAt: 0,
  timeText: '0:00',
  cam: { x: 0, y: 0 },
};
window.__vale = state;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function hitsSolid(x, y, r) {
  for (const s of world.solids) {
    if (Math.hypot(x - s.x, y - s.y) < s.r + r * 0.6) return true;
  }
  return false;
}

// Slide an entity along the world: try each axis on its own so walls and
// banks are brushed past instead of sticking.
function moveWalker(ent, dx, dy, r) {
  const nx = clamp(ent.x + dx, 24, WORLD_W - 24);
  if (walkerGround(nx, ent.y) && !hitsSolid(nx, ent.y, r)) ent.x = nx;
  const ny = clamp(ent.y + dy, 24, WORLD_H - 24);
  if (walkerGround(ent.x, ny) && !hitsSolid(ent.x, ny, r)) ent.y = ny;
}

function moveBoat(ent, dx, dy) {
  const ok = (x, y) => isWater(x, y) && x > 30 && x < WORLD_W - 30 && y > 30 && y < WORLD_H - 30;
  const nx = ent.x + dx;
  if (ok(nx, ent.y)) ent.x = nx;
  const ny = ent.y + dy;
  if (ok(ent.x, ny)) ent.y = ny;
}

function nearestGround(x, y) {
  for (let r = 10; r <= 90; r += 10) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (walkerGround(px, py)) return { x: px, y: py };
    }
  }
  return null;
}

function activeEntity() {
  if (state.mode === 'horse') return state.horse;
  if (state.mode === 'boat') return state.boat;
  return state.player;
}

function interact() {
  const p = state.player;
  if (state.mode === 'horse') {
    state.mode = 'walk';
    p.x = state.horse.x - 34;
    p.y = state.horse.y + 10;
    if (!walkerGround(p.x, p.y) || hitsSolid(p.x, p.y, 14)) {
      p.x = state.horse.x + 34;
      p.y = state.horse.y + 10;
    }
    return;
  }
  if (state.mode === 'boat') {
    const shore = nearestGround(state.boat.x, state.boat.y);
    if (shore) {
      p.x = shore.x;
      p.y = shore.y;
      state.mode = 'walk';
    }
    return;
  }
  // On foot: the nearest useful thing wins.
  for (const e of world.embers) {
    if (!e.taken && dist(p, e) < REACH) {
      e.taken = true;
      state.embers += 1;
      return;
    }
  }
  if (state.embers >= 3 && !state.won && dist(p, LAMP) < REACH + 26) {
    state.won = true;
    state.timeText = formatTime(state.timeMs - state.startAt);
    return;
  }
  for (const l of world.lanterns) {
    if (!l.lit && dist(p, l) < REACH) {
      l.lit = true;
      state.lanterns += 1;
      return;
    }
  }
  if (dist(p, state.horse) < REACH + 8) {
    state.mode = 'horse';
    return;
  }
  if (dist(p, state.boat) < REACH + 48) {
    state.mode = 'boat';
    return;
  }
}

function currentHint() {
  const p = state.player;
  if (state.won) return '';
  if (state.mode === 'horse') return 'E — dismount';
  if (state.mode === 'boat') return nearestGround(state.boat.x, state.boat.y) ? 'E — step ashore' : 'Sail the river and the lake';
  for (const e of world.embers) if (!e.taken && dist(p, e) < REACH) return `E — gather the ${e.name}`;
  if (state.embers >= 3 && dist(p, LAMP) < REACH + 26) return 'E — relight the lighthouse';
  if (state.embers >= 3 && dist(p, LAMP) < 320) return 'The lighthouse door is just here';
  for (const l of world.lanterns) if (!l.lit && dist(p, l) < REACH) return `E — light the vale lantern at ${l.at}`;
  if (dist(p, state.horse) < REACH + 8) return 'E — ride the horse (faster, but no swimming)';
  if (dist(p, state.boat) < REACH + 48) return 'E — take the boat onto the water';
  return '';
}

function formatTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// The vale goes about its day whether or not the traveller is watching:
// patrolling villagers stroll their rounds and pause at each end of them.
function updateNpcs(dt) {
  for (const n of state.npcs) {
    n.moving = false;
    if (!n.path) continue;
    if (n.pause > 0) {
      n.pause -= dt;
      continue;
    }
    const [tx, ty] = n.path[n.wp];
    const dx = tx - n.x;
    const dy = ty - n.y;
    const d = Math.hypot(dx, dy);
    if (d < 5) {
      n.wp = (n.wp + 1) % n.path.length;
      n.pause = 1.4;
      continue;
    }
    const step = Math.min(d, 44 * dt);
    n.x += (dx / d) * step;
    n.y += (dy / d) * step;
    n.face = dx >= 0 ? 1 : -1;
    n.moving = true;
  }
}

function update(dt) {
  updateNpcs(dt);
  const axis = input.axis();
  if ((axis.x !== 0 || axis.y !== 0) && !state.started) {
    state.started = true;
    state.startAt = state.timeMs;
  }
  if (input.tapped('e')) interact();
  if (state.won && input.tapped('r')) reset();

  const ent = activeEntity();
  let speed = SPEED.walk;
  if (state.mode === 'horse') speed = SPEED.horse;
  else if (state.mode === 'boat') speed = SPEED.boat;
  else if (input.down('shift')) speed = SPEED.run;

  // Acceleration with a little weight: velocity leans toward the wish.
  const lean = state.mode === 'boat' ? 2.2 : 9;
  ent.vx = (ent.vx ?? 0) + (axis.x * speed - (ent.vx ?? 0)) * Math.min(1, lean * dt);
  ent.vy = (ent.vy ?? 0) + (axis.y * speed - (ent.vy ?? 0)) * Math.min(1, lean * dt);
  const dx = ent.vx * dt;
  const dy = ent.vy * dt;
  ent.moving = Math.abs(ent.vx) + Math.abs(ent.vy) > 24;
  if (Math.abs(ent.vx) > 12) ent.face = ent.vx >= 0 ? 1 : -1;

  if (state.mode === 'boat') moveBoat(state.boat, dx, dy);
  else if (state.mode === 'horse') moveWalker(state.horse, dx, dy, 20);
  else moveWalker(state.player, dx, dy, 14);

  if (state.mode === 'horse') {
    state.player.x = state.horse.x;
    state.player.y = state.horse.y;
    state.player.face = state.horse.face;
  }
  if (state.mode === 'boat') {
    state.player.x = state.boat.x;
    state.player.y = state.boat.y;
    state.player.face = state.boat.face;
  }

  state.hint = currentHint();
  const focus = activeEntity();
  const tx = clamp(focus.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const ty = clamp(focus.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  state.cam.x += (tx - state.cam.x) * Math.min(1, 7 * dt);
  state.cam.y += (ty - state.cam.y) * Math.min(1, 7 * dt);
}

function reset() {
  for (const e of world.embers) e.taken = false;
  for (const l of world.lanterns) l.lit = false;
  Object.assign(state.player, { x: START.player.x, y: START.player.y, vx: 0, vy: 0 });
  Object.assign(state.horse, { x: START.horse.x, y: START.horse.y });
  Object.assign(state.boat, { x: START.boat.x, y: START.boat.y });
  state.npcs = world.npcs.map((n) => ({ ...n, wp: 1, pause: 0, face: 1, moving: false }));
  state.mode = 'walk';
  state.embers = 0;
  state.lanterns = 0;
  state.won = false;
  state.started = false;
}

// ---- staged scenes for the maker's screenshots (?shot=..., as in shots.json) ----

function stage(name) {
  if (name === 'start') {
    // Mid-morning in Emberbrook: no title card, just the village at work.
    state.quiet = true;
    state.started = true;
    state.player.x = 452;
    state.player.y = 1052;
    state.player.face = 1;
    world.lanterns[0].lit = true;
    state.lanterns = 1;
  } else if (name === 'ride') {
    world.embers[0].taken = true;
    state.embers = 1;
    state.mode = 'horse';
    state.horse.x = 1305;
    state.horse.y = 938;
    state.horse.face = 1;
    state.player.x = state.horse.x;
    state.player.y = state.horse.y;
    state.started = true;
  } else if (name === 'map') {
    world.embers[0].taken = true;
    state.embers = 1;
    world.lanterns[0].lit = true;
    world.lanterns[2].lit = true;
    state.lanterns = 2;
    state.player.x = 1600;
    state.player.y = 950;
    state.mapOpen = true;
    state.started = true;
  } else if (name === 'finale') {
    for (const e of world.embers) e.taken = true;
    state.embers = 3;
    for (const l of world.lanterns) l.lit = true;
    state.lanterns = 5;
    state.player.x = 2765;
    state.player.y = 908;
    state.player.face = 1;
    state.won = true;
    state.quiet = true;
    state.started = true;
    state.timeText = '7:42';
  }
  const focus = activeEntity();
  state.cam.x = clamp(focus.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  state.cam.y = clamp(focus.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
}
if (shot) stage(shot);

// ---- the loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.timeMs = shot ? 1600 : now;
  if (input.tapped('m')) state.mapOpen = !state.mapOpen;
  if (!state.mapOpen || shot) update(shot ? 0 : dt);
  renderer.draw(state);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
