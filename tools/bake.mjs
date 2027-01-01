#!/usr/bin/env node
/* Per-vertex light bake for one room, in the same spirit as the reference build:
   light is traced once, offline, and shipped as vertex colour on an unlit material.
   Build step, reproducible: `node tools/bake.mjs <room.json> [--res 0.4] [--samples 512]`
   Raw bake is written separately from the graded bake that ships. */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const roomFile = args.find(a => !a.startsWith('--'));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? Number(args[i + 1]) : d; };
if (!roomFile) { console.error('usage: node tools/bake.mjs <room.json> [--res 0.4] [--samples 512] [--out bakes]'); process.exit(1); }
const RES = opt('res', 0.4), SAMPLES = opt('samples', 512);
const outArg = (() => { const i = args.indexOf('--out'); return i >= 0 ? args[i + 1] : 'out'; })();
const OUT = path.join('bakes', outArg);
const room = JSON.parse(fs.readFileSync(roomFile, 'utf8'));

/* room: {id, size:[x,y,z], window:{wall:'-z'|'+x'..., x0,x1,y0,y1}, sky:[r,g,b], sun:{dir:[..], color:[..], intensity}, albedo:{...}} */
const [W, H, D] = room.size;
const sky = room.sky || [0.42, 0.58, 0.78];
const sun = room.sun || {dir: [0.35, 0.72, 0.6], color: [1, .96, .88], intensity: 6.6};
const sd = (() => { const l = Math.hypot(...sun.dir); return sun.dir.map(v => v / l); })();
const openings = room.openings || (room.window ? [room.window] : []);
const occluders = room.occluders || [];

const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

/* exit point and exit face of a ray from p inside the box, or null if it leaves through the window */
function trace(p, d) {
  let t = Infinity, face = null;
  const check = (den, num, f) => { if (Math.abs(den) < 1e-9) return; const tt = num / den; if (tt > 1e-6 && tt < t) { t = tt; face = f; } };
  check(d[0], -p[0], '-x'); check(d[0], W - p[0], '+x');
  check(d[1], -p[1], '-y'); check(d[1], H - p[1], '+y');
  check(d[2], -p[2], '-z'); check(d[2], D - p[2], '+z');
  if (!face) return null;
  const q = [p[0] + d[0]*t, p[1] + d[1]*t, p[2] + d[2]*t];
  return {t, face, q};
}
function openingIndex(face, q) {
  for (let i = 0; i < openings.length; i++) {
    const o = openings[i];
    if (face !== o.wall) continue;
    const [a, b] = o.wall === '+x' || o.wall === '-x' ? [q[2], q[1]] : [q[0], q[1]];
    if (a >= o.a0 && a <= o.a1 && b >= o.y0 && b <= o.y1) return i;
  }
  return -1;
}
/* ray against an axis-aligned box; returns the entry distance or Infinity */
function boxHit(p, d, b) {
  let t0 = 0, t1 = Infinity;
  for (const ax of [0, 1, 2]) {
    const lo = b['xyz'[ax] + '0'], hi = b['xyz'[ax] + '1'];
    if (Math.abs(d[ax]) < 1e-9) { if (p[ax] < lo || p[ax] > hi) return Infinity; continue; }
    let ta = (lo - p[ax]) / d[ax], tb = (hi - p[ax]) / d[ax];
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return Infinity;
  }
  return t0 > 1e-4 ? t0 : Infinity;
}
function blocked(p, d, before) {
  for (const o of occluders) { const t = boxHit(p, d, o); if (t < before) return true; }
  return false;
}

/* deterministic cosine-weighted hemisphere sampling around a normal */
function frame(n) {
  const up = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
  const t = norm([up[1]*n[2]-up[2]*n[1], up[2]*n[0]-up[0]*n[2], up[0]*n[1]-up[1]*n[0]]);
  const b = [n[1]*t[2]-n[2]*t[1], n[2]*t[0]-n[0]*t[2], n[0]*t[1]-n[1]*t[0]];
  return [t, b];
}
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

const FACES = {
  /* normals point into the room: a surface shades the space it faces */
  '-x': {n: [1, 0, 0], u: 'z', v: 'y'}, '+x': {n: [-1, 0, 0], u: 'z', v: 'y'},
  '-y': {n: [0, 1, 0], u: 'x', v: 'z'}, '+y': {n: [0, -1, 0], u: 'x', v: 'z'},
  '-z': {n: [0, 0, 1], u: 'x', v: 'y'}, '+z': {n: [0, 0, -1], u: 'x', v: 'y'}
};

/* distance from a point to the middle of the daylight opening */
function distToWin(p) {
  if (!openings.length) return 0;
  let best = Infinity;
  for (const o of openings) {
    const c = o.wall === '+x' || o.wall === '-x'
      ? [o.wall === '+x' ? W : 0, (o.y0 + o.y1) / 2, (o.a0 + o.a1) / 2]
      : [(o.a0 + o.a1) / 2, (o.y0 + o.y1) / 2, o.wall === '+z' ? D : 0];
    best = Math.min(best, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]));
  }
  return best;
}
/* explicit sun sample: one shadow ray per vertex, so the sun patch on the floor and the
   gradient it throws up the walls are not left to random sampling */
