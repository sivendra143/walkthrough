import * as THREE from 'three';
import {Batch, M, TX, mat, C, pbr, glassM} from './kit.js?v=202701012115';

export const FLAT = {w: 22, d: 16.3, h: 2.95};
export const ROOMS = [
  ['bed3',   'Bedroom 3',        0,   0,    5.2, 4.6],
  ['bath3',  'Bathroom',         0,   4.6,  3.4, 6.4],
  ['bathM',  'Master bathroom',  0,   6.4,  3.4, 8.4],
  ['passW',  'Passage',          3.4, 4.6,  5.2, 8.4],
  ['master', 'Master bedroom',   0,   8.4,  5.2, 14.0],
  ['kitchen','Kitchen',          5.2, 0,    9.6, 5.0],
  ['utility','Utility',          9.6, 0,    11.4, 2.4],
  ['stl',    'Servant toilet',   9.6, 2.4,  11.4, 4.2],
  ['servant','Servant room',     11.4, 0,   14.0, 3.2],
  ['slobby', 'Service lobby',    11.4, 3.2, 14.0, 5.0],
  ['core',   'Lift and stair',   14.0, 0,   16.8, 5.0],
  ['dining', 'Dining',           5.2, 5.0,  11.2, 8.4],
  ['foyer',  'Entrance',         11.2, 5.0, 16.8, 8.4],
  ['powder', 'Guest toilet',     13.4, 6.6, 15.0, 8.4],
  ['hall',   'Hall',             5.2, 8.4,  11.6, 14.0],
  ['drawing','Drawing room',     11.6, 8.4, 16.8, 14.0],
  ['balcony','Balcony',          5.2, 14.0, 16.8, 16.3],
  ['bed4',   'Bedroom 4',        16.8, 0,   22.0, 4.6],
  ['bath4',  'Bathroom',         18.1, 4.6, 22.0, 6.5],
  ['bath2',  'Bathroom',         18.1, 6.5, 22.0, 8.4],
  ['passE',  'Passage',          16.8, 4.6, 18.1, 8.4],
  ['bed2',   'Bedroom 2',        16.8, 8.4, 22.0, 14.0]
];
// [x, z, along] doors: a 1 m gap centred on the point, cut in the wall it sits on
export const DOORS = [
  [4.6, 4.6], [3.4, 5.5], [3.4, 7.4], [4.6, 8.4], [5.2, 6.6],
  [7.4, 5.0, 1.4], [9.6, 1.2], [10.5, 2.4], [12.6, 3.2], [12.6, 5.0],
  [11.2, 6.6, 1.6], [12.4, 8.4, 1.8], [14.8, 8.4, 1.6], [8.4, 8.4, 2.6],
  [9.0, 14.0, 2.6], [14.0, 14.0, 2.2], [16.8, 12.6], [17.4, 4.6], [18.1, 5.5], [18.1, 7.5],
  [17.4, 8.4], [16.8, 6.8, 1.4], [14.2, 6.6], [15.9, 5.0, 1.2]
];
// windows: [side, from, to, sill, head]  side: x0 x1 z0 z1 (outer faces of the flat)
export const WINDOWS = [
  ['x0', 1.2, 3.6, .9, 2.4], ['x0', 10.2, 12.8, .9, 2.4],
  ['x1', 10.4, 13.0, .9, 2.4], ['z0', 6.2, 8.6, 1.1, 2.3], ['z0', 18.4, 20.8, .9, 2.4],
  ['x0', 4.9, 6.0, 1.5, 2.3], ['x0', 6.8, 8.0, 1.5, 2.3], ['x1', 4.9, 6.1, 1.5, 2.3], ['x1', 6.7, 7.9, 1.5, 2.3],
  ['z1', 0.4, 4.8, .9, 2.4], ['z1', 17.4, 21.6, .9, 2.4]
];
const T = .12; // wall thickness

