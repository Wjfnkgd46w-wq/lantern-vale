// All drawing: the pre-rendered terrain, the y-sorted things that stand in the
// vale, the traveller, the horse and the boat, the HUD, and the full map.
// Nothing here changes the game state; main.js hands in a snapshot each frame.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, LAKE, RIVER, BRIDGE, COLORS as C } from './config.js';
import { ROAD_MAIN, ROAD_BRANCH, LAMP } from './world.js';
import { mulberry32 } from './random.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// ---- static terrain, painted once onto an offscreen canvas ----

function paintTerrain(world) {
  const cv = document.createElement('canvas');
  cv.width = WORLD_W;
  cv.height = WORLD_H;
  const g = cv.getContext('2d');
  const rng = mulberry32(99);

  g.fillStyle = C.grass;
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let i = 0; i < 260; i++) {
    const x = rng() * WORLD_W;
    const y = rng() * WORLD_H;
    ellipse(g, x, y, 60 + rng() * 150, 40 + rng() * 90, rng() > 0.5 ? C.grassDark : C.grassLight);
  }
  // Hills under the windmill, the grandmother tree and the lighthouse.
  ellipse(g, 980, 440, 300, 210, C.hill);
  ellipse(g, 2380, 410, 330, 220, C.hill);
  ellipse(g, 2830, 850, 320, 240, C.hill);

  // Sand on the river banks and around the lake shore.
  g.fillStyle = C.sand;
  g.fillRect(RIVER.x0 - 26, 0, 26, WORLD_H);
  g.fillRect(RIVER.x1, 0, 26, WORLD_H);
  ellipse(g, LAKE.cx, LAKE.cy, LAKE.rx + 30, LAKE.ry + 30, C.sand);

  // Water: river band plus the lake, with a few deep patches.
  g.fillStyle = C.water;
  g.fillRect(RIVER.x0, 0, RIVER.x1 - RIVER.x0, WORLD_H);
  ellipse(g, LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry, C.water);
  g.fillStyle = C.waterDeep;
  ellipse(g, 1600, 500, 60, 190, C.waterDeep);
  ellipse(g, 1520, 1560, 120, 90, C.waterDeep);
  ellipse(g, 1750, 1780, 130, 80, C.waterDeep);

  // Roads: a dark edge under a lighter fill, drawn as one stroked path each.
  for (const line of [ROAD_MAIN, ROAD_BRANCH]) {
    for (const [width, color] of [[48, C.roadEdge], [38, C.roadFill]]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.beginPath();
      line.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
      g.stroke();
    }
  }
  // Village square cobbles.
  ellipse(g, 420, 990, 120, 84, '#c9b489');
  ellipse(g, 420, 990, 96, 64, '#d6c294');

  // The stone bridge deck across the river, on the road's line.
  g.fillStyle = C.stone;
  g.fillRect(BRIDGE.x0, BRIDGE.y0, BRIDGE.x1 - BRIDGE.x0, BRIDGE.y1 - BRIDGE.y0);
  g.fillStyle = C.stoneDark;
  for (let x = BRIDGE.x0 + 14; x < BRIDGE.x1 - 8; x += 34) g.fillRect(x, BRIDGE.y0 + 6, 3, BRIDGE.y1 - BRIDGE.y0 - 12);
  g.fillRect(BRIDGE.x0, BRIDGE.y0 - 8, BRIDGE.x1 - BRIDGE.x0, 12);
  g.fillRect(BRIDGE.x0, BRIDGE.y1 - 4, BRIDGE.x1 - BRIDGE.x0, 12);

  // Harbour dock: planks reaching from the shore to the moored boat.
  g.fillStyle = C.wood;
  g.fillRect(1330, 1546, 150, 26);
  g.fillStyle = C.woodDark;
  for (let x = 1340; x < 1472; x += 18) g.fillRect(x, 1549, 3, 20);
  g.fillRect(1330, 1540, 10, 38);
  g.fillRect(1470, 1540, 10, 38);

  // Sunstone circle: a ring of standing stones on the south-east meadow.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = 2450 + Math.cos(a) * 62;
    const y = 1420 + Math.sin(a) * 44;
    g.fillStyle = C.stone;
    g.fillRect(x - 9, y - 26, 18, 30);
    g.fillStyle = C.stoneDark;
    g.fillRect(x - 9, y - 26, 18, 5);
  }
  return cv;
}