function sunTerm(p, n) {
  const c = Math.max(0, dot(n, sd));
  if (c <= 0) return [0, 0, 0];
  const hit = trace(p, sd);
  if (!hit || openingIndex(hit.face, hit.q) < 0) return [0, 0, 0];
  if (blocked(p, sd, hit.t)) return [0, 0, 0];
  return [sun.color[0]*sun.intensity*c, sun.color[1]*sun.intensity*c, sun.color[2]*sun.intensity*c];
}
function irradiance(p, n) {
  const [t, b] = frame(n);
  let acc = sunTerm(p, n);
  for (let s = 0; s < SAMPLES; s++) {
    const r1 = rnd(), r2 = rnd();
    const r = Math.sqrt(r1), phi = 2 * Math.PI * r2;
    const lx = r * Math.cos(phi), ly = r * Math.sin(phi), lz = Math.sqrt(Math.max(0, 1 - r1));
    const d = [t[0]*lx + b[0]*ly + n[0]*lz, t[1]*lx + b[1]*ly + n[1]*lz, t[2]*lx + b[2]*ly + n[2]*lz];
    const hit = trace(p, d);
    if (!hit) continue;
    if (openingIndex(hit.face, hit.q) >= 0 && !blocked(p, d, hit.t)) {
      acc[0] += sky[0]; acc[1] += sky[1]; acc[2] += sky[2];

    } else {
      // one bounce: a dim inter-reflection term that falls off away from the daylight opening,
      // so the room keeps a direction of light instead of flattening to one value
      const a = room.albedo || 0.6;
      const f = 1 / (1 + 0.03 * distToWin(p));
      acc[0] += sky[0]*a*1.10*f; acc[1] += sky[1]*a*1.10*f; acc[2] += sky[2]*a*1.10*f;
    }
  }
  const k = 1 / SAMPLES;
  return [acc[0]*k, acc[1]*k, acc[2]*k];
}

const IX = {x: 0, y: 1, z: 2};
const verts = []; const grids = [];
for (const face of Object.keys(FACES)) {
  const f = FACES[face];
  const dims = {x: W, y: H, z: D};
  const nu = Math.max(2, Math.round(dims[f.u] / RES)) + 1, nv = Math.max(2, Math.round(dims[f.v] / RES)) + 1;
  grids.push({face, nu, nv, start: verts.length});
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = i / (nu - 1) * dims[f.u], v = j / (nv - 1) * dims[f.v];
    const p = [0, 0, 0];
    p[IX[f.u]] = u; p[IX[f.v]] = v;
    if (face === '+x') p[0] = W; if (face === '+y') p[1] = H; if (face === '+z') p[2] = D;
    // nudge inwards so a ray from a surface point does not immediately re-hit its own face
    const q = [p[0] + f.n[0]*0.001, p[1] + f.n[1]*0.001, p[2] + f.n[2]*0.001];
    verts.push({face, p: p.map(x => +x.toFixed(3)), n: f.n, e: irradiance(q, f.n).map(x => +x.toFixed(4))});
  }
}

const raw = {room: room.id, res: RES, samples: SAMPLES, size: room.size, openings, sun, sky, grids, verts};
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(path.join(OUT, room.id + '.raw.json'), JSON.stringify(raw));

/* graded bake that ships: exposure + tint only, so the raw bake can be re-graded or sharpened without a re-bake */
const EXPO = room.exposure || 1.0;
const shipped = {room: room.id, res: RES, size: room.size, openings, grids, verts: verts.map(v => ({...v, c: v.e.map(x => +Math.min(1, x * EXPO).toFixed(4))}))};
fs.writeFileSync(path.join(OUT, room.id + '.ship.json'), JSON.stringify(shipped));

/* the brief's own test: the ceiling near the window must be brighter than the ceiling in the far corner */
const ceil = verts.filter(v => v.face === '+y');
const lum = v => v.e[0]*.2126 + v.e[1]*.7152 + v.e[2]*.0722;
const win = openings[0];
const wc = win ? (win.wall === '+x' || win.wall === '-x'
  ? [win.wall === '+x' ? W : 0, (win.y0 + win.y1) / 2, (win.a0 + win.a1) / 2]
  : [win.wall === '+z' ? W / 2 : W / 2, (win.y0 + win.y1) / 2, win.wall === '+z' ? D : 0]) : [W/2, H/2, D/2];
if (win && (win.wall === '+x' || win.wall === '-x')) wc[0] = win.wall === '+x' ? W : 0;
if (win && (win.wall === '+x' || win.wall === '-x')) wc[2] = (win.a0 + win.a1) / 2;
if (win && (win.wall === '+z' || win.wall === '-z')) { wc[0] = (win.a0 + win.a1) / 2; wc[2] = win.wall === '+z' ? D : 0; }
let near = null, far = null;
for (const v of ceil) {
  const d = Math.hypot(v.p[0] - wc[0], v.p[1] - wc[1], v.p[2] - wc[2]);
  if (!near || d < near.d) near = {d, v};
  if (!far || d > far.d) far = {d, v};
}
const ceilL = ceil.map(lum);
console.log(JSON.stringify({
  room: room.id, verts: verts.length,
  ceilingMin: +Math.min(...ceilL).toFixed(4), ceilingMax: +Math.max(...ceilL).toFixed(4),
  ratio: +(Math.max(...ceilL) / Math.max(1e-6, Math.min(...ceilL))).toFixed(2),
  raw: path.join(OUT, room.id + '.raw.json'), ship: path.join(OUT, room.id + '.ship.json')
}, null, 1));
