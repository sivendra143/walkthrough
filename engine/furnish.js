import * as THREE from 'three';
import {Batch, M, TX, mat, C, pbr, glassM, put} from './kit.js?v=202701012115';
import {ROOMS, FLAT} from './flat.js?v=202701012115';

const wood = () => M('fwood', {color: 0x8d6440, roughness: .7});
const wood2 = () => M('fwood2', {color: 0x6d4b2f, roughness: .7});
const fab = c => M('fab' + c, {color: c, roughness: .95});
const metal = () => M('fmetal', {color: 0xb9bcbe, metalness: .75, roughness: .3});
const marble = () => M('fmarble', {map: TX.marble(2, 2), roughness: .25});
const white = () => M('fwhite', {color: 0xf3f1ec, roughness: .5});
const dark = () => M('fdark', {color: 0x33383a, roughness: .6});

function bed(b, x, z, w, l, ry = 0) {
  const f = fab(0x6b6f74), sh = M('sheet', {color: 0xf2eee4, roughness: .95});
  b.box(w, .32, l, wood2(), x, .18, z, ry);
  b.box(w - .12, .3, l - .12, sh, x, .45, z, ry);
  b.box(w - .18, .12, l * .38, fab(0x9aa6ad), x - Math.sin(ry) * 0, .62, z + Math.cos(ry) * (l * .28), ry);
  b.box(w, .95, .1, wood(), x, .62, z - Math.cos(ry) * (l / 2 + .02), ry);
  for (const s of [-1, 1]) b.box(.55, .55, .42, wood2(), x + Math.cos(ry) * s * (w / 2 + .34), .3, z - Math.sin(ry) * s * (w / 2 + .34), ry);
}
function wardrobe(b, x, z, w, ry = 0) {
  b.box(w, 2.35, .62, wood(), x, 1.18, z, ry);
  b.box(w - .04, .04, .64, wood2(), x, 2.36, z, ry);
  for (let i = 1; i < Math.round(w / .6); i++) b.box(.02, 2.2, .64, wood2(), x - Math.cos(ry) * (w / 2 - i * .6), 1.18, z + Math.sin(ry) * (w / 2 - i * .6), ry);
}
function sofa(b, x, z, w, ry = 0, col = 0x8a9499) {
  const f = fab(col);
  b.box(w, .38, .95, f, x, .3, z, ry);
  b.box(w, .62, .26, f, x - Math.sin(ry) * .34, .62, z - Math.cos(ry) * .34, ry);
  for (const s of [-1, 1]) b.box(.24, .5, .95, f, x + Math.cos(ry) * s * (w / 2 - .12), .58, z - Math.sin(ry) * s * (w / 2 - .12), ry);
  b.box(w - .5, .12, .8, fab(0xc9cfd2), x, .52, z + Math.cos(ry) * .02, ry);
}
function table(b, x, z, w, d, h = .42, m = wood()) { b.box(w, .07, d, m, x, h, z); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(.07, h, .07, m, x + dx * (w / 2 - .12), h / 2, z + dz * (d / 2 - .12)); }
function chair(b, x, z, ry = 0, col = 0x7d6a52) {
  const f = fab(col);
  b.box(.46, .06, .46, f, x, .45, z, ry); b.box(.46, .52, .06, f, x - Math.sin(ry) * .2, .7, z - Math.cos(ry) * .2, ry);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(.05, .45, .05, wood2(), x + Math.cos(ry) * dx * .18 - Math.sin(ry) * dz * .18, .22, z - Math.sin(ry) * dx * .18 - Math.cos(ry) * dz * .18, ry);
}
function rug(b, x, z, w, d, col = 0xd8cdb9) { b.flat(w, d, M('rug' + col, {color: col, roughness: 1}), x, .012, z); }
function plant(b, x, z, s = 1) {
  b.cyl(.16 * s, .12 * s, .34 * s, 8, M('pot', {color: 0xb9a68a}), x, .17 * s, z);
  b.cyl(.03 * s, .03 * s, .5 * s, 5, M('stem', {color: 0x4d6b3a}), x, .55 * s, z);
  for (let i = 0; i < 4; i++) b.push(new THREE.SphereGeometry(.19 * s, 6, 5), M('leaf', {color: i % 2 ? 0x4f7d3a : 0x6a9a4b}), x + Math.cos(i * 1.7) * .14 * s, (.72 + i * .1) * s, z + Math.sin(i * 1.7) * .14 * s);
}
function wc(b, x, z, ry = 0) {
  b.box(.42, .38, .62, white(), x, .2, z, ry); b.box(.42, .5, .2, white(), x - Math.sin(ry) * .26, .42, z - Math.cos(ry) * .26, ry);
}
function basin(b, x, z, ry = 0) {
  b.box(.6, .12, .46, white(), x, .8, z, ry); b.cyl(.05, .05, .8, 6, white(), x, .4, z);
  b.box(.55, .7, .03, M('mirror', {color: 0xcfe3ea, metalness: .85, roughness: .08}), x - Math.sin(ry) * .2, 1.5, z - Math.cos(ry) * .2, ry);
}
function shower(b, x, z, w, d) {
  b.flat(w, d, M('shfloor', {map: TX.tile(2, 2), color: 0xd9dde0}), x, .02, z);
  b.box(.05, 2.0, d, glassM(), x - w / 2, 1.0, z);
  b.box(w, 2.0, .05, glassM(), x, 1.0, z - d / 2);
}
function tv(b, x, z, ry = 0, w = 1.5) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, w * .58, .06), M('tv', {color: 0x111417, roughness: .35, metalness: .3}));
  g.position.set(x, 1.45, z); g.rotation.y = ry; return g;
}
function lightsOn(parent) { return []; }