/* ---------- walls from the room rectangles ---------- */
function runs(edges) { // edges: Map key -> [lineCoord, start] ; returns merged runs per line
  const out = [];
  for (const [k, [line, from, to]] of edges) out.push([k, line, from, to]);
  const byLine = new Map();
  for (const [k, line, a, b] of out) { const key = k + '|' + line; if (!byLine.has(key)) byLine.set(key, []); byLine.get(key).push([Math.min(a, b), Math.max(a, b)]); }
  return byLine;
}
export function buildWalls(parent, doors, windows) {
  const b = new Batch();
  const H = FLAT.h, cut = [];
  const wallMat = pbr('painted_plaster_wall', 2, 1, {color: 0xf7f3ea});
  const extMat = pbr('painted_plaster_wall', 3, 1, {color: 0xece5d6});
  // horizontal (constant z) and vertical (constant x) edges
  const hz = new Map(), vx = new Map();
  const add = (map, line, a, b) => {
    for (let s = a; s < b - 1e-6; s += .1) {
      const k = line.toFixed(2) + ':' + s.toFixed(1);
      if (!map.has(k)) map.set(k, [line, s, s + .1]);
    }
  };
  for (const [, , x0, z0, x1, z1] of ROOMS) { add(hz, z0, x0, x1); add(hz, z1, x0, x1); add(vx, x0, z0, z1); add(vx, x1, z0, z1); }
  // group into merged runs
  const merge = map => {
    const by = new Map();
    for (const [, [line, a, b]] of map) { const k = line.toFixed(2); if (!by.has(k)) by.set(k, []); by.get(k).push([a, b]); }
    const out = [];
    for (const [line, segs] of by) {
      segs.sort((p, q) => p[0] - q[0]);
      let cur = null;
      for (const [a, b] of segs) { if (cur && a <= cur[1] + .01) cur[1] = Math.max(cur[1], b); else { if (cur) out.push([+line, cur[0], cur[1]]); cur = [a, b]; } }
      if (cur) out.push([+line, cur[0], cur[1]]);
    }
    return out;
  };
  const hLines = merge(hz), vLines = merge(vx);
  // doors punch gaps: [x,z,width] applies to the nearest line
  const gaps = {h: [], v: []};
  for (const [x, z, w = 1.0] of doors) {
    const near = (lines, c) => lines.some(([line, a, b]) => Math.abs(line - c) < .06 && x >= a - .01 && x <= b + .01);
    if (near(hLines, z)) gaps.h.push([z, x - w / 2, x + w / 2]);
    else if (near(vLines, x)) gaps.v.push([x, z - w / 2, z + w / 2]);
  }
  // windows punch the outer walls
  const win = {h: [], v: []};
  for (const [side, a, bb, sill, head] of windows) {
    if (side === 'x0') win.v.push([0, a, bb, sill, head]);
    if (side === 'x1') win.v.push([FLAT.w, a, bb, sill, head]);
    if (side === 'z0') win.h.push([0, a, bb, sill, head]);
    if (side === 'z1') win.h.push([FLAT.d, a, bb, sill, head]);
  }
  const emit = (dir, line, a, bEnd, gaps_, wins) => {
    let segs = [[a, bEnd]];
    for (const [gl, ga, gb] of gaps_) if (Math.abs(gl - line) < .06) segs = subtract(segs, ga, gb);
    const isOuter = (dir === 'h' && (Math.abs(line) < .06 || Math.abs(line - FLAT.d) < .06)) || (dir === 'v' && (Math.abs(line) < .06 || Math.abs(line - FLAT.w) < .06));
    const wl = wins.filter(w => Math.abs(w[0] - line) < .06);
    for (const [s, e] of segs) {
      // split by windows on this run
      const hits = wl.filter(w => w[2] > s && w[1] < e).sort((p, q) => p[1] - q[1]);
      let cur = s;
      for (const [, wa, wb, sill, head] of hits) {
        if (wa > cur) box(dir, line, cur, Math.min(wa, e), 0, H, isOuter);
        // sill below, head above, and glass
        if (sill > 0) box(dir, line, Math.max(wa, s), Math.min(wb, e), 0, sill, isOuter);
        if (head < H) box(dir, line, Math.max(wa, s), Math.min(wb, e), head, H, isOuter);
        const wg = dir === 'h' ? new THREE.BoxGeometry(Math.min(wb, e) - Math.max(wa, s), head - sill, .04) : new THREE.BoxGeometry(.04, head - sill, Math.min(wb, e) - Math.max(wa, s));
        b.push(wg, glassM(), dir === 'h' ? (Math.max(wa, s) + Math.min(wb, e)) / 2 : line, (sill + head) / 2, dir === 'h' ? line : (Math.max(wa, s) + Math.min(wb, e)) / 2);
        b.box(dir === 'h' ? Math.min(wb, e) - Math.max(wa, s) : .1, .06, dir === 'h' ? .1 : Math.min(wb, e) - Math.max(wa, s), M('sill', {color: 0xece5d6}), dir === 'h' ? (Math.max(wa, s) + Math.min(wb, e)) / 2 : line, sill, dir === 'h' ? line : (Math.max(wa, s) + Math.min(wb, e)) / 2);
        cur = Math.max(cur, wb);
      }
      if (cur < e) box(dir, line, cur, e, 0, H, isOuter);
    }
  };
  function box(dir, line, a, b, y0, y1, outer) {
    if (b - a < .02 || y1 - y0 < .02) return;
    const m = outer ? extMat : wallMat;
    if (dir === 'h') b2(a, b, y0, y1, line, m, true); else b2(a, b, y0, y1, line, m, false);
  }
  const b2 = (a, b3, y0, y1, line, m, horiz) => {
    const len = b3 - a, cy = (y0 + y1) / 2, h = y1 - y0;
    if (horiz) b.box(len, h, T, m, (a + b3) / 2, cy, line); else b.box(T, h, len, m, line, cy, (a + b3) / 2);
  };
  for (const [line, a, b3] of hLines) emit('h', line, a, b3, gaps.h, win.h);
  for (const [line, a, b3] of vLines) emit('v', line, a, b3, gaps.v, win.v);
  b.flush(parent);
  return {gaps, hLines, vLines};
}
function subtract(segs, a, b) {
  const out = [];
  for (const [s, e] of segs) {
    if (b <= s || a >= e) { out.push([s, e]); continue; }
    if (a > s) out.push([s, a]);
    if (b < e) out.push([b, e]);
  }
  return out;
}

