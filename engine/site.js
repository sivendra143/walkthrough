import * as THREE from 'three';
import {Batch, M, TX, mat, C, pbr, libMat, outdoor, groundMat, roadMat, paverMat, put, tree, palm, hedge, bench, lampPost, umbrella, lounger, car, person, railing, steps, cardTree} from './kit.js?v=202701012115';

export const SITE = {x0: -48, x1: 72, z0: -26, z1: 86};
export const TOWER = {x0: 20, x1: 42, z0: 26, z1: 44, floors: 15, base: 4.6, storey: 3.5};

export function buildSite(parent, opts = {}) {
  const b = new Batch();
  const blocks = [];   // [x0,z0,x1,z1] blocked for walking
  const picks = [];    // clickable props
  const signs = [];
  const lamps = [];

  /* ground */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), groundMat(700, 700));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.set(10, 0, 30); parent.add(ground);
  // site lawn inside the wall
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(SITE.x1 - SITE.x0, SITE.z1 - SITE.z0), groundMat(60, 56));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set((SITE.x0 + SITE.x1) / 2, .02, (SITE.z0 + SITE.z1) / 2); lawn.receiveShadow = true; parent.add(lawn);

  /* boundary wall with coping */
  const wallM = pbr('painted_plaster_wall', 3, 1, {color: 0xe8e0cf});
  const seg = (x0, z0, x1, z1) => {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    b.box(.42, 2.1, L, wallM, (x0 + x1) / 2, 1.05, (z0 + z1) / 2, a);
    b.box(.5, .1, L, M('coping', {color: 0xd0c7b4}), (x0 + x1) / 2, 2.14, (z0 + z1) / 2, a);
    blocks.push([Math.min(x0, x1) - .3, Math.min(z0, z1) - .3, Math.max(x0, x1) + .3, Math.max(z0, z1) + .3]);
  };
  seg(SITE.x0, SITE.z1, SITE.x0, SITE.z0); seg(SITE.x1, SITE.z1, SITE.x1, SITE.z0);
  seg(SITE.x0, SITE.z0, SITE.x1, SITE.z0);
  seg(SITE.x0, SITE.z1, 25, SITE.z1); seg(35, SITE.z1, SITE.x1, SITE.z1);

  /* gate */
  const gateM = M('gatepillar', {color: 0xe8e0cf, roughness: .85});
  for (const gx of [24.2, 35.8]) {
    b.box(1.5, 3.3, 1.5, gateM, gx, 1.65, 81);
    b.box(1.8, .25, 1.8, M('gatecap', {color: 0xd9b26a, metalness: .4, roughness: .4}), gx, 3.4, 81);
    blocks.push([gx - .9, 80.2, gx + .9, 81.8]);
  }
  // gate leaves (open)
  const leafM = M('gateleaf', {color: 0x2f3b3c, metalness: .6, roughness: .35});
  for (const [lx, rot] of [[25.2, .18], [34.8, -.18]]) {
    b.box(.1, .12, 4.4, leafM, lx, 2.16, 79.2, rot);
    b.box(.1, .12, 4.4, leafM, lx, .12, 79.2, rot);
    for (let i = 0; i < 13; i++) {
      const t = -2.1 + i * 0.35;
      b.box(.07, 2.0, .07, leafM, lx + Math.sin(rot) * t * 0 + (rot > 0 ? t * Math.sin(rot) : -t * Math.sin(-rot)), 1.14, 79.2 + t * Math.cos(rot));
    }
  }
  // name board over the gate
  b.box(9.4, 1.05, .22, M('board', {color: 0x0e3234}), 30, 3.9, 80.9);
  signs.push(['SAI RESIDENCY', 30, 3.9, 80.75]);
  // a car on the drive, seen at a distance, and two people at the gate
  try { put(parent, 'hatchback', 27.2, 0, 74.2, Math.PI * .96, 1); } catch (e) {}
  person(b, 26.1, 78.6, .5, 0x3d5a75); person(b, 27.5, 77.9, 2.4, 0x7a4a4a);
  // security cabin
  b.box(3.2, 2.7, 2.6, M('cabin', {color: 0xe9e2d2}), 38.6, 1.35, 79.4);
  b.box(3.5, .18, 2.9, M('cabinroof', {color: 0x8d7a58}), 38.6, 2.78, 79.4);
  b.box(1.4, .9, .05, M('cabinglass', {color: 0x9fc4d4, roughness: .1, transparent: true, opacity: .5}), 38.6, 1.7, 78.08);
  blocks.push([37, 78.1, 40.2, 80.7]);

  /* driveway + porch */
  const paver = paverMat(4.5, 15);
  b.flat(9, 30, paver, 30, .04, 67);
  b.flat(15, 8, paver, 30, .04, 49.5);
  b.flat(22, 5, paver, 30, .045, 82.5);
  // porch canopy
  const canM = M('canopy', {color: 0xece5d5});
  b.box(15.5, .38, 7.2, canM, 30, 4.5, 49.5);
  for (const [cx2, cz2] of [[23, 46.6], [37, 46.6], [23, 52.4], [37, 52.4]]) b.cyl(.22, .26, 4.4, 10, M('col', {color: 0xe6dfcf}), cx2, 2.2, cz2);
  blocks.push([22.6, 46.2, 23.4, 47], [36.6, 46.2, 37.4, 47], [22.6, 52, 23.4, 52.8], [36.6, 52, 37.4, 52.8]);
  steps(b, 30, 45.6, 12, 3, .12, 0, M('porchstep', {color: 0xe6dfcf}));

  /* parking: covered, two rows of bays */
  const parkRoof = M('parkroof', {color: 0xdcd5c5});
  b.box(30, .28, 26, M('parkroof2', {color: 0xcfc3ac}), 0, 3.36, 57);
  b.box(30.6, .42, .6, M('parkfascia', {color: 0xbfb197}), 0, 3.2, 44.2); b.box(30.6, .42, .6, M('parkfascia', {color: 0xbfb197}), 0, 3.2, 69.8);
  for (let i = 0; i <= 6; i++) { b.cyl(.2, .2, 3.2, 8, M('col', {color: 0xe6dfcf}), -13 + i * 5, 1.6, 44.6); b.cyl(.2, .2, 3.2, 8, M('col', {color: 0xe6dfcf}), -13 + i * 5, 1.6, 69.4); }
  b.flat(29, 25, paverMat(9, 8), 0, .05, 57);
  const carCols = [0x2f3b45, 0x8b2f2c, 0xd8d3c6, 0x2c4a6b, 0x3a3f42, 0xb3a894];
  for (let i = 0; i < 6; i++) {
    const x = -11 + i * 4.4;
    b.flat(2.6, 5, M('bay', {color: 0xb9b2a2, roughness: .9}), x, .07, 48.4);
    if (i % 2 === 0) { car(b, x, 48.6, 0, carCols[i % carCols.length]); blocks.push([x - 1.3, 46, x + 1.3, 51.2]); }
    b.flat(2.6, 5, M('bay', {color: 0xb9b2a2, roughness: .9}), x, .07, 65.6);
    if (i % 3 !== 1) { car(b, x, 65.4, Math.PI, carCols[(i + 2) % carCols.length]); blocks.push([x - 1.3, 62.8, x + 1.3, 68]); }
  }
  // ramp mouth down to the basement
  b.box(7, .5, 3.4, M('ramp', {map: TX.road(2, 2), color: 0x8b8d90}), 12.5, .25, 73);
  b.box(.3, 1.1, 3.4, M('rampwall', {color: 0xded7c7}), 9.2, .55, 73); b.box(.3, 1.1, 3.4, M('rampwall', {color: 0xded7c7}), 15.8, .55, 73);
  blocks.push([9, 71.3, 16, 74.7]);
  // parking level -> lobby footpath
  b.flat(2.2, 22, M('footpath', {color: 0xd6cfbf}), 15.6, .06, 57);

  /* pool */
  const deck = paverMat(20, 23);   // paver.jpg holds about 1.2 m of setts, so 24 x 28 m needs 20 x 23
  b.flat(24, 28, deck, 57, .04, 43);
  for (const [px, pz, pw, pd] of [[57, 35.2, 14.8, .5], [57, 50.8, 14.8, .5], [49.4, 43, .5, 15.6], [64.6, 43, .5, 15.6]]) b.box(pw, .62, pd, M('poolwall', {color: 0xe6e0d1}), px, .31, pz);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), M('poolwater', {map: TX.water(3, 3), color: 0x14657e, roughness: .035, metalness: .1, envMapIntensity: 1.7, transparent: true, opacity: .97}));
  water.rotation.x = -Math.PI / 2; water.position.set(57, .575, 43); parent.add(water); picks.push(water);
  b.box(14, .06, 14, M('poolfloor', {color: 0x1f6076}), 57, .12, 43);
  blocks.push([49.5, 35.5, 64.5, 50.5]);
  for (let i = 0; i < 4; i++) { lounger(b, 46.6, 37 + i * 4); lounger(b, 67.4, 37 + i * 4, Math.PI); }
  for (let i = 0; i < 3; i++) { umbrella(b, 45.4, 39 + i * 5.4); umbrella(b, 68.6, 39 + i * 5.4); }
  for (const [px, pz] of [[47.2, 32.4], [66.8, 32.4], [47.2, 53.6], [66.8, 53.6]]) {
    b.box(2.2, .55, 2.2, M('dplantbox', {color: 0xcfc3a8}), px, .28, pz);
    b.box(1.9, .7, 1.9, M('dplantgreen', {color: 0x4a7a34, roughness: .95}), px, .85, pz);
  }
  person(b, 66.6, 44.4, -1.6, 0x3f5f4a); person(b, 29.2, 61.0, .4, 0x5a4a7a);
  person(b, -18.0, 52.0, 1.9, 0x7a4a3a); person(b, 24.6, 55.6, 2.6, 0x3a4a6a);
  railing(b, 45, 29, 69, 29, 1.0); railing(b, 45, 29, 45, 57, 1.0); railing(b, 69, 29, 69, 57, 1.0);
  blocks.push([44.8, 28.8, 69.2, 29.4]);

  /* clubhouse: gym, games, party hall */
  const clubM = M('club', {color: 0xece4d4});
  b.box(18, 3.8, 13, clubM, 56, 1.9, 15);
  b.box(19, .3, 14, M('clubroof', {color: 0x9a8563}), 56, 3.95, 15);
  for (const [cx3, cz3, cw, cd] of [[56, 8.6, 15, .12], [47.2, 15, .12, 11], [64.8, 15, .12, 11]]) b.box(cw, 1.9, cd, M('clubglass', {color: 0xa8c9d6, roughness: .1, transparent: true, opacity: .6}), cx3, 1.5, cz3);
  b.box(2.4, 2.3, .2, M('clubdoor', {color: 0x6d4b2f}), 56, 1.15, 21.5);
  blocks.push([46.8, 8.3, 65.2, 21.7]);
  // gym equipment
  for (let i = 0; i < 3; i++) b.box(1.1, .3, 2.0, M('gym', {color: 0x3a4247}), 50 + i * 2.4, .35, 10.5);
  for (let i = 0; i < 2; i++) b.box(.9, 1.5, .9, M('gym2', {color: 0x4a5459}), 50.5 + i * 3.0, .75, 13.6);
  b.box(.12, 2.2, 6, M('mirror', {color: 0xcfe3ea, metalness: .85, roughness: .07}), 47.5, 1.4, 12.4);
  // games: table tennis
  b.box(2.6, .08, 1.5, M('tt', {color: 0x2f6b4f}), 60, .78, 12); for (const s of [-1, 1]) b.box(.08, .78, .08, M('gym', {color: 0x3a4247}), 60 + s * 1.2, .39, 12);
  b.box(.03, .3, 1.5, M('ttnet', {color: 0xf2efe6}), 60, .95, 12);

  /* path network: gate to porch, porch to pool, clubhouse, play area, court and garden */
  const pathM = libMat('Concrete049', 6, 6, {color: 0xd9d2c2});
  const path = (x, z, w, d, ry = 0) => b.flat(w, d, pathM, x, .045, z, ry);
  path(44, 44, 12, 4); path(50, 30, 4, 26); path(50, 18, 4, 8);
  path(6, 20, 30, 4); path(-14, 24, 4, 8); path(-10, 40, 4, 34); path(-22, 46, 22, 4);
  path(20, 56, 20, 4); path(30, 70, 4, 18); path(38, 66, 12, 4); path(14, 12, 24, 4);
  path(-34, 8, 4, 40); path(-30, 70, 4, 14);
  /* planted beds with kerbs along the walls and round the fountain */
  const soil = M('soil', {color: 0x4a3a2c, roughness: 1}), kerb = libMat('Concrete034', 3, 1, {color: 0xbfb6a4});
  const bed = (x, z, w, d) => { b.box(w, .28, d, soil, x, .14, z); b.box(w + .16, .12, .12, kerb, x, .3, z - d / 2); b.box(w + .16, .12, .12, kerb, x, .3, z + d / 2); b.box(.12, .12, d, kerb, x - w / 2, .3, z); b.box(.12, .12, d, kerb, x + w / 2, .3, z); };
  bed(-44, 30, 3.2, 96); bed(66, 20, 3.2, 70); bed(10, -20, 100, 3.2); bed(10, 82.5, 26, 2.4);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bed(30 + Math.cos(a) * 5.2, 60 + Math.sin(a) * 5.2, 3.0, 1.4); }

  /* kids play area */
  b.flat(26, 18, M('softfall', {color: 0xc4703f, roughness: .95}), -20, .04, 26);
  b.box(2.2, 1.2, 2.2, M('play', {color: 0x3f8fa8}), -24, .6, 26);
  b.push(new THREE.CylinderGeometry(.9, .9, .18, 14), M('play2', {color: 0xe0b64a}), -24, 1.3, 26, .2);
  b.box(.9, 2.6, .9, M('play3', {color: 0xd9694f}), -20, 1.3, 24);
  for (const s of [-1, 1]) { b.box(.08, 2.2, .08, M('playframe', {color: 0x8d9a4a}), -20 + s * 2.2, 1.1, 28); }
  b.box(4.4, .1, .5, M('swing', {color: 0x4a6d8c}), -20, 2.2, 28);
  b.push(new THREE.TorusGeometry(2.2, .12, 6, 18), M('roundabout', {color: 0xd9694f}), -16, .5, 25, Math.PI / 2);
  for (let i = 0; i < 4; i++) { b.box(2.4, .08, .4, M('bench', {color: 0x8a6238}), -27 + i * 4.6, .45, 33); }
  blocks.push([-25.2, 24, -22.8, 27.2], [-21.2, 22.6, -18.8, 29], [-18.3, 24.8, -13.7, 25.4]);

  /* basketball court */
  b.flat(22, 13, M('court', {color: 0x2f6b8a, roughness: .9}), -22, .04, 57);
  b.box(22, .02, .06, M('line', {color: 0xf2efe6}), -22, .06, 57);
  for (const s of [-1, 1]) { b.box(.14, 3.2, .14, M('pole', {color: 0x3a4247}), -22 + s * 10.6, 1.6, 57); b.box(1.6, 1.0, .08, M('backboard', {color: 0xf2efe6}), -22 + s * 10.4, 3.0, 57); }
  blocks.push([-33.4, 50.2, -10.6, 63.8]);
  railing(b, -33.6, 50, -33.6, 64, 2.2); railing(b, -10.4, 50, -10.4, 64, 2.2);

  /* garden: gazebo, fountain, jogging loop, trees */
  const track = M('track', {color: 0xb43a2a, roughness: .95});
  b.push(new THREE.RingGeometry(28.6, 31.2, 72), track, -8, .05, 8, -Math.PI / 2, 0, 0, 1, 1, .66);
  b.push(new THREE.RingGeometry(27.2, 27.6, 72), M('trackline', {color: 0xf0e8d8}), -8, .06, 8, -Math.PI / 2, 0, 0, 1, 1, .66);
  b.cyl(3.2, 3.4, .7, 16, M('fount', {color: 0xded7c7}), 30, .35, 60);
  b.cyl(2.4, 2.4, .06, 16, M('fountwater', {color: 0x35b8d0, roughness: .2}), 30, .72, 60);
  blocks.push([26.6, 56.6, 33.4, 63.4]);
  b.box(6, .3, 6, M('gazebo', {color: 0xe6dfcf}), -30, 3.1, 4);
  for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) b.cyl(.16, .16, 3, 8, M('gazebocol', {color: 0x8d7a58}), -30 + dx, 1.5, 4 + dz);
  bench(b, -30, 4);
  for (let i = 0; i < 132; i++) {
    const x = SITE.x0 + 4 + (i * 37 % 108), z = SITE.z0 + 5 + (i * 53 % 100);
    if (x > 14 && x < 48 && z > 20 && z < 52) continue;
    if (x > 42 && z > 4 && z < 60) continue;
    if (x < -8 && z > 20 && z < 70) continue;
    if (Math.abs(x - 30) < 12 && z > 46) continue;
    cardTree(parent, x, z, 1.3 + (i % 5) * .22, [0xe8f2dc, 0xd2e4c2, 0xbfd6ae][i % 3]);
  }
  // foreground trees framing the approach (varied, some tall)
  for (let i = 0; i < 26; i++) cardTree(parent, SITE.x0 - 3 + (i * 4.7 % 128), SITE.z0 - 4 + (i % 2) * 2, 1.3 + (i % 4) * .18, [0xffffff, 0xd8e8cc][i % 2]);
  for (let i = 0; i < 14; i++) cardTree(parent, -60 - (i % 3) * 3, 12 + i * 5.6, 1.35 + (i % 3) * .2, [0xffffff, 0xdcead0][i % 2]);
  for (let i = 0; i < 14; i++) cardTree(parent, 88 + (i % 3) * 3, 10 + i * 5.6, 1.35 + (i % 3) * .2, [0xdcead0, 0xffffff][i % 2]);
  for (const [fx, fz, fs] of [[-4, 74, 1.5], [6, 70, 1.25], [-16, 62, 1.7], [16, 66, 1.35], [-26, 50, 1.6], [54, 58, 1.45], [60, 34, 1.55], [-34, 30, 1.5], [-20, 12, 1.6], [50, 8, 1.4]])
    cardTree(parent, fx, fz, fs, [0xffffff, 0xe6efe0, 0xd6e6c8][Math.abs(fx + fz) % 3]);
  for (let i = 0; i < 10; i++) palm(b, 20 + i * 4.6, 30.5, 1.15);
  for (let i = 0; i < 8; i++) palm(b, 17.5, 34 + i * 2.2, .8);
  for (let i = 0; i < 12; i++) lampPost(b, 26 + (i % 2) * 8, 54 + Math.floor(i / 2) * 5.4, 3.6);
  for (let i = 0; i < 8; i++) hedge(b, -34 + i * 3.4, 70, 3, 1.2, .75);

  /* neighbours: low-rise plots across the road and beside the site */
  const nbM = [pbr('painted_plaster_wall', 4, 3, {color: 0xd9cdb6}), pbr('painted_plaster_wall', 4, 3, {color: 0xcfc2a9}), pbr('painted_plaster_wall', 4, 3, {color: 0xe3d8c2})];
  const nb = [[-96, 62, 16, 13, 3], [-98, 18, 13, 17, 5], [-92, -30, 17, 15, 4], [118, 58, 17, 15, 4], [122, 2, 15, 19, 6], [112, -42, 19, 13, 3],
              [-46, -74, 19, 13, 2], [14, -80, 21, 13, 4], [64, -76, 17, 15, 5], [-20, 128, 21, 13, 2], [40, 130, 19, 13, 3], [78, 122, 15, 15, 2]];
  for (const [x, z, w2, d2, fl] of nb) {
    const hh = Math.abs(x * 7 + z * 13);
    const tone = hh % 6, hm = .82 + (hh % 5) * .07, bays = 2 + (hh % 3);
    const h = fl * 3.2 * hm;
    b.box(w2, h, d2, outdoor({map: TX.winGrid(Math.max(2, Math.round(w2 / (2.6 + (hh % 3) * .45))), Math.max(2, Math.round(h / 3.1)), tone), color: 0xd8c4a2}), x, h / 2, z);
    b.box(w2 + .6, .3, d2 + .6, M('nbroof', {color: [0xb9ad95, 0xc6b79c, 0xa89c86][hh % 3]}), x, h + .15, z);
    b.box(w2 * .3, 1.6, d2 * .3, M('nblift', {color: 0xcfc4ad}), x + w2 * .2, h + 1.1, z - d2 * .2);
    b.cyl(.9, .9, 1.2, 10, M('nbtank', {color: 0xe8e6e0}), x - w2 * .25, h + .9, z + d2 * .2);
    b.box(w2 + 3, 1.4, .3, M('nbwall', {color: 0xe0d8c6}), x, .7, z - d2 / 2 - 1.4);
  }
  /* nearer ring of buildings, so the site is not an island in a field */
  const near = [[-62, 44, 13, 12, 9], [-64, -6, 14, 13, 10], [-58, -50, 12, 12, 8], [86, 46, 13, 12, 9], [90, -8, 14, 14, 11], [84, -52, 13, 12, 8],
                [-30, -46, 12, 11, 7], [4, -52, 13, 11, 8], [40, -46, 12, 12, 9], [-14, 116, 14, 11, 7], [58, 118, 12, 12, 6],
                [-80, 96, 15, 12, 6], [104, 96, 14, 12, 7], [-84, -60, 15, 13, 8], [104, -60, 14, 13, 9],
                [-104, 34, 14, 13, 9], [-108, -18, 15, 12, 10], [-100, 80, 13, 12, 7], [124, 34, 14, 13, 10], [130, -22, 15, 12, 11],
                [-56, -84, 14, 12, 9], [22, -86, 13, 12, 8], [70, -84, 14, 12, 10]];
  for (const [x, z, w2, d2, fl] of near) {
    const hh = Math.abs(x * 5 + z * 11);
    const h = fl * 3.1 * (.84 + (hh % 6) * .06);
    const tone = hh % 6;
    const wall = libMat('PaintedPlaster017', Math.max(2, Math.round(w2 / 2.2)), Math.max(2, Math.round(h / 2.4)), {color: [0xd8c4a2, 0xd2bb96, 0xe0cdab, 0xcbb695][tone % 4]});
    const bays = Math.max(2, Math.round(w2 / 3.1)), floorsN = Math.max(1, Math.round(h / 3.1));
    const winM = M('nbwin', {color: 0x2b3540, roughness: .25, metalness: .35, envMapIntensity: 1.1});
    for (let fy = 0; fy < floorsN; fy++) for (let bx2 = 0; bx2 < bays; bx2++) {
      const wx = x - w2 / 2 + (bx2 + .5) * (w2 / bays), wy = (fy + .55) * (h / floorsN);
      b.box(w2 / bays * .46, h / floorsN * .44, .16, winM, wx, wy, z + d2 / 2 + .02);
      b.box(w2 / bays * .46, h / floorsN * .44, .16, winM, wx, wy, z - d2 / 2 - .02);
    }
    b.box(w2, h, d2, wall, x, h / 2, z);
    b.box(w2 + .5, .28, d2 + .5, M('nbroof2', {color: 0xc4b79c}), x, h + .14, z);
    // balconies on the two faces the camera sees, and a roofline that varies
    const slabM = M('nbslab', {color: 0xe2d1b0, roughness: .9});
    const railM = M('nbrail', {color: 0xbfae8c, roughness: .8});
    for (let f = 1; f < fl; f++) {
      const yy = f * 3.1;
      b.box(w2 * .82, .14, .8, slabM, x, yy + .06, z + d2 / 2 + .4);
      b.box(w2 * .82, .46, .06, railM, x, yy + .36, z + d2 / 2 + .78);
      b.box(.8, .14, d2 * .7, slabM, x + w2 / 2 + .4, yy + .06, z);
      b.box(.06, .46, d2 * .7, railM, x + w2 / 2 + .78, yy + .36, z);
    }
    const ph = .5 + (hh % 4) * .28;
    b.box(w2 + .7, ph, .24, M('nbpara', {color: 0xd6c4a0}), x, h + .28 + ph / 2, z + d2 / 2 + .12);
    b.box(.24, ph, d2 + .7, M('nbpara', {color: 0xd6c4a0}), x + w2 / 2 + .12, h + .28 + ph / 2, z);
    if (Math.abs(x + z) % 2 === 0) b.box(2.4, 1.7, 2.4, M('nbstair', {color: 0xd0bf9c}), x + w2 * .18, h + 1.15, z - d2 * .18);
    if (Math.abs(x + z) % 3 === 0) b.cyl(1.05, 1.05, 1.7, 12, M('nbtank2', {color: 0xe6e3da}), x - w2 * .2, h + 1.15, z + d2 * .12);
    b.box(w2 * .28, 1.4, d2 * .28, M('nblift2', {color: 0xd5cbb6}), x + w2 * .22, h + .95, z - d2 * .22);
  }
  /* field patches so the ground is not one flat green */
  for (let i = 0; i < 60; i++) {
    const a = (i * 137.5) * Math.PI / 180, rr = 130 + (i * 53 % 300);
    const x = 12 + Math.cos(a) * rr, z = 30 + Math.sin(a) * rr;
    if (x > -60 && x < 84 && z > -40 && z < 100) continue;
    b.flat(40 + (i % 5) * 18, 34 + (i % 4) * 14, M('field' + (i % 4), {color: [0x5c8339, 0x648b3d, 0x547b33, 0x6b9243][i % 4], roughness: 1}), x, .01 + (i % 3) * .002, z, (i % 7) * .4);
  }
  /* the road outside, with a footpath */
  b.flat(180, 14, roadMat(26, 2.2), 8, .04, 90);
  b.flat(180, 3.6, paverMat(45, 1), 8, .14, 81.8);
  b.flat(180, 3.6, paverMat(45, 1), 8, .14, 98.2);
  b.box(180, .22, 1.6, M('footpath', {color: 0xd6cfbf}), 8, .12, 82.2);
  for (let i = 0; i < 18; i++) b.box(2.4, .02, .14, M('roadline', {color: 0xded8c8}), -74 + i * 9, .09, 90);

  /* distant city: dense rings so the horizon is a city, not a field edge */
  const cityM = [0xd3cbbd, 0xc6bcae, 0xdcd4c6, 0xb5ab9e, 0xcdc0ad, 0xbeb2a0];
  for (let ring = 0; ring < 6; ring++) {
    const r = 168 + ring * 46, n = 22 + ring * 5;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + ring * .31;
      const jx = Math.sin(i * 12.9 + ring) * 16, jz = Math.cos(i * 7.7 + ring) * 16;
      const x = 12 + Math.cos(a) * r + jx, z = 30 + Math.sin(a) * r + jz;
      if (x > -70 && x < 96 && z > -48 && z < 108) continue;
      const hh = Math.abs(Math.round(x * 3 + z * 5 + ring * 17));
      const h = 26 + (hh % 8) * 5 + ring * 2;
      const w = 11 + (hh % 4) * 3.5, d = 11 + (hh % 3) * 4.5;
      b.box(w, h, d, M('cityw' + (hh % 6), {map: TX.winGrid(Math.max(2, Math.round(w / 3.2)), Math.max(3, Math.round(h / 3.2)), hh % 6), color: cityM[hh % 6], roughness: .95}), x, h / 2, z);
    }
  }

  /* streets and plot walls outside the boundary, so the site sits in a town, not a field */
  const outRoad = roadMat(26, 2.2);
  const roadY = .035;
  const streets = [[10, 118, 420, 13, 0], [10, -58, 420, 13, 0], [-118, 30, 13, 380, 0], [148, 30, 13, 380, 0], [-52, 150, 13, 260, 0]];
  for (const [sx, sz, sw, sd, rot] of streets) {
    b.flat(sw, sd, outRoad, sx, roadY, sz, rot);
    const along = sw > sd;
    const n = Math.floor((along ? sw : sd) / 9);
    for (let i = 0; i < n; i++) {
      const t = -((along ? sw : sd) / 2) + 6 + i * 9;
      b.box(3.4, .02, .16, M('outline', {color: 0xe2ddd0}), along ? sx + t : sx, roadY + .012, along ? sz : sz + t);
    }
  }
  const plotWall = M('plotwall', {color: 0xded5c2, roughness: .95});
  for (const [x, z, w2, d2] of near) {
    const hw = w2 / 2 + 3.2, hd = d2 / 2 + 3.2, wh = 1.5;
    b.box(hw * 2, wh, .18, plotWall, x, wh / 2, z + hd);
    b.box(hw * 2, wh, .18, plotWall, x, wh / 2, z - hd);
    b.box(.18, wh, hd * 2, plotWall, x + hw, wh / 2, z);
    b.box(.18, wh, hd * 2, plotWall, x - hw, wh / 2, z);
  }
  for (let i = 0; i < 46; i++) {
    const t = -180 + i * 8.4;
    cardTree(parent, -118 + 9, 30 + t, 1.2 + (i % 3) * .18, [0xe8f2dc, 0xd2e4c2][i % 2]);
    cardTree(parent, 148 - 9, 30 + t, 1.2 + ((i + 1) % 3) * .18, [0xd2e4c2, 0xe8f2dc][i % 2]);
  }
  for (let i = 0; i < 40; i++) {
    const t = -190 + i * 9.4;
    cardTree(parent, 10 + t, 118 + 9, 1.15 + (i % 4) * .16, [0xe8f2dc, 0xbfd6ae][i % 2]);
    cardTree(parent, 10 + t, -58 - 9, 1.15 + ((i + 2) % 4) * .16, [0xbfd6ae, 0xe8f2dc][i % 2]);
  }

  /* planting beds along the internal paths, so the lawn is broken up like a real compound */
  const bedSoil = M('bedsoil', {color: 0x4a3b2c, roughness: 1});
  const bedRows = [[-2, 40, 26, 2.4], [-2, 72, 26, 2.4], [-30, 56, 2.6, 30], [56, 62, 2.6, 26], [12, 18, 30, 2.2], [-16, 84, 34, 2.2]];
  for (const [bx, bz, bw, bd] of bedRows) {
    b.flat(bw, bd, bedSoil, bx, .055, bz);
    const n = Math.max(2, Math.round((bw > bd ? bw : bd) / 4.4));
    for (let i = 0; i < n; i++) {
      const t2 = -((bw > bd ? bw : bd) / 2) + 2.2 + i * ((bw > bd ? bw : bd) - 4.4) / Math.max(1, n - 1);
      hedge(b, bw > bd ? bx + t2 : bx, bw > bd ? bz : bz + t2, bw > bd ? 2.6 : 2.0, .55, bw > bd ? 2.0 : 2.6);
    }
  }
  b.flush(parent);
  return {blocks, picks, signs, lamps};
}
