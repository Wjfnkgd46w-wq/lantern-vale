// Lantern Vale: shared constants for the world, the mover speeds and the palette.
// Every other module reads its numbers from here so the world stays consistent.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 3200;
export const WORLD_H = 2000;

// Movement speeds in world pixels per second, one per way of crossing the vale.
export const SPEED = {
  walk: 165,
  run: 250,
  horse: 355,
  boat: 300,
};

// How close the traveller must be to a thing before E interacts with it.
export const REACH = 64;

// The river runs down the middle of the vale; the lake spreads at its south end.
export const RIVER = { x0: 1500, x1: 1700 };
export const LAKE = { cx: 1600, cy: 1660, rx: 350, ry: 310 };
export const BRIDGE = { x0: 1460, x1: 1740, y0: 902, y1: 998 };

export const COLORS = {
  grass: '#79a84f',
  grassDark: '#6b9a44',
  grassLight: '#8cb964',
  hill: '#93b968',
  sand: '#e3d194',
  water: '#3f7fbf',
  waterDeep: '#356da6',
  waterSparkle: '#bfe0f7',
  roadEdge: '#a8845c',
  roadFill: '#cfa96f',
  wood: '#8a5a33',
  woodDark: '#6e4525',
  roofRed: '#b5502f',
  roofBlue: '#46618c',
  stone: '#9aa0a3',
  stoneDark: '#7c8287',
  leaf: '#4e7d32',
  leafDark: '#3e6527',
  trunk: '#6e4a26',
  ember: '#ffb347',
  emberCore: '#fff3c4',
  lampLit: '#ffe9a3',
  ink: '#22301c',
  paper: '#f6ecd2',
};
