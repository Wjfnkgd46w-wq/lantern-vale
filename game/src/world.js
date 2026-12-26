// The vale itself: terrain, the river and lake, the roads and paths, the
// landmarks, the fields and props that fill each place, the people who live
// here, the side lanterns, and the three embers of the task.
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

// Dirt paths the road never reached: up to the windmill, down to the
// sunstones, and the last climb to the lighthouse door.
export const PATHS = [
  [[1150, 950], [1085, 770], [1005, 610], [988, 512]],
  [[2420, 890], [2475, 1140], [2452, 1355]],
  [[2760, 862], [2805, 888]],
  [[1300, 1520], [1335, 1548]],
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

// The vale lanterns: a small side task. Five posts stand dark along the
// roads; any traveller may light them again, and the vale remembers.
export const LANTERN_SPOTS = [
  { id: 'lantern-village', x: 500, y: 1012, at: 'Emberbrook Village' },
  { id: 'lantern-mill', x: 905, y: 520, at: 'the Millhill path' },
  { id: 'lantern-bridge', x: 1785, y: 1000, at: 'the Stone Bridge' },
  { id: 'lantern-harbour', x: 1290, y: 1500, at: 'Lantern Harbour' },
  { id: 'lantern-stones', x: 2398, y: 1358, at: 'the Sunstone Circle' },
];

// Crop plots and meadows, painted into the ground itself.
export const FIELDS = [
  { x: 640, y: 560, w: 280, h: 130, kind: 'wheat' },
  { x: 1080, y: 540, w: 240, h: 120, kind: 'wheat' },
  { x: 180, y: 740, w: 200, h: 110, kind: 'veg' },
  { x: 2030, y: 545, w: 270, h: 135, kind: 'meadow' },
  { x: 2590, y: 1015, w: 160, h: 95, kind: 'veg' },
  { x: 560, y: 1240, w: 230, h: 120, kind: 'meadow' },
];

// Set dressing with a place and a shape: market stalls, fences, signposts,
// tents and the rest. render.js knows each kind; a few carry a solid foot.
export const PROPS = [
  // Emberbrook village: market day never quite ends.
  { kind: 'stall', x: 255, y: 985, awning: '#b5502f' },
  { kind: 'stall', x: 585, y: 945, awning: '#46618c' },
  { kind: 'well', x: 455, y: 1005 },
  { kind: 'cart', x: 255, y: 1065 },
  { kind: 'barrels', x: 215, y: 955 },
  { kind: 'crates', x: 480, y: 1130 },
  { kind: 'signpost', x: 350, y: 1045 },
  { kind: 'fence', x: 660, y: 1145, w: 190 },
  // Millhill farm: fences, bales and the scarecrow on duty.
  { kind: 'fence', x: 780, y: 708, w: 270 },
  { kind: 'fence', x: 1200, y: 678, w: 230 },
  { kind: 'haybale', x: 700, y: 605 },
  { kind: 'haybale', x: 880, y: 652 },
  { kind: 'haybale', x: 1140, y: 592 },
  { kind: 'haybale', x: 1258, y: 638 },
  { kind: 'scarecrow', x: 782, y: 618 },
  { kind: 'sacks', x: 1025, y: 492 },
  { kind: 'signpost', x: 1105, y: 905 },
  // The road and the bridge.
  { kind: 'signpost', x: 872, y: 1008 },
  { kind: 'banner', x: 1470, y: 885 },
  { kind: 'banner', x: 1735, y: 885 },
  { kind: 'fence', x: 2050, y: 985, w: 240 },
  // The old grove: a bench under the grandmother tree.
  { kind: 'bench', x: 2305, y: 478 },
  { kind: 'crates', x: 2265, y: 520 },
  // Lantern harbour: a working shore.
  { kind: 'stall', x: 1215, y: 1395, awning: '#38684f' },
  { kind: 'rack', x: 1240, y: 1445 },
  { kind: 'crates', x: 1420, y: 1556 },
  { kind: 'barrels', x: 1362, y: 1558 },
  { kind: 'crates', x: 1150, y: 1520 },
  { kind: 'fence', x: 1170, y: 1570, w: 150 },
  { kind: 'boat2', x: 1565, y: 1478 },
  // Sunstone camp: someone keeps the old vigil.
  { kind: 'tent', x: 2358, y: 1492, cloth: '#b5502f' },
  { kind: 'tent', x: 2548, y: 1362, cloth: '#46618c' },
  { kind: 'campfire', x: 2450, y: 1428 },
  { kind: 'crates', x: 2510, y: 1478 },
  { kind: 'banner', x: 2400, y: 1330 },
  // Lighthouse head: the keeper's garden fence.
  { kind: 'fence', x: 2670, y: 1120, w: 170 },
  { kind: 'crates', x: 2752, y: 968 },
  { kind: 'barrels', x: 2650, y: 1000 },
];

// The people of the vale. A path makes a walker of them; without one they
// stay by their work. Their line is what they say when you come close.
export const NPCS = [
  {
    name: 'Maren', x: 380, y: 1030, coat: '#a03d63',
    line: 'Market day again. Mind the well, keeper.',
    path: [[380, 1030], [470, 1018], [472, 1082], [382, 1082]],
  },
  {
    name: 'Old Tomas', x: 560, y: 1008, coat: '#5b6a72',
    line: 'Five vale lanterns stand dark. Light them if you pass.',
  },
  {
    name: 'Pip', x: 1032, y: 588, coat: '#c98a2d',
    line: 'The Mill Ember keeps the crows off my wheat.',
    path: [[1032, 588], [1090, 620], [1032, 640]],
  },
  {
    name: 'Elder Wren', x: 2328, y: 472, coat: '#6a4a8c',
    line: 'The Grandmother Tree remembers every keeper.',
  },
  {
    name: 'Fisher Ana', x: 1285, y: 1512, coat: '#2d6a9f',
    line: 'The Harbour Ember keeps the fog off the water.',
  },
  {
    name: 'Camper Jo', x: 2502, y: 1468, coat: '#7a5230',
    line: 'We raise a stone for every year the lamp stayed dark.',
    path: [[2502, 1468], [2468, 1500], [2420, 1478]],
  },
  {
    name: 'Keeper Bram', x: 2742, y: 932, coat: '#38684f',
    line: 'Three embers, keeper. The lamp is waiting.',
  },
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
  for (const line of [ROAD_MAIN, ROAD_BRANCH, ...PATHS]) {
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
  { x: 225, y: 905, w: 80, h: 62, roof: 'blue' },
  { x: 655, y: 905, w: 78, h: 58, roof: 'red' },
  // Lantern harbour: the warehouse and two shore cottages.
  { x: 1165, y: 1455, w: 108, h: 74, roof: 'blue' },
  { x: 1120, y: 1615, w: 82, h: 60, roof: 'red' },
  { x: 1235, y: 1330, w: 76, h: 56, roof: 'red' },
  // The lighthouse keeper's cottage, below the tower.
  { x: 2690, y: 960, w: 86, h: 64, roof: 'blue' },
];

// Tree stands that belong to a place, planted as rings and woods rather
// than scattered: [centre x, centre y, ring radius, count, kinds].
const GROVES = [
  { x: 2380, y: 410, r: 150, n: 11, kinds: ['oak', 'oak', 'pine'] },
  { x: 350, y: 320, r: 125, n: 13, kinds: ['pine', 'pine', 'oak'] },
  { x: 2950, y: 1330, r: 115, n: 9, kinds: ['oak', 'pine'] },
  { x: 700, y: 1660, r: 120, n: 9, kinds: ['oak', 'oak', 'bush'] },
  { x: 1750, y: 240, r: 110, n: 8, kinds: ['pine', 'oak'] },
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
  for (const p of PROPS) {
    if (p.kind === 'well') solids.push({ x: p.x, y: p.y, r: 17 });
    if (p.kind === 'stall') solids.push({ x: p.x, y: p.y, r: 21 });
    if (p.kind === 'tent') solids.push({ x: p.x, y: p.y, r: 24 });
    if (p.kind === 'campfire') solids.push({ x: p.x, y: p.y, r: 15 });
    if (p.kind === 'fence') solids.push({ x: p.x, y: p.y, r: 26 });
  }

  // Scattered nature: trees, pines, bushes, rocks, flower drifts, grass
  // tufts and mushrooms, kept off the water, the roads and paths, the
  // buildings and each other by rejection sampling.
  const decor = [];
  const clearOf = (x, y, gap) => {
    if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return false;
    if (isWater(x, y)) return false;
    if (nearRoad(x, y, gap + 26)) return false;
    for (const s of solids) if (Math.hypot(x - s.x, y - s.y) < s.r + gap) return false;
    for (const lm of LANDMARKS) if (Math.hypot(x - lm.x, y - lm.y) < 95) return false;
    for (const d of decor) if (Math.hypot(x - d.x, y - d.y) < 46) return false;
    return true;
  };
  const kinds = ['oak', 'oak', 'pine', 'bush', 'rock', 'flowers', 'flowers', 'tuft', 'tuft', 'mushroom'];
  const inField = (x, y) => FIELDS.some((f) => x > f.x - 6 && x < f.x + f.w + 6 && y > f.y - 6 && y < f.y + f.h + 6);
  let guard = 0;
  while (decor.length < 330 && guard++ < 12000) {
    const x = range(rng, 30, WORLD_W - 30);
    const y = range(rng, 30, WORLD_H - 30);
    const kind = kinds[Math.floor(rng() * kinds.length)];
    if (!clearOf(x, y, kind === 'flowers' || kind === 'tuft' ? 4 : 20)) continue;
    if (inField(x, y) && !['flowers', 'tuft', 'mushroom'].includes(kind)) continue;
    const d = { x, y, kind, s: range(rng, 0.8, 1.25), hue: rng() };
    decor.push(d);
    if (kind === 'oak' || kind === 'pine') solids.push({ x, y: y + 6, r: 15 });
  }

  // The named woods: rings and stands planted around their landmarks.
  for (const grove of GROVES) {
    for (let i = 0; i < grove.n; i++) {
      const a = (i / grove.n) * Math.PI * 2 + rng() * 0.5;
      const rr = grove.r * range(rng, 0.55, 1.05);
      const x = grove.x + Math.cos(a) * rr;
      const y = grove.y + Math.sin(a) * rr * 0.78;
      if (isWater(x, y) || nearRoad(x, y, 30)) continue;
      if (Math.hypot(x - grove.x, y - grove.y) < 78) continue;
      const kind = grove.kinds[Math.floor(rng() * grove.kinds.length)];
      decor.push({ x, y, kind, s: range(rng, 0.9, 1.3), hue: rng() });
      if (kind === 'oak' || kind === 'pine') solids.push({ x, y: y + 6, r: 15 });
    }
  }

  return {
    seed,
    houses: HOUSES,
    solids,
    decor,
    landmarks: LANDMARKS,
    fields: FIELDS,
    props: PROPS,
    npcs: NPCS.map((n) => ({ ...n })),
    lanterns: LANTERN_SPOTS.map((l) => ({ ...l, lit: false })),
    embers: EMBER_SPOTS.map((e) => ({ ...e, taken: false })),
  };
}
