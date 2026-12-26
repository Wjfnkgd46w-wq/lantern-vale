// The vale itself: terrain, the river and lake, the road, the landmarks, the
// solid things you cannot walk through, and the three embers of the task.
// Everything is plain data built once from a seed; render.js draws it and
// main.js walks it.

import { WORLD_W, WORLD_H, RIVER, LAKE, BRIDGE } from './config.js';
import { mulberry32, range } from './random.js';

// The road the task follows: village square, over the stone bridge, up to the
// lighthouse; a branch drops south to the harbour.
export const ROAD_MAIN = [
  [420, 980], [760, 962], [1150, 950], [1600, 950], [2050, 922], [2420, 890], [2760, 862],
];
export const ROAD_BRANCH = [
  [900, 958], [930, 1180], [1080, 1400], [1300, 1520],
];

export const LANDMARKS = [
  { id: 'village', name: 'Emberbrook Village', x: 420, y: 980, kind: 'village' },
  { id: 'windmill', name: 'Old Windmill', x: 980, y: 430, kind: 'windmill' },
  { id: 'bridge', name: 'Stone Bridge', x: 1600, y: 950, kind: 'bridge' },
  { id: 'tree', name: 'Grandmother Tree', x: 2380, y: 400, kind: 'tree' },
  { id: 'harbour', name: 'Lantern Harbour', x: 1305, y: 1545, kind: 'harbour' },
  { id: 'sunstone', name: 'Sunstone Circle', x: 2450, y: 1420, kind: 'stones' },
  { id: 'lighthouse', name: 'Vale Lighthouse', x: 2830, y: 845, kind: 'lighthouse' },
];

// The three embers the keeper must gather, one at each far corner of the vale.
export const EMBER_SPOTS = [
  { id: 'ember-mill', name: 'Mill Ember', x: 985, y: 505, at: 'Old Windmill' },
  { id: 'ember-tree', name: 'Grove Ember', x: 2385, y: 480, at: 'Grandmother Tree' },
  { id: 'ember-harbour', name: 'Harbour Ember', x: 1330, y: 1470, at: 'Lantern Harbour' },
];

export const START = { player: { x: 420, y: 1065 }, horse: { x: 585, y: 1100 }, boat: { x: 1470, y: 1620 } };
export const DOCK = { x: 1338, y: 1560 };
export const LAMP = { x: 2830, y: 905 };

export function inEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

export function isWater(x, y) {
  if (x >= RIVER.x0 && x <= RIVER.x1 && y >= 0 && y <= WORLD_H) return true;
  return inEllipse(x, y, LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry);
}

export function isBridge(x, y) {
  return x >= BRIDGE.x0 && x <= BRIDGE.x1 && y >= BRIDGE.y0 && y <= BRIDGE.y1;
}

// Land a walker can stand on: anything that is not water, plus the bridge deck.
export function walkerGround(x, y) {
  return !isWater(x, y) || isBridge(x, y);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function nearRoad(x, y, width) {
  for (const line of [ROAD_MAIN, ROAD_BRANCH]) {
    for (let i = 0; i + 1 < line.length; i++) {
      if (distToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]) < width) return true;
    }
  }
  return false;
}

const HOUSES = [
  { x: 300, y: 900, w: 92, h: 70, roof: 'red' },
  { x: 520, y: 880, w: 84, h: 64, roof: 'blue' },
  { x: 330, y: 1090, w: 88, h: 66, roof: 'blue' },
  { x: 545, y: 1085, w: 96, h: 72, roof: 'red' },
  { x: 430, y: 830, w: 76, h: 58, roof: 'red' },
];

export function createWorld(seed = 7) {
  const rng = mulberry32(seed);

  // Solid circles block walkers and the horse; the boat ignores them.
  const solids = [];
  for (const h of HOUSES) solids.push({ x: h.x, y: h.y + 10, r: Math.max(h.w, h.h) * 0.46 });
  solids.push({ x: 980, y: 440, r: 40 }); // windmill tower
  solids.push({ x: 2380, y: 410, r: 46 }); // grandmother tree trunk
  solids.push({ x: 2830, y: 850, r: 42 }); // lighthouse tower
  solids.push({ x: 585, y: 1030, r: 34 }); // stable

  // Scattered nature: trees, pines, bushes, rocks and flower drifts, kept off
  // the water, the road, the buildings and each other by rejection sampling.
  const decor = [];
  const clearOf = (x, y, gap) => {
    if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return false;
    if (isWater(x, y)) return false;
    if (nearRoad(x, y, gap + 26)) return false;
    for (const s of solids) if (Math.hypot(x - s.x, y - s.y) < s.r + gap) return false;
    for (const lm of LANDMARKS) if (Math.hypot(x - lm.x, y - lm.y) < 95) return false;
    for (const d of decor) if (Math.hypot(x - d.x, y - d.y) < 52) return false;
    return true;
  };
  const kinds = ['oak', 'oak', 'pine', 'bush', 'rock', 'flowers', 'flowers'];
  let guard = 0;
  while (decor.length < 210 && guard++ < 6000) {
    const x = range(rng, 30, WORLD_W - 30);
    const y = range(rng, 30, WORLD_H - 30);
    const kind = kinds[Math.floor(rng() * kinds.length)];
    if (!clearOf(x, y, kind === 'flowers' ? 6 : 22)) continue;
    const d = { x, y, kind, s: range(rng, 0.8, 1.25), hue: rng() };
    decor.push(d);
    if (kind === 'oak' || kind === 'pine') solids.push({ x, y: y + 6, r: 15 });
  }

  return {
    seed,
    houses: HOUSES,
    solids,
    decor,
    landmarks: LANDMARKS,
    embers: EMBER_SPOTS.map((e) => ({ ...e, taken: false })),
  };
}
