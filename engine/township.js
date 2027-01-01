import * as THREE from 'three';
import {Batch, M, TX, mat, C, tree, palm, bench, lampPost, car, person, railing} from './kit.js?v=202701012115';

const ORD = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

export function buildTownship(c) {
  const L = c.layout, W = L.size[0], D = L.size[1];
  const root = new THREE.Group();
  const w = {root, places: [], canOutside: true, lamps: true, curMode: 'out',
    orbit: {a: -.4, e: .62, d: 260, tgt: [0, 0, 0]}, start: {x: 0, z: D / 2 - 14, yaw: Math.PI}};
  const b = new Batch();
  const blocks = [];   // blocked rects for walking
  const outsidePicks = [], groundPicks = [], plotMeshes = [];
  const S = 1;         // metres

  /* ground */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), M('tgrass', {map: TX.grass(160, 160), color: 0x86b25f, roughness: 1}));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 0); ground.receiveShadow = true; root.add(ground);

  /* roads */
  const roadM = M('troad', {map: TX.road(24, 3), color: 0x6c6f74, roughness: .95});
  const roadRects = [];
  for (const [x1, z1, x2, z2, wd] of L.roads) {
    const len = Math.hypot(x2 - x1, z2 - z1) + wd, a = Math.atan2(x2 - x1, z2 - z1);
    const g = new THREE.PlaneGeometry(wd, len); g.rotateX(-Math.PI / 2);
    b.push(g, roadM, (x1 + x2) / 2, .05, (z1 + z2) / 2, 0, a, 0);
    roadRects.push([Math.min(x1, x2) - (a ? 0 : wd / 2), Math.min(z1, z2) - (a ? wd / 2 : 0), Math.max(x1, x2) + (a ? 0 : wd / 2), Math.max(z1, z2) + (a ? wd / 2 : 0)]);
    // kerbs + centre line
    const perp = a + Math.PI / 2;
    for (const s of [-1, 1]) {
      const cx = (x1 + x2) / 2 + Math.cos(perp) * s * wd / 2, cz = (z1 + z2) / 2 - Math.sin(perp) * s * wd / 2;
      const kg = new THREE.BoxGeometry(.28, .16, len); b.push(kg, M('kerb', {color: 0xdad3c2}), cx, .08, cz, 0, a, 0);
    }
    for (let i = 0; i < Math.floor(len / 9); i++) {
      const t = (i * 9 - len / 2 + 4.5) / len;
      const lx = (x1 + x2) / 2 + (x2 - x1) * t, lz = (z1 + z2) / 2 + (z2 - z1) * t;
      b.box(.18, .02, 3.4, M('tline', {color: 0xf0ead8}), lx, .07, lz, a);
    }
  }

  /* boundary wall + gate */
  const wallM = M('twall', {color: 0xe6dfcf, roughness: .9});
  const seg = (x0, z0, x1, z1) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    b.box(.4, 2.0, len, wallM, (x0 + x1) / 2, 1, (z0 + z1) / 2, a);
    blocks.push([Math.min(x0, x1) - .3, Math.min(z0, z1) - .3, Math.max(x0, x1) + .3, Math.max(z0, z1) + .3]);
  };
  const hx = W / 2, hz = D / 2;
  seg(-hx, -hz, -hx, hz); seg(hx, -hz, hx, hz); seg(-hx, -hz, hx, -hz);
  seg(-hx, hz, -7, hz); seg(7, hz, hx, hz);
  for (const gx of [-8, 8]) { b.box(1.4, 3.0, 1.4, M('gatepillar', {color: 0xe8e0cf}), gx, 1.5, hz); blocks.push([gx - .9, hz - .9, gx + .9, hz + .9]); }
  const board = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, .2), M('tboard', {map: signTex(c.short || c.name), color: 0xffffff}));
  board.position.set(0, 4.2, hz + .2); root.add(board);
  b.box(2.6, 2.6, 2.2, M('cabin', {color: 0xe9e2d2}), 12, 1.3, hz - 2.4);

  /* plots */
  const plotFill = M('plotfill', {color: 0xd8d3b6, roughness: 1});
  const plotFillSold = M('plotfill2', {color: 0xc9c2a4, roughness: 1});
  const kerbM = M('plotkerb', {color: 0xf0ead9});
  for (const p of c.plots) {
    const [x0, z0, x1, z1] = p.r;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, p.st === 'sold' ? plotFillSold : plotFill);
    m.position.set((x0 + x1) / 2, .09, (z0 + z1) / 2); m.receiveShadow = true;
    m.userData.pick = {kind: 'plot', id: p.n, label: 'Plot ' + p.n + ' · ' + p.a.toFixed(0) + ' sq yd'};
    root.add(m); plotMeshes.push(m); outsidePicks.push(m);
    for (const [px, pz, pw, pd] of [[(x0 + x1) / 2, z0, x1 - x0, .22], [(x0 + x1) / 2, z1, x1 - x0, .22], [x0, (z0 + z1) / 2, .22, z1 - z0], [x1, (z0 + z1) / 2, .22, z1 - z0]])
      b.box(pw, .1, pd, kerbM, px, .1, pz);
  }

  /* park */
  const pk = L.park;
  if (pk) {
    b.flat(pk[2] - pk[0], pk[3] - pk[1], M('parklawn', {map: TX.lawn(8, 8), color: 0x8fbe66}), (pk[0] + pk[2]) / 2, .08, (pk[1] + pk[3]) / 2);
    const cx = (pk[0] + pk[2]) / 2, cz = (pk[1] + pk[3]) / 2;
    b.cyl(3.2, 3.2, .5, 16, M('pond', {color: 0x6fb9cf, roughness: .2, metalness: .2}), cx - 4, .3, cz);
    b.box(2.4, 2.8, 2.4, M('temple', {color: 0xe8dcc2}), cx + 6, 1.4, cz + 3);
    b.push(new THREE.ConeGeometry(2.2, 1.8, 4), M('temple2', {color: 0xb4744f}), cx + 6, 3.7, cz + 3);
    for (const s of [-1, 1]) { b.box(.1, 2.2, .1, M('swingframe', {color: 0x8d9a4a}), cx + s * 2, 1.1, cz + 7); }
    b.box(4.4, .1, .5, M('swing', {color: 0x4a6d8c}), cx, 2.2, cz + 7);
    for (let i = 0; i < 4; i++) bench(b, cx - 6 + i * 4, cz - 5);
    for (let i = 0; i < 6; i++) tree(b, pk[0] + 3 + i * 3.4, pk[1] + 2.6, 1.2, i);
  }

  /* shops */
  for (const s of (L.shops || [])) {
    const [x0, z0, x1, z1] = s.r;
    b.box(x1 - x0, 4.4, z1 - z0, M('shop', {color: 0xe9dfcb}), (x0 + x1) / 2, 2.2, (z0 + z1) / 2);
    b.box(x1 - x0 + .5, .3, z1 - z0 + .5, M('shoproof', {color: 0x9a8563}), (x0 + x1) / 2, 4.55, (z0 + z1) / 2);
    b.box(x1 - x0 - .8, 1.9, .12, M('shopglass', {color: 0xa8c9d6, roughness: .1, transparent: true, opacity: .6}), (x0 + x1) / 2, 1.4, z0 - .01);
    blocks.push([x0, z0, x1, z1]);
  }

  /* sample homes on a few plots */
  const homes = (c.homes || []);
  for (const h of homes) {
    const [x0, z0, x1, z1] = h.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const wd = Math.min(x1 - x0 - 3, 12), dp = Math.min(z1 - z0 - 4, 9);
    b.box(wd, 3.1, dp, M('home', {color: 0xf0e9d9}), cx, 1.55, cz);
    b.box(wd + .8, .3, dp + .8, M('homeroof', {color: 0xc9bda6}), cx, 3.25, cz);
    b.box(wd * .5, 1.2, .1, M('homeglass', {color: 0x9fc4d4, roughness: .1, transparent: true, opacity: .55}), cx, 1.9, cz - dp / 2 - .06);
    b.box(1.1, 2.1, .12, M('homedoor', {color: 0x7a5232}), cx, 1.05, cz + dp / 2 + .02);
    blocks.push([x0 + 1, z0 + 1, x1 - 1, z1 - 1]);
  }

  /* street furniture */
  for (let i = 0; i < 26; i++) { const x = -hx + 8 + (i * 29) % (W - 16); tree(b, x, -hz + 5, 1.1, i); tree(b, x, hz - 6, 1.05, i + 3); }
  for (let i = 0; i < 14; i++) { lampPost(b, -hx + 12 + i * (W - 24) / 13, 6, 4.2); }
  for (let i = 0; i < 5; i++) car(b, -2 + i * 3.4, hz - 12, Math.PI, [0x2f3b45, 0x8b2f2c, 0xd8d3c6, 0x2c4a6b, 0x3a3f42][i]);
  b.flush(root);

  /* picking */
  const gPlane = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({visible: false}));
  gPlane.rotation.x = -Math.PI / 2; gPlane.position.set(0, .12, 0); root.add(gPlane); groundPicks.push(gPlane);

  /* places */
  const P = (id, name, note, pos, look, icon) => {
    const p = {id, name, note, icon: icon || '•', kind: 'ground', pos, look};
    w.places.push(p);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4, 8), new THREE.MeshBasicMaterial({visible: false}));
    m.position.set(pos[0], 2, pos[1]); m.userData.pick = {kind: 'place', id, label: name}; root.add(m); outsidePicks.push(m);
  };
  P('gate', 'Entrance gate', 'The only way in, off the main road', [0, hz - 6], [0, hz - 40], '▤');
  P('park', 'The park', 'Lawn, pond, swings and a temple', pk ? [(pk[0] + pk[2]) / 2, (pk[1] + pk[3]) / 2 + 6] : [0, 0], pk ? [(pk[0] + pk[2]) / 2, (pk[1] + pk[3]) / 2] : [0, 0], '❀');
  for (const bl of (L.blockInfo || [])) P(bl.id, 'Block ' + bl.id, bl.note || '', bl.at, [bl.at[0], bl.at[1] - 20], '▦');
  P('shops', 'The shops', 'Facing the front road', [0, hz - 22], [0, hz - 34], '▥');

  /* collision */
  const inRect = (x, z, r) => x > r[0] && z > r[1] && x < r[2] && z < r[3];
  w.freeGround = (x, z) => {
    if (Math.abs(x) > hx - 1 || Math.abs(z) > hz - 1) return false;
    for (const r of blocks) if (inRect(x, z, r)) return false;
    return true;
  };
  w.free = (x, z) => w.freeGround(x, z);
  w.pathTo = null;
  w.floors = null;

  /* plan */
  w.planFor = app => ({bounds: {x0: -hx, z0: -hz, x1: hx, z1: hz},
    rooms: roadRects.map(r => [r[0], r[1], r[2], r[3]]).concat(pk ? [[pk[0], pk[1], pk[2], pk[3]]] : []),
    dots: w.places.map(p => [p.pos[0], p.pos[1], '#d9b26a'])});

  w.here = app => {
    const p = c.plots.find(q => app.fp.x > q.r[0] && app.fp.x < q.r[2] && app.fp.z > q.r[1] && app.fp.z < q.r[3]);
    return p ? {a: 'Plot ' + p.n, b: p.a.toFixed(0) + ' sq yd'} : {a: 'Grounds', b: ''};
  };

  /* tour */
  w.tour = [
    {place: 'gate', cap: 'The gate on the main road, with a cabin for the guard.', dur: 5},
    {place: 'shops', cap: 'The shops face the front road, so the walk in has life on it.', dur: 4},
    ...(L.blockInfo || []).map(bl => ({place: bl.id, cap: 'Block ' + bl.id + (bl.note ? ': ' + bl.note : '.'), dur: 5})),
    {place: 'park', cap: 'The park: lawn, pond, swings and a small temple.', dur: 5},
    {place: 'out', cap: 'The whole layout from above.', dur: 6}
  ];
  w.outSide = (app, first) => {
    app.orbit.tgt.set(0, 0, 0); app.orbit.a = -.4; app.orbit.e = .62; app.orbit.d = 270;
    app.orbit.ta = app.orbit.a; app.orbit.te = app.orbit.e; app.orbit.td = app.orbit.d;
    app.cam.fov = 50; app.cam.updateProjectionMatrix();
  };
  const lampLights = [];
  for (const p of w.places) { const l = new THREE.PointLight(0xffdfae, 0, 40, 2); l.position.set(p.pos[0], 5, p.pos[1]); root.add(l); lampLights.push(l); }
  w.setLamps = on => { for (const l of lampLights) l.intensity = on ? 1.2 : 0; };
  w.insidePicks = []; w.outsidePicks = outsidePicks; w.groundPicks = groundPicks;
  w.tick = () => {};
  w.plotTap = (id, app) => {
    const p = c.plots.find(q => q.n === id); if (!p) return;
    app.say('Plot ' + p.n + ' · ' + p.a.toFixed(0) + ' sq yd · ' + p.face + ' facing, on the ' + p.rd + ' ft road');
  };
  w.canOutside = true;
  return w;
}

function signTex(text, w = 512, h = 96) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = '#0e3234'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d9b26a'; g.font = `600 ${Math.round(h * .5)}px Marcellus, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h * .54);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