/* ---------- collision grid ---------- */
export function solidGrid(doors) {
  const g = .2, nx = Math.ceil(FLAT.w / g), nz = Math.ceil(FLAT.d / g);
  const grid = new Uint8Array(nx * nz);
  const set = (x, z) => { const i = Math.floor(x / g), j = Math.floor(z / g); if (i >= 0 && j >= 0 && i < nx && j < nz) grid[j * nx + i] = 1; };
  // walls: any cell centre within T/2 + margin of a room edge, except doorways
  const near = (x, z) => {
    for (const [id, , x0, z0, x1, z1] of ROOMS) {
      if (id === 'balcony') continue;
      const inside = x > x0 - .01 && x < x1 + .01 && z > z0 - .01 && z < z1 + .01;
      if (!inside) continue;
      if ((Math.abs(x - x0) < T / 2 + .06 || Math.abs(x - x1) < T / 2 + .06 || Math.abs(z - z0) < T / 2 + .06 || Math.abs(z - z1) < T / 2 + .06)) return true;
    }
    return false;
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = (i + .5) * g, z = (j + .5) * g;
    if (x > FLAT.w - .06 || z > FLAT.d - .06) { grid[j * nx + i] = 1; continue; }
    if (near(x, z)) grid[j * nx + i] = 1;
  }
  for (const [dx, dz, w = 1.0] of doors) {
    for (let x = dx - w / 2; x <= dx + w / 2; x += g / 2) for (let z = dz - w / 2; z <= dz + w / 2; z += g / 2) {
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) {
        const i = Math.floor((x + a * g * .5) / g), j = Math.floor((z + c * g * .5) / g);
        if (i >= 0 && j >= 0 && i < nx && j < nz) grid[j * nx + i] = 0;
      }
    }
  }
  return {grid, g, nx, nz, solid: (x, z) => { const i = Math.floor(x / g), j = Math.floor(z / g); return i < 0 || j < 0 || i >= nx || j >= nz ? true : !!grid[j * nx + i]; }};
}