export function furnishFlat(parent, floorY, opts = {}) {
  const has = k => !!opts[k];
  const b = new Batch(), picks = [], lamps = [];
  const R = Object.fromEntries(ROOMS.map(r => [r[0], r]));
  const cx = r => (r[2] + r[4]) / 2, cz = r => (r[3] + r[5]) / 2;
  const F = y => y + floorY;

  // floors
  const floorMat = {
    marble: pbr('marble_01', 6, 5, {color: 0xf6f3ec, roughness: .35}),
    wood: pbr('wood_floor_deck', 8, 6, {color: 0xc9a880, roughness: .55}),
    tile: M('ftilefloor', {map: TX.tile(5, 5), roughness: .35, color: 0xe7e3da}),
    deck: M('fdeck', {map: TX.paver(3, 2), color: 0xc8bfae, roughness: .8})
  };
  const kind = id => /bath|powder|stl|utility|kitchen|slobby|core/.test(id) ? 'tile' : /balcony/.test(id) ? 'deck' : /bed|master/.test(id) ? 'wood' : 'marble';
  for (const [id, , x0, z0, x1, z1] of ROOMS) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    b.push(g, floorMat[kind(id)], (x0 + x1) / 2, .01, (z0 + z1) / 2);
  }
  // ceiling
  const ceil = new THREE.PlaneGeometry(FLAT.w, FLAT.d); ceil.rotateX(Math.PI / 2);
  b.push(ceil, M('fceil', {color: 0xf7f4ee, roughness: .95}), FLAT.w / 2, FLAT.h, FLAT.d / 2);

  // ---- furniture per room ----
  bed(b, cx(R.bed3), cz(R.bed3) + .6, 1.65, 2.1, 0); wardrobe(b, 1.6, .42, 2.4); table(b, .6, 3.6, .5, .5, .55); chair(b, .6, 3.0);
  bed(b, cx(R.master) + .2, cz(R.master) + 1.3, 1.95, 2.15); wardrobe(b, 1.2, 9.0, 2.6);
  b.box(.5, .5, .45, wood2(), cx(R.master) - 1.3, .28, cz(R.master) + 1.3); b.box(.5, .5, .45, wood2(), cx(R.master) + 1.75, .28, cz(R.master) + 1.3);
  bed(b, cx(R.bed2) - .3, cz(R.bed2) - .5, 1.6, 2.05); wardrobe(b, 20.9, 9.2, 1.2, Math.PI / 2);
  table(b, 17.9, 13.2, 1.2, .6, .75); chair(b, 17.9, 12.5, Math.PI);
  bed(b, cx(R.bed4) - .2, cz(R.bed4) + .3, 1.55, 2.0); wardrobe(b, 19.4, .42, 2.2);
  // baths
  wc(b, 1.0, 5.2); basin(b, 2.4, 4.85); shower(b, 2.6, 6.0, 1.3, 1.2);
  wc(b, 1.0, 7.0); basin(b, 2.4, 6.7); shower(b, 2.6, 7.9, 1.3, 1.2);
  wc(b, 19.0, 5.0, Math.PI / 2); basin(b, 20.8, 4.9); shower(b, 20.9, 6.1, 1.3, 1.2);
  wc(b, 19.0, 6.9, Math.PI / 2); basin(b, 20.8, 6.8); shower(b, 20.9, 7.9, 1.3, 1.2);
  wc(b, 13.8, 7.2); basin(b, 14.6, 8.1, -Math.PI / 2);
  wc(b, 10.0, 3.6); basin(b, 10.9, 2.7);
  // kitchen
  const k = R.kitchen;
  b.box(4.2, .9, .62, M('counter', {color: 0xdcd6c9, roughness: .5}), 7.4, .45, .42);
  b.box(4.2, .06, .64, M('countertop', {map: TX.marble(3, 1), roughness: .2}), 7.4, .93, .42);
  b.box(4.2, .75, .35, M('upper', {color: 0xe6e0d3}), 7.4, 1.85, .3);
  b.box(.6, .1, .5, metal(), 6.4, .95, .42); b.box(.6, .04, .5, dark(), 8.6, .95, .42);
  b.box(.9, 1.9, .7, metal(), 9.1, .95, 4.4); // fridge
  b.box(2.4, .9, .9, M('counter', {color: 0xdcd6c9}), 7.4, .45, 3.4);
  b.box(2.4, .06, .92, M('countertop', {map: TX.marble(2, 1), roughness: .2}), 7.4, .93, 3.4);
  b.box(.7, .06, .5, metal(), 7.4, .96, 3.4);
  b.box(.8, .5, .5, metal(), 7.4, 2.2, .55); // chimney
  // utility
  b.box(.62, .85, .62, white(), 9.95, .43, .45); b.box(.6, .1, .6, metal(), 10.1, .95, .45);
  b.box(1.0, .85, .55, M('counter', {color: 0xd9d3c6}), 10.9, .43, 1.9);
  // servant
  b.box(1.0, .35, 1.9, wood2(), 12.7, .2, .55); b.box(.95, .16, 1.8, fab(0x9aa1a6), 12.7, .42, .55);
  b.box(.55, 1.8, .5, wood(), 13.7, .9, .5);
  // dining
  table(b, cx(R.dining) - .4, cz(R.dining) + .1, 2.0, 1.05, .74, wood());
  if (has('dining_chair_02')) {
    for (let i = 0; i < 3; i++) { put(parent, 'dining_chair_02', cx(R.dining) - 1.0 + i * .8, .01, cz(R.dining) - .9, Math.PI, 1); put(parent, 'dining_chair_02', cx(R.dining) - 1.0 + i * .8, .01, cz(R.dining) + 1.1, 0, 1); }
  } else for (let i = 0; i < 3; i++) { chair(b, cx(R.dining) - 1.0 + i * .75, cz(R.dining) - .85, Math.PI); chair(b, cx(R.dining) - 1.0 + i * .75, cz(R.dining) + 1.05, 0); }
  b.box(1.6, .8, .42, wood2(), cx(R.dining) - .4, .4, 8.1);
  // hall (living)
  rug(b, 8.4, 11.2, 3.6, 2.6, 0xd9cfbb);
  if (has('sofa_02')) put(parent, 'sofa_02', 8.4, .01, 10.1, Math.PI, 1);
  else sofa(b, 8.4, 10.0, 2.3, 0, 0x8d9aa1);
  if (has('mid_century_lounge_chair')) put(parent, 'mid_century_lounge_chair', 6.2, .01, 11.6, Math.PI / 2, 1);
  else sofa(b, 6.3, 11.4, 1.5, Math.PI / 2, 0x8d9aa1);
  if (has('CoffeeTable_01')) put(parent, 'CoffeeTable_01', 8.4, .01, 11.7, 0, 1);
  else table(b, 8.4, 11.6, 1.2, .6, .4, wood2());
  if (has('calathea_orbifolia_01')) put(parent, 'calathea_orbifolia_01', 11.0, .01, 8.9, 0, 1);
  if (has('drawer_cabinet')) put(parent, 'drawer_cabinet', 8.4, .01, 13.5, 0, 1);
  else b.box(2.2, .45, .45, wood(), 8.4, .24, 13.5);
  const tvA = tv(b, 8.4, 13.72, 0, 1.6); tvA.position.y = F(1.45); parent.add(tvA); picks.push(tvA);
  plant(b, 5.9, 13.4, 1.1); plant(b, 11.1, 8.9, 1.0);
  // drawing
  sofa(b, 14.2, 9.4, 2.0, 0, 0x9c8f7e);
  chair(b, 13.2, 11.6, Math.PI * .75); chair(b, 15.4, 11.6, -Math.PI * .75);
  table(b, 14.2, 11.0, .9, .9, .4, wood2());
  b.box(1.4, .8, .4, wood2(), 14.2, .4, 13.6);
  // foyer
  b.box(1.5, .8, .42, wood(), 12.0, .4, 5.35);
  b.box(1.2, 2.1, .38, M('puja', {color: 0xc9a86a, roughness: .5}), 11.6, 1.05, 5.45);
  b.box(.9, .45, .4, wood2(), 15.2, .22, 8.1);
  // balcony
  chair(b, 7.2, 15.4, Math.PI * .5, 0x6f7c6a); chair(b, 8.4, 15.4, Math.PI * .5, 0x6f7c6a);
  table(b, 7.8, 15.3, .6, .6, .4, wood2()); plant(b, 10.4, 15.6, 1.0); plant(b, 14.8, 15.6, 1.0);
  // core: two lifts + stair
  const liftMat = M('liftdoor', {metalness: .8, roughness: .25, color: 0xb6bcc0});
  for (const [lx, lz] of [[14.7, .35], [16.1, .35]]) {
    b.box(1.25, 2.15, .08, liftMat, lx, 1.1, lz);
    b.box(1.35, .12, .12, metal(), lx, 2.24, lz);
    b.box(.16, .26, .05, M('callbtn', {color: 0xd9b26a, metalness: .5, roughness: .3}), lx + .82, 1.1, lz);
  }
  for (let i = 0; i < 9; i++) { const y = .16 + i * .17; b.box(1.5, .16, .3, M('stair', {color: 0xd8d2c6}), 15.4 + (i % 2 ? .35 : -.35), y, 2.4 + i * .28); }
  b.box(.1, 1.0, 2.6, metal(), 16.4, .55, 3.4); b.box(.1, 1.0, 2.6, metal(), 14.4, .55, 3.4);
  b.box(.6, .5, .06, M('floorno', {color: 0x2b3a3c}), 15.6, 2.5, 4.94);
  // ceiling lights (emissive discs) + lamp points
  for (const [id, x, z] of [['hall', 8.4, 11.2], ['dining', 8.2, 6.7], ['master', 2.6, 11.2], ['bed2', 19.4, 11.2], ['bed3', 2.6, 2.3], ['bed4', 19.4, 2.3], ['foyer', 14.0, 6.7], ['kitchen', 7.4, 2.6], ['drawing', 14.2, 11.2]]) {
    if (id === 'hall' && has('modern_ceiling_lamp_01')) put(parent, 'modern_ceiling_lamp_01', x, FLAT.h - .5, z, 0, 1);
    else b.push(new THREE.CylinderGeometry(.22, .22, .05, 12), M('lamp', {color: 0xfff6e0, emissive: 0xffe9b8, emissiveIntensity: 1}), x, FLAT.h - .06, z);
  }
  b.flush(parent);

  // point lights for the flat (kept few)
  const pl = [];
  for (const [x, z, i] of [[8.4, 11.2, 26], [14.0, 7.0, 18], [2.6, 11.0, 18], [19.4, 11.2, 16], [2.6, 2.3, 14], [19.4, 2.3, 14], [7.4, 2.6, 16], [15.6, 11.2, 14]]) {
    const p = new THREE.PointLight(0xffe9c8, i, 18, 2); p.position.set(x, F(2.55), z); parent.add(p); pl.push(p);
  }
  return {picks, lights: pl, base: pl.map(l => l.intensity), lamps};
}