// ---- individual things ----

function drawTree(g, d, t) {
  const sway = Math.sin(t / 900 + d.x * 0.05) * 2;
  g.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(g, d.x, d.y + 12, 20 * d.s, 6, 'rgba(0,0,0,0.15)');
  if (d.kind === 'rock') {
    g.fillStyle = C.stone;
    ellipse(g, d.x, d.y, 14 * d.s, 10 * d.s, C.stone);
    ellipse(g, d.x - 4, d.y - 4, 8 * d.s, 5 * d.s, '#b3b8bb');
    return;
  }
  if (d.kind === 'flowers') {
    const cols = ['#e77fa2', '#f2d06b', '#ffffff', '#c792e8'];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + d.hue * 9;
      g.fillStyle = cols[i % cols.length];
      g.beginPath();
      g.arc(d.x + Math.cos(a) * 12 * d.s, d.y + Math.sin(a) * 7 * d.s, 3.2, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  g.fillStyle = C.trunk;
  g.fillRect(d.x - 3.5 * d.s, d.y - 4, 7 * d.s, 16 * d.s);
  if (d.kind === 'pine') {
    g.fillStyle = C.leafDark;
    for (let i = 0; i < 3; i++) {
      const w = (30 - i * 7) * d.s;
      const y = d.y - 12 - i * 13 * d.s;
      g.beginPath();
      g.moveTo(d.x - w / 2, y);
      g.lineTo(d.x + w / 2, y);
      g.lineTo(d.x, y - 22 * d.s);
      g.closePath();
      g.fill();
    }
  } else if (d.kind === 'bush') {
    ellipse(g, d.x + sway * 0.4, d.y - 8 * d.s, 15 * d.s, 11 * d.s, C.leaf);
    ellipse(g, d.x - 9 * d.s, d.y - 4 * d.s, 10 * d.s, 8 * d.s, C.leafDark);
  } else {
    ellipse(g, d.x + sway * 0.5, d.y - 22 * d.s, 21 * d.s, 18 * d.s, C.leaf);
    ellipse(g, d.x - 12 * d.s, d.y - 14 * d.s, 13 * d.s, 11 * d.s, C.leafDark);
    ellipse(g, d.x + 12 * d.s, d.y - 13 * d.s, 12 * d.s, 10 * d.s, C.leafDark);
  }
}

function drawHouse(g, h) {
  g.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(g, h.x, h.y + h.h / 2 + 8, h.w * 0.62, 9, 'rgba(0,0,0,0.15)');
  g.fillStyle = '#efe3c2';
  g.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  g.fillStyle = h.roof === 'red' ? C.roofRed : C.roofBlue;
  g.beginPath();
  g.moveTo(h.x - h.w / 2 - 10, h.y - h.h / 2 + 4);
  g.lineTo(h.x + h.w / 2 + 10, h.y - h.h / 2 + 4);
  g.lineTo(h.x, h.y - h.h / 2 - 26);
  g.closePath();
  g.fill();
  g.fillStyle = C.woodDark;
  g.fillRect(h.x - 9, h.y + h.h / 2 - 30, 18, 30);
  g.fillStyle = '#ffe9a3';
  g.fillRect(h.x - h.w / 2 + 12, h.y - 6, 13, 13);
  g.fillRect(h.x + h.w / 2 - 25, h.y - 6, 13, 13);
}

function drawWindmill(g, x, y, t) {
  g.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(g, x, y + 46, 44, 9, 'rgba(0,0,0,0.15)');
  g.fillStyle = '#e8dcc0';
  g.beginPath();
  g.moveTo(x - 26, y + 44);
  g.lineTo(x - 15, y - 44);
  g.lineTo(x + 15, y - 44);
  g.lineTo(x + 26, y + 44);
  g.closePath();
  g.fill();
  g.fillStyle = C.roofRed;
  g.beginPath();
  g.moveTo(x - 19, y - 42);
  g.lineTo(x + 19, y - 42);
  g.lineTo(x, y - 62);
  g.closePath();
  g.fill();
  g.fillStyle = C.woodDark;
  g.fillRect(x - 8, y + 16, 16, 28);
  // Turning sails.
  const a = t / 1600;
  g.strokeStyle = '#f3ead2';
  g.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const ang = a + (i * Math.PI) / 2;
    g.beginPath();
    g.moveTo(x, y - 40);
    g.lineTo(x + Math.cos(ang) * 52, y - 40 + Math.sin(ang) * 52);
    g.stroke();
  }
  g.fillStyle = C.woodDark;
  g.beginPath();
  g.arc(x, y - 40, 6, 0, Math.PI * 2);
  g.fill();
}

function drawGrandTree(g, x, y, t) {
  const sway = Math.sin(t / 1100) * 3;
  g.fillStyle = 'rgba(0,0,0,0.16)';
  ellipse(g, x, y + 40, 66, 12, 'rgba(0,0,0,0.16)');
  g.fillStyle = C.trunk;
  g.fillRect(x - 10, y - 26, 20, 62);
  g.beginPath();
  g.moveTo(x - 10, y - 6);
  g.lineTo(x - 34, y - 34);
  g.lineTo(x - 24, y - 38);
  g.lineTo(x - 4, y - 18);
  g.closePath();
  g.fill();
  ellipse(g, x + sway, y - 66, 62, 44, C.leaf);
  ellipse(g, x - 44 + sway, y - 44, 40, 30, C.leafDark);
  ellipse(g, x + 46 + sway, y - 42, 42, 31, C.leafDark);
  ellipse(g, x + sway * 0.6, y - 92, 36, 24, C.leaf);
  g.fillStyle = '#ffb347';
  for (let i = 0; i < 6; i++) {
    const a = i * 1.7 + 0.6;
    g.beginPath();
    g.arc(x + Math.cos(a) * 44 + sway, y - 58 + Math.sin(a) * 24, 3, 0, Math.PI * 2);
    g.fill();
  }
}

function drawLighthouse(g, x, y, lit, t) {
  g.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(g, x, y + 58, 48, 10, 'rgba(0,0,0,0.15)');
  if (lit) {
    const grad = g.createRadialGradient(x, y - 66, 8, x, y - 66, 190);
    grad.addColorStop(0, 'rgba(255,233,163,0.5)');
    grad.addColorStop(1, 'rgba(255,233,163,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y - 66, 190, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,240,190,0.55)';
    const a = Math.sin(t / 2400) * 0.5;
    for (const dir of [0, Math.PI]) {
      g.beginPath();
      g.moveTo(x, y - 66);
      g.lineTo(x + Math.cos(a + dir - 0.16) * 330, y - 66 + Math.sin(a + dir - 0.16) * 330);
      g.lineTo(x + Math.cos(a + dir + 0.16) * 330, y - 66 + Math.sin(a + dir + 0.16) * 330);
      g.closePath();
      g.fill();
    }
  }
  g.fillStyle = '#f2ede2';
  g.beginPath();
  g.moveTo(x - 24, y + 56);
  g.lineTo(x - 16, y - 40);
  g.lineTo(x + 16, y - 40);
  g.lineTo(x + 24, y + 56);
  g.closePath();
  g.fill();
  g.fillStyle = C.roofRed;
  g.fillRect(x - 24, y + 2, 48, 13);
  g.fillRect(x - 21, y - 30, 42, 12);
  g.fillStyle = lit ? C.lampLit : '#5b6a72';
  g.fillRect(x - 13, y - 62, 26, 20);
  g.fillStyle = C.ink;
  g.fillRect(x - 16, y - 68, 32, 6);
  g.beginPath();
  g.moveTo(x - 18, y - 68);
  g.lineTo(x + 18, y - 68);
  g.lineTo(x, y - 84);
  g.closePath();
  g.fill();
  g.fillStyle = C.woodDark;
  g.fillRect(x - 8, y + 30, 16, 26);
}

function drawStable(g, x, y) {
  g.fillStyle = C.wood;
  g.fillRect(x - 46, y - 20, 92, 52);
  g.fillStyle = C.woodDark;
  g.beginPath();
  g.moveTo(x - 56, y - 18);
  g.lineTo(x + 56, y - 18);
  g.lineTo(x, y - 48);
  g.closePath();
  g.fill();
  g.fillStyle = '#5d3c1f';
  g.fillRect(x - 20, y - 6, 40, 38);
  g.strokeStyle = C.woodDark;
  g.lineWidth = 4;
  g.strokeRect(x - 62, y + 34, 124, 22);
}

function drawEmber(g, e, t) {
  const bob = Math.sin(t / 380 + e.x) * 5;
  const glow = g.createRadialGradient(e.x, e.y + bob, 2, e.x, e.y + bob, 30);
  glow.addColorStop(0, 'rgba(255,179,71,0.85)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(e.x, e.y + bob, 30, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = C.ember;
  g.beginPath();
  g.arc(e.x, e.y + bob, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = C.emberCore;
  g.beginPath();
  g.arc(e.x - 2, e.y + bob - 2, 4, 0, Math.PI * 2);
  g.fill();
}

function drawHorse(g, h, t, withRider) {
  const moving = h.moving;
  const step = moving ? Math.sin(t / 90) * 5 : 0;
  const f = h.face >= 0 ? 1 : -1;
  g.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(g, h.x, h.y + 16, 30, 7, 'rgba(0,0,0,0.18)');
  g.strokeStyle = '#5d4028';
  g.lineWidth = 5;
  for (const [lx, ph] of [[-16, 0], [-8, Math.PI], [10, Math.PI], [18, 0]]) {
    const off = moving ? Math.sin(t / 90 + ph) * 6 : 0;
    g.beginPath();
    g.moveTo(h.x + lx * f, h.y + 4);
    g.lineTo(h.x + (lx + off) * f, h.y + 18);
    g.stroke();
  }
  g.fillStyle = '#8a5a33';
  ellipse(g, h.x, h.y - 4, 30, 15, '#8a5a33');
  g.beginPath();
  g.ellipse(h.x + 30 * f, h.y - 16, 13, 8, f * 0.5, 0, Math.PI * 2);
  g.fill();
  g.fillRect(h.x + 20 * f, h.y - 18, 16, 10);
  g.fillStyle = '#5d4028';
  g.beginPath();
  g.arc(h.x + 38 * f, h.y - 20, 4, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#5d4028';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(h.x - 28 * f, h.y - 10);
  g.quadraticCurveTo(h.x - 38 * f, h.y + step * 0.4, h.x - 34 * f, h.y + 12);
  g.stroke();
  g.fillStyle = '#b5502f';
  g.fillRect(h.x - 12, h.y - 16, 24, 12);
  if (withRider) drawTraveller(g, h.x, h.y - 30, h.face, t, true);
}

function drawBoat(g, b, t, withSailor) {
  const bob = Math.sin(t / 600 + b.x * 0.02) * 2;
  const f = b.face >= 0 ? 1 : -1;
  g.fillStyle = 'rgba(255,255,255,0.35)';
  ellipse(g, b.x, b.y + 12 + bob, 40, 8, 'rgba(255,255,255,0.35)');
  g.fillStyle = C.wood;
  g.beginPath();
  g.moveTo(b.x - 38 * f, b.y - 6 + bob);
  g.lineTo(b.x + 38 * f, b.y - 6 + bob);
  g.lineTo(b.x + 26 * f, b.y + 12 + bob);
  g.lineTo(b.x - 26 * f, b.y + 12 + bob);
  g.closePath();
  g.fill();
  g.fillStyle = C.woodDark;
  g.fillRect(b.x - 30 * f, b.y - 9 + bob, 60, 5);
  g.fillRect(b.x - 4, b.y - 8 + bob, 8, 12 + bob * 0);
  if (withSailor) drawTraveller(g, b.x - 8 * f, b.y - 12 + bob, b.face, t, true);
}

function drawTraveller(g, x, y, face, t, seated) {
  const bob = seated ? 0 : Math.abs(Math.sin(t / 130)) * -2.4;
  const yy = y + bob;
  g.fillStyle = '#2e6f6a';
  g.beginPath();
  g.moveTo(x - 10, yy + 14);
  g.quadraticCurveTo(x, yy - 14, x + 10, yy + 14);
  g.closePath();
  g.fill();
  g.fillStyle = '#e8b98a';
  g.beginPath();
  g.arc(x, yy - 12, 7.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#25655f';
  g.beginPath();
  g.arc(x, yy - 14, 8.5, Math.PI * 0.95, Math.PI * 2.05);
  g.lineTo(x + 8.5, yy - 10);
  g.lineTo(x - 8.5, yy - 10);
  g.closePath();
  g.fill();
  g.fillStyle = '#b5502f';
  g.fillRect(x + (face >= 0 ? 6 : -11), yy + 2, 6, 8);
}

// ---- HUD and overlays (screen space) ----

function drawHud(g, s) {
  roundRect(g, 16, 14, 604, 86, 10, 'rgba(24,32,20,0.72)');
  g.fillStyle = '#f6ecd2';
  g.font = 'bold 19px Georgia, serif';
  g.fillText('LANTERN VALE', 32, 42);
  g.font = '15px Georgia, serif';
  const quest = s.won
    ? 'The lighthouse burns again. The vale is lit!'
    : s.embers >= 3
      ? 'All 3 embers gathered — carry them to the Vale Lighthouse.'
      : `Gather the 3 scattered embers (carrying ${s.embers}), relight the lighthouse.`;
  g.fillText(quest, 32, 66);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i < s.embers ? C.ember : 'rgba(246,236,210,0.3)';
    g.beginPath();
    g.arc(36 + i * 22, 86, 7, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(246,236,210,0.85)';
  g.font = '13px Georgia, serif';
  g.fillText(s.mode === 'boat' ? 'On the water' : s.mode === 'horse' ? 'On horseback' : 'On foot', 108, 91);

  roundRect(g, 16, VIEW_H - 40, 560, 26, 8, 'rgba(24,32,20,0.55)');
  g.fillStyle = 'rgba(246,236,210,0.9)';
  g.font = '13px Georgia, serif';
  g.fillText('WASD / arrows — move · Shift — run · E — interact · M — map', 28, VIEW_H - 22);

  if (s.hint) {
    const w = g.measureText(s.hint).width + 44;
    roundRect(g, VIEW_W / 2 - w / 2, VIEW_H - 108, w, 34, 9, 'rgba(24,32,20,0.8)');
    g.fillStyle = '#ffe9a3';
    g.font = 'bold 16px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(s.hint, VIEW_W / 2, VIEW_H - 86);
    g.textAlign = 'left';
  }
}

function drawBanner(g, title, sub) {
  roundRect(g, VIEW_W / 2 - 330, 120, 660, 118, 14, 'rgba(24,32,20,0.78)');
  g.fillStyle = '#ffe9a3';
  g.font = 'bold 40px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(title, VIEW_W / 2, 172);
  g.fillStyle = '#f6ecd2';
  g.font = '17px Georgia, serif';
  g.fillText(sub, VIEW_W / 2, 206);
  g.textAlign = 'left';
}

function drawMap(g, s) {
  g.fillStyle = 'rgba(16,22,14,0.66)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  const mw = 1080;
  const mh = 620;
  const mx = (VIEW_W - mw) / 2;
  const my = (VIEW_H - mh) / 2;
  roundRect(g, mx - 14, my - 14, mw + 28, mh + 28, 14, C.paper);
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  const px = (x) => mx + x * sx;
  const py = (y) => my + y * sy;
  g.fillStyle = '#a8c686';
  g.fillRect(mx, my, mw, mh);
  g.fillStyle = C.water;
  g.fillRect(px(1500), my, (1700 - 1500) * sx, mh);
  g.beginPath();
  g.ellipse(px(LAKE.cx), py(LAKE.cy), LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = C.roadFill;
  g.lineWidth = 7;
  g.lineCap = 'round';
  for (const line of [ROAD_MAIN, ROAD_BRANCH]) {
    g.beginPath();
    line.forEach(([x, y], i) => (i === 0 ? g.moveTo(px(x), py(y)) : g.lineTo(px(x), py(y))));
    g.stroke();
  }
  g.fillStyle = C.ink;
  g.font = 'bold 21px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('THE VALE OF LANTERNS', VIEW_W / 2, my + 30);
  g.font = '13px Georgia, serif';
  for (const lm of s.world.landmarks) {
    g.fillStyle = '#b5502f';
    g.beginPath();
    g.arc(px(lm.x), py(lm.y), 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = C.ink;
    g.fillText(lm.name, px(lm.x), py(lm.y) - 10);
  }
  for (const e of s.world.embers) {
    if (e.taken) continue;
    g.fillStyle = C.ember;
    g.beginPath();
    g.arc(px(e.x), py(e.y), 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#8a5a00';
    g.stroke();
  }
  // The traveller, as a small arrow.
  g.fillStyle = '#123c39';
  g.beginPath();
  g.arc(px(s.player.x), py(s.player.y), 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(px(s.player.x), py(s.player.y), 3, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = C.ink;
  g.font = '14px Georgia, serif';
  g.fillText('You are the white dot · orange dots are embers still waiting · M closes the map', VIEW_W / 2, my + mh - 12);
  g.textAlign = 'left';
}

// ---- the frame ----

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  let terrain = null;

  function draw(s) {
    if (!terrain || terrain.seed !== s.world.seed) {
      terrain = paintTerrain(s.world);
      terrain.seed = s.world.seed;
    }
    const t = s.timeMs;
    const cam = s.cam;
    g.fillStyle = '#22301c';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.save();
    g.translate(-cam.x, -cam.y);
    g.drawImage(terrain, 0, 0);

    // Animated sparkles on the visible water.
    g.fillStyle = C.waterSparkle;
    const rng = mulberry32(5);
    for (let i = 0; i < 90; i++) {
      const x = rng() * WORLD_W;
      const y = rng() * WORLD_H;
      if (x < cam.x - 20 || x > cam.x + VIEW_W + 20 || y < cam.y - 20 || y > cam.y + VIEW_H + 20) continue;
      const onWater = (x > 1500 && x < 1700) || ((x - LAKE.cx) / LAKE.rx) ** 2 + ((y - LAKE.cy) / LAKE.ry) ** 2 < 1;
      if (!onWater) continue;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t / 700 + i * 1.7));
      g.globalAlpha = tw * 0.8;
      g.fillRect(x, y, 7, 2);
    }
    g.globalAlpha = 1;

    // Y-sorted drawables: decor, buildings, creatures.
    const items = [];
    for (const d of s.world.decor) items.push({ y: d.y + 10, fn: () => drawTree(g, d, t) });
    for (const h of s.world.houses) items.push({ y: h.y + h.h / 2, fn: () => drawHouse(g, h) });
    items.push({ y: 486, fn: () => drawWindmill(g, 980, 440, t) });
    items.push({ y: 452, fn: () => drawGrandTree(g, 2380, 410, t) });
    items.push({ y: 912, fn: () => drawLighthouse(g, 2830, 850, s.won, t) });
    items.push({ y: 1064, fn: () => drawStable(g, 585, 1032) });
    for (const e of s.world.embers) if (!e.taken) items.push({ y: e.y + 4, fn: () => drawEmber(g, e, t) });
    if (s.mode !== 'boat') items.push({ y: s.boat.y + 14, fn: () => drawBoat(g, s.boat, t, false) });
    if (s.mode !== 'horse') items.push({ y: s.horse.y + 18, fn: () => drawHorse(g, s.horse, t, false) });
    if (s.mode === 'boat') items.push({ y: s.boat.y + 16, fn: () => drawBoat(g, s.boat, t, true) });
    else if (s.mode === 'horse') items.push({ y: s.horse.y + 18, fn: () => drawHorse(g, s.horse, t, true) });
    else items.push({ y: s.player.y + 14, fn: () => {
      g.fillStyle = 'rgba(0,0,0,0.18)';
      ellipse(g, s.player.x, s.player.y + 15, 13, 4.5, 'rgba(0,0,0,0.18)');
      drawTraveller(g, s.player.x, s.player.y, s.player.face, s.player.moving ? t : 0, false);
    } });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.fn();

    // Landmark name plates when the traveller is near.
    g.font = 'bold 15px Georgia, serif';
    g.textAlign = 'center';
    for (const lm of s.world.landmarks) {
      const d = Math.hypot(s.player.x - lm.x, s.player.y - lm.y);
      if (d > 300) continue;
      const label = lm.name;
      const w = g.measureText(label).width + 20;
      roundRect(g, lm.x - w / 2, lm.y - 128, w, 24, 7, 'rgba(24,32,20,0.66)');
      g.fillStyle = '#f6ecd2';
      g.fillText(label, lm.x, lm.y - 111);
    }
    g.textAlign = 'left';
    g.restore();

    drawHud(g, s);
    if (!s.started && !s.won) drawBanner(g, 'LANTERN VALE', 'The lighthouse has gone dark. Gather the three embers and light it again.');
    if (s.won) drawBanner(g, 'THE VALE IS LIT AGAIN', `You carried the embers home in ${s.timeText}. Press R to wander on.`);
    if (s.mapOpen) drawMap(g, s);
  }

  return { draw };
}
