import * as THREE from 'three';
import {Batch, M, TX, mat, C, pbr, libMat, glassM, railing, car, person, tree, palm, bench, lampPost, lampGlow} from './kit.js?v=202701012115';
import {buildSite, SITE, TOWER} from './site.js?v=202701012115';
import {buildWalls, solidGrid, FLAT, ROOMS, DOORS, WINDOWS} from './flat.js?v=202701012115';
import {furnishFlat} from './furnish.js?v=202701012115';

const OX = TOWER.x0, OZ = TOWER.z0;              // flat origin in world space
const BASE = TOWER.base, ST = TOWER.storey, N = TOWER.floors;

export const ROOM_SPOT = {
  hall:    [[10.9, 9.0], [7.0, 13.6]],
  drawing: [[12.2, 9.2], [15.8, 13.6]],
  dining:  [[10.6, 5.4], [6.0, 7.6]],
  kitchen: [[9.2, 4.5], [6.4, 1.0]],
  utility: [[10.4, 1.9], [10.2, .2]],
  master:  [[4.5, 8.9], [1.3, 11.5]],
  bed2:    [[17.4, 13.6], [21.0, 9.6]],
  bed3:    [[4.8, 4.2], [1.2, .8]],
  bed4:    [[17.2, 4.2], [21.0, .8]],
  bathM:   [[1.0, 8.0], [3.0, 6.9]],
  balcony: [[6.4, 15.4], [13.0, 14.6]],
  foyer:   [[15.6, 5.4], [11.8, 8.2]],
  powder:  [[14.2, 7.0], [14.2, 8.2]],
  servant: [[12.6, 2.9], [12.6, .4]],
  slobby:  [[12.6, 4.6], [15.4, 4.6]],
  core:    [[15.2, 4.4], [15.2, .6]]
};

function signTex(text, w = 512, h = 128, bg = '#0e3234', fg = '#d9b26a') {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = `600 ${Math.round(h * .52)}px Marcellus, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h * .54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildTower(c) {
  const root = new THREE.Group();
  const w = {root, places: [], canOutside: true, lamps: true, curMode: 'out',
    orbit: {a: -.5, e: .22, d: 120, tgt: [31, 24, 35]},
    start: {x: 30, z: 72, yaw: Math.PI}};
  const site = buildSite(root);
  const b = new Batch();
  const cream = libMat('PaintedPlaster017', 11, 1.8, {color: 0xdcc19a});
  const cream2 = libMat('PaintedPlaster017', 8, 1.4, {color: 0xcfb287});
  const frame = M('tframe', {color: 0x6b5a41, roughness: .7});
  const glass = M('tglass', {color: 0x39464f, roughness: .1, metalness: .92, transparent: true, opacity: .92, envMapIntensity: 2.2});

  /* ---- tower shell ---- */
  const W = FLAT.w, D = FLAT.d;
  // ground floor: lobby (glass box)
  b.box(W + .8, .4, D + .8, cream2, OX + W / 2, .2, OZ + D / 2);
  b.box(W + .4, BASE - .6, .22, glass, OX + W / 2, (BASE) / 2, OZ + D + .1);
  b.box(.22, BASE - .6, D + .4, glass, OX - .1, (BASE) / 2, OZ + D / 2);
  b.box(.22, BASE - .6, D + .4, glass, OX + W + .1, (BASE) / 2, OZ + D / 2);
  b.box(W + .6, .5, D + .6, cream, OX + W / 2, BASE - .05, OZ + D / 2);
  // lobby interior
  b.flat(W, D, M('lobbyfloor', {map: TX.marble(8, 6), color: 0xf4f1ea, roughness: .18}), OX + W / 2, .42, OZ + D / 2);
  b.box(4.6, 1.05, 1.0, M('desk', {color: 0x8d6440}), OX + 4.6, .95, OZ + 3.2);
  b.box(5.0, .08, 1.2, M('desktop', {map: TX.marble(2, 1), roughness: .2}), OX + 4.6, 1.5, OZ + 3.2);
  b.box(2.6, .4, .9, M('lsofa', {color: 0x8d9aa1}), OX + 3.0, .62, OZ + 9.6);
  b.box(1.0, .38, 1.0, M('ltable', {color: 0x6d4b2f}), OX + 5.2, .6, OZ + 9.6);
  b.box(1.4, .9, .45, M('lplant', {color: 0xb9a68a}), OX + 10.4, .87, OZ + 9.9);
  for (const lx of [OX + 13.4, OX + 15.2]) { b.box(1.3, 2.2, .12, M('liftdoor', {color: 0xb6bcc0, metalness: .8, roughness: .25}), lx, BASE / 2, OZ + .55); }
  b.box(2.2, .35, .06, M('floorno', {color: 0x22343a}), OX + 15.4, 2.9, OZ + .62);
  // lobby ceiling
  b.flat(W, D, M('lceil', {color: 0xf3eee4}), OX + W / 2, BASE - .35, OZ + D / 2).push;
  // entrance porch columns already on the site; add doors
  b.box(3.2, 2.4, .1, glass, OX + 11, 1.6, OZ + D + .1);

  // typical floors
  const litCollect = [];
  for (let n = 2; n <= N; n++) {
    const y = BASE + (n - 1) * ST;
    b.box(W + .9, .28, D + .9, (n % 2 ? cream2 : cream), OX + W / 2, y - .14, OZ + D / 2);            // slab
    b.box(W + .3, ST - .28, .26, cream, OX + W / 2, y + (ST - .28) / 2, OZ - .1);   // back wall
    b.box(.26, ST - .28, D + .3, cream, OX - .1, y + (ST - .28) / 2, OZ + D / 2);   // left
    b.box(.26, ST - .28, D + .3, cream, OX + W + .1, y + (ST - .28) / 2, OZ + D / 2); // right
    // recessed windows on the three closed sides
    const litPanes = [];
    const win = (len, cx2, cz2, horiz, sill = .95, head = 2.45, inward = 1) => {
      const ww = 1.35, pier = 1.05, n = Math.max(1, Math.floor((len + pier) / (ww + pier)));
      const span = n * ww + (n - 1) * pier, start = -span / 2 + ww / 2;
      for (let i = 0; i < n; i++) {
        const off = start + i * (ww + pier);
        const px = horiz ? cx2 + off : cx2, pz = horiz ? cz2 : cz2 + off;
        const g = horiz ? new THREE.BoxGeometry(ww, head - sill, .04) : new THREE.BoxGeometry(.04, head - sill, ww);
        b.push(g, glass, px + (horiz ? 0 : .22 * inward), y + (sill + head) / 2, pz + (horiz ? .22 * inward : 0));
        if (Math.random() > .34) litPanes.push([px + (horiz ? 0 : .16 * inward), y + (sill + head) / 2, pz + (horiz ? .16 * inward : 0), ww, head - sill, horiz ? Math.PI : (inward > 0 ? Math.PI / 2 : -Math.PI / 2)]);
        if (horiz) {
          b.box(ww + .18, .1, .34, cream2, px, y + sill - .04, pz + (cz2 > OZ + D / 2 ? -.12 : .12));
          b.box(ww + .18, .1, .34, cream2, px, y + head + .04, pz + (cz2 > OZ + D / 2 ? -.12 : .12));
          b.box(.09, head - sill, .3, cream2, px - ww / 2 - .05, y + (sill + head) / 2, pz);
          b.box(.09, head - sill, .3, cream2, px + ww / 2 + .05, y + (sill + head) / 2, pz);
          b.box(ww + .1, .05, .1, frame, px, y + sill, pz - .06);
          b.box(.05, head - sill, .1, frame, px, y + (sill + head) / 2, pz - .06);
        } else {
          b.box(.34, .1, ww + .18, cream2, px + (cx2 < OX + W / 2 ? .12 : -.12), y + sill - .04, pz);
          b.box(.34, .1, ww + .18, cream2, px + (cx2 < OX + W / 2 ? .12 : -.12), y + head + .04, pz);
          b.box(.3, head - sill, .09, cream2, px, y + (sill + head) / 2, pz - ww / 2 - .05);
          b.box(.3, head - sill, .09, cream2, px, y + (sill + head) / 2, pz + ww / 2 + .05);
          b.box(.1, .05, ww + .1, frame, px + (cx2 < OX + W / 2 ? -.06 : .06), y + sill, pz);
        }
      }
    };
    win(D - 3.4, OX - .06, OZ + D / 2, false, .95, 2.45, 1);
    win(D - 3.4, OX + W + .06, OZ + D / 2, false, .95, 2.45, -1);
    win(W - 3.4, OX + W / 2, OZ - .06, true, .95, 2.45, 1);
    litCollect.push(...litPanes);
    // front: columns, fins and a recessed balcony
    for (const px of [OX + .35, OX + 5.6, OX + 11, OX + 16.4, OX + W - .35]) b.box(.55, ST, .6, cream2, px, y + ST / 2, OZ + D - .1);
    for (const px of [OX + 5.6, OX + 11, OX + 16.4]) b.box(.34, ST - .3, .85, M('tfin', {color: 0xd8c5a0}), px, y + ST / 2, OZ + D + .45);
    b.box(W - 1.2, .12, .5, M('treveal', {color: 0x8e7d5f}), OX + W / 2, y + .06, OZ + D + 1.32);
    b.box(.42, 2.9, 1.5, cream2, OX + 1.35, y + 1.45, OZ + D + .8);
    b.box(.42, 2.9, 1.5, cream2, OX + W - 1.35, y + 1.45, OZ + D + .8);
    if (n % 3 === 0) { b.box(1.1, .42, .42, M('tplanter', {color: 0x4f7d38}), OX + 3.2, y + .5, OZ + D + 1.05); b.box(1.1, .42, .42, M('tplanter', {color: 0x4f7d38}), OX + W - 3.2, y + .5, OZ + D + 1.05); }
    b.box(W - 1.4, .2, 1.6, cream, OX + W / 2, y + .1, OZ + D + .5);                 // balcony slab
    b.box(W - 1.4, .16, 1.62, M('slabnosing', {color: 0xe8d5b0}), OX + W / 2, y + .22, OZ + D + .5);
    b.box(W - 1.6, .06, 1.4, M('balcceil', {color: 0x9d8a6a}), OX + W / 2, y + ST - .34, OZ + D + .5);
    // the reveal: a deep shadow line under the slab, so the floor is cut into the wall
    b.box(W - 1.3, .30, .12, M('revealshadow', {color: 0x4a3f2c}), OX + W / 2, y + ST - .50, OZ + D + 1.26);
    b.box(W - 1.3, .10, .34, M('soffit', {color: 0xb9a37d}), OX + W / 2, y + ST - .30, OZ + D + 1.14);
    b.box(W - 1.4, .55, .06, M('balcshadow', {color: 0x7d6f55}), OX + W / 2, y + .45, OZ + D - .02);
    b.box(W - 1.4, .72, .2, M('parapet', {color: 0xdfcaa4, roughness: .85}), OX + W / 2, y + .46, OZ + D + 1.3);
    b.box(W - 1.4, .09, .26, M('paracap', {color: 0x123f3e, roughness: .6}), OX + W / 2, y + .86, OZ + D + 1.3);
    for (let i = 0; i < 34; i++) b.box(.035, .62, .035, M('railbar', {color: 0x2b3a3c, metalness: .7, roughness: .35}), OX + 1.0 + i * (W - 2) / 33, y + 1.05, OZ + D + 1.3);
    b.box(W - 1.4, .07, .12, frame, OX + W / 2, y + 1.38, OZ + D + 1.3);
    b.box(W - 1.6, 1.1, .12, glass, OX + W / 2, y + 1.9, OZ + D - .05);              // balcony door
    // per-floor difference, so fifteen floors are not fifteen copies
    if (n % 4 === 0) {                                                              // closed balcony
      b.box(W - 1.5, ST - .95, .1, glass, OX + W / 2, y + .95 + (ST - .95) / 2, OZ + D + 1.24);
      for (let i = 0; i < 5; i++) b.box(.1, ST - .95, .16, frame, OX + 1.6 + i * (W - 3.2) / 4, y + .95 + (ST - .95) / 2, OZ + D + 1.24);
    }
    if (n % 5 === 2) {                                                              // AC unit on the balcony
      b.box(1.1, .8, .55, M('acunit', {color: 0xd7d3c8, roughness: .7}), OX + 3.6, y + 1.0, OZ + D + 1.05);
      b.box(.9, .06, .04, M('acgrill', {color: 0x8d8a80}), OX + 3.6, y + 1.0, OZ + D + 1.34);
    }
    if (n % 7 === 3) {                                                              // drying rack
      b.box(1.6, .05, .05, M('rack', {color: 0x9aa0a2, metalness: .6, roughness: .4}), OX + 8.2, y + 2.2, OZ + D + .95);
      for (let i = 0; i < 4; i++) b.box(.05, .5, .05, M('rack2', {color: 0xc9cdcf, metalness: .4, roughness: .5}), OX + 7.5 + i * .45, y + 1.95, OZ + D + .95);
    }
    if (n % 6 === 1) {                                                              // a planter row instead of a bare parapet
      b.box(2.6, .38, .42, M('bplanter', {color: 0x4f7d38, roughness: .9}), OX + W / 2, y + 1.0, OZ + D + 1.12);
      b.box(2.4, .22, .34, M('bplant', {color: 0x3f6b2e, roughness: .95}), OX + W / 2, y + 1.22, OZ + D + 1.12);
    }
    // side ledges / AC platforms
    b.box(1.1, .12, 1.6, cream2, OX - .5, y + .5, OZ + 4.2);
    b.box(1.1, .12, 1.6, cream2, OX + W + .5, y + .5, OZ + 11.4);
  }
  // stair and lift core, a different tone, so the front is not one repeated bay
  b.box(3.0, (N - 1) * ST + .4, .34, M('coreband', {color: 0xc8a878, roughness: .9}), OX + W - 2.4, BASE + ((N - 1) * ST) / 2, OZ + D + .22);
  for (let n = 2; n <= N; n++) { const y = BASE + (n - 1) * ST; b.box(.5, .16, .2, M('corevent', {color: 0x6d6350}), OX + W - 3.4, y + 2.1, OZ + D + .3); }
  // roof
  /* ---- night: lit windows, as emissive geometry, not point lights ---- */
  const litMat = new THREE.MeshBasicMaterial({color: 0xffd49a, toneMapped: false, transparent: true, opacity: .95});
  const litGeo = new THREE.PlaneGeometry(1, 1);
  const litMesh = new THREE.InstancedMesh(litGeo, litMat, Math.max(1, litCollect.length));
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    litCollect.forEach(([x, y, z, w, h, ry], i) => {
      e.set(0, ry, 0); q.setFromEuler(e); v.set(x, y, z); sc.set(w * .92, h * .92, 1);
      m4.compose(v, q, sc); litMesh.setMatrixAt(i, m4);
    });
    litMesh.count = litCollect.length; litMesh.instanceMatrix.needsUpdate = true;
    litMesh.visible = false; root.add(litMesh); }
  // the lobby reads as a lit room at night
  const lobbyGlow = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 2.6),
    new THREE.MeshBasicMaterial({color: 0xffe2b4, toneMapped: false, transparent: true, opacity: .55}));
  lobbyGlow.position.set(OX + W / 2, 2.4, OZ + D + .06); lobbyGlow.visible = false; root.add(lobbyGlow);

  const top = BASE + (N - 1) * ST + ST;
  b.box(W + .9, .35, D + .9, cream2, OX + W / 2, top - .17, OZ + D / 2);
  for (const [px, pz, pw, pd] of [[OX + W / 2, OZ + .1, W + .6, .3], [OX + W / 2, OZ + D - .1, W + .6, .3], [OX + .1, OZ + D / 2, .3, D + .6], [OX + W - .1, OZ + D / 2, .3, D + .6]])
    b.box(pw, 1.45, pd, cream, px, top + .72, pz);
  // tank farm + stair head + lift machine room
  for (let i = 0; i < 4; i++) b.cyl(1.5, 1.5, 2.2, 14, M('tank', {color: 0xe4e7e6, metalness: .25, roughness: .5}), OX + 3.4 + i * 3.2, top + 1.5, OZ + 4.2);
  b.box(3.4, 2.6, 3.0, M('mroom', {color: 0xe6dfcf}), OX + 17.4, top + 1.3, OZ + 5.4);
  // signage
  const board = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.5, .22), M('sboard', {map: signTex(c.short || c.name), color: 0xffffff}));
  board.position.set(OX + W / 2, top + 2.4, OZ + D + .9); root.add(board);
  for (const s of [-1, 1]) b.box(.14, 2.6, .14, frame, OX + W / 2 + s * 3.4, top + 1.2, OZ + D + .9);
  b.flush(root);

  // entrance signage on the canopy fascia
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(9, 1.1, .18), M('fascia', {map: signTex(c.short || c.name), color: 0xffffff}));
  fascia.position.set(30, 4.9, 53.2); root.add(fascia);

  /* ---- the flat ---- */
  const flatG = new THREE.Group(); flatG.visible = false; root.add(flatG);
  const walls = buildWalls(flatG, DOORS, WINDOWS);
  const furn = furnishFlat(flatG, 0, c.__models || {});
  const grid = solidGrid(DOORS);

  /* ---- picking ---- */
  const hitBox = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, N * ST, D + 1.2), new THREE.MeshBasicMaterial({visible: false}));
  hitBox.position.set(OX + W / 2, BASE + N * ST / 2 - .4, OZ + D / 2);
  hitBox.userData.pick = {kind: 'floor'}; root.add(hitBox);
  const outsidePicks = [hitBox];
  const groundPicks = [];
  const gPlane = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({visible: false}));
  gPlane.rotation.x = -Math.PI / 2; gPlane.position.set(10, .08, 30); gPlane.userData.pick = {kind: 'ground'}; root.add(gPlane); groundPicks.push(gPlane);

  const icon = {gate: '▤', lobby: '▥', parking: '⛝', garden: '❀', pool: '≈', gym: '⚑', games: '◎', kids: '☺', court: '◉', terrace: '⌂'};
  const P = (id, name, note, pos, look, extra = {}) => {
    const p = Object.assign({id, name, note, kind: 'ground', icon: icon[id] || '•', pos, look}, extra);
    w.places.push(p);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 1.6, 10), new THREE.MeshBasicMaterial({visible: false}));
    m.position.set(pos[0], .9, pos[1]); m.userData.pick = {kind: 'place', id, label: name}; root.add(m); outsidePicks.push(m);
    return p;
  };
  P('gate', 'Entrance gate', 'The only way in, staffed day and night', [30, 74], [30, 58]);
  P('parking', 'Covered parking', 'Two bays for every flat', [0, 60], [0, 47]);
  P('lobby', 'Entrance lobby', 'Seating, post and two lifts', [OX + 8, OZ + 13.4], [OX + 8, OZ + 2]);
  P('garden', 'Garden and track', 'A loop, a gazebo and flower beds', [-14, 14], [-26, 6]);
  P('pool', 'Swimming pool', 'Deck, loungers and umbrellas', [47.8, 31.4], [62, 49]);
  P('gym', 'Gym', 'Machines, weights and a mirror wall', [50, 12], [56, 12]);
  P('games', 'Table tennis and games', 'Next to the gym in the clubhouse', [61, 12], [58, 16]);
  P('kids', 'Kids play area', 'Soft ground, swings and a roundabout', [-18, 31], [-20, 24]);
  P('court', 'Basketball court', 'Full court with a fence around it', [-22, 48], [-22, 60]);
  P('terrace', 'Terrace and tanks', 'Water tanks and the view over the site', [OX + 8, OZ + 6], [OX + 8, OZ + 20]);

  /* ---- collision ---- */
  const blocks = site.blocks.slice();
  const inRect = (x, z, r) => x > r[0] && z > r[1] && x < r[2] && z < r[3];
  const lobby = [OX + 1, OZ + 1, OX + W - 1, OZ + D - 1];
  w.freeGround = (x, z) => {
    if (inRect(x, z, lobby)) {
      if (inRect(x, z, [OX + 12.4, OZ + .4, OX + 17, OZ + 3.4])) return false;      // lift core
      if (inRect(x, z, [OX + 2, OZ + 2.4, OX + 7.4, OZ + 4])) return false;         // desk
      return true;
    }
    for (const r of blocks) if (inRect(x, z, r)) return false;
    return x > SITE.x0 + 1 && x < SITE.x1 - 1 && z > SITE.z0 + 1 && z < SITE.z1 - 1;
  };
  w.free = (x, z) => w.curMode === 'in' ? !grid.solid(x - OX, z - OZ) : w.freeGround(x, z);
  w.floorAt = y => Math.min(N, Math.max(1, Math.round((y - BASE) / ST) + 1));
  w.floors = Array.from({length: N}, (_, i) => i + 1);
  w.showFloor = n => {
    flatG.visible = true;
    flatG.position.set(OX, BASE + (n - 1) * ST, OZ);
    w.floor = n;
  };
  w.floorY = n => BASE + (n - 1) * ST;
  w.hasRoom = id => ROOMS.some(r => r[0] === id);
  // arrive in the hall, not the entrance lobby: a floor link is the most shared
  // link there is, so it has to open on a room, and the hall spot is a known view
  w.flatStart = {pos: [OX + ROOM_SPOT.hall[0][0], OZ + ROOM_SPOT.hall[0][1]], look: [OX + ROOM_SPOT.hall[1][0], OZ + ROOM_SPOT.hall[1][1]]};
  w.roomSpot = id => {
    const s = ROOM_SPOT[id] || ROOM_SPOT.hall;
    return {pos: [s[0][0] + OX, s[0][1] + OZ], look: [s[1][0] + OX, s[1][1] + OZ]};
  };
  w.here = app => {
    if (app.mode === 'in') {
      const rx = app.fp.x - OX, rz = app.fp.z - OZ;
      const room = ROOMS.find(r => rx >= r[2] && rx <= r[4] && rz >= r[3] && rz <= r[5]);
      return {a: (app.floor || 9) + (app.floor === 1 ? 'st' : app.floor === 2 ? 'nd' : app.floor === 3 ? 'rd' : 'th') + ' floor', b: room ? room[1] : ''};
    }
    if (app.mode === 'ground') {
      let best = null, bd = 1e9;
      for (const p of w.places) { if (p.floor) continue; const d = Math.hypot(p.pos[0] - app.fp.x, p.pos[1] - app.fp.z); if (d < bd) { bd = d; best = p; } }
      return bd < 16 ? {a: 'Grounds', b: best.name} : {a: 'Grounds', b: ''};
    }
    return null;
  };
  w.act = (u, app) => {
    if (u.kind === 'act' && u.act === 'tv') app.say(u.on ? 'TV on' : 'TV off');
  };

  /* ---- path finding on the ground ---- */
  const G = .6, nx = Math.ceil((SITE.x1 - SITE.x0) / G), nz = Math.ceil((SITE.z1 - SITE.z0) / G);
  const key = (i, j) => j * nx + i;
  const cell = (x, z) => [Math.floor((x - SITE.x0) / G), Math.floor((z - SITE.z0) / G)];
  w.pathTo = (x0, z0, x1, z1) => {
    if (w.curMode === 'in') return null;
    const [si, sj] = cell(x0, z0), [ti, tj] = cell(x1, z1);
    if (ti < 0 || tj < 0 || ti >= nx || tj >= nz) return null;
    const open = [key(si, sj)], came = new Map(), cost = new Map([[key(si, sj), 0]]);
    const h = (i, j) => Math.abs(i - ti) + Math.abs(j - tj);
    const heap = [[h(si, sj), si, sj]];
    let guard = 0;
    while (heap.length && guard++ < 9000) {
      heap.sort((a, b) => a[0] - b[0]);
      const [, i, j] = heap.shift();
      if (i === ti && j === tj) {
        const out = []; let k = key(i, j), cx2 = i, cz2 = j;
        while (k !== undefined) { out.push([SITE.x0 + (cx2 + .5) * G, SITE.z0 + (cz2 + .5) * G]); k = came.get(k); if (k === undefined) break; cx2 = k % nx; cz2 = Math.floor(k / nx); }
        return out.reverse();
      }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        const wx = SITE.x0 + (ni + .5) * G, wz = SITE.z0 + (nj + .5) * G;
        if (!w.freeGround(wx, wz)) continue;
        const c = (cost.get(key(i, j)) || 0) + 1;
        if (cost.has(key(ni, nj)) && cost.get(key(ni, nj)) <= c) continue;
        cost.set(key(ni, nj), c); came.set(key(ni, nj), key(i, j));
        heap.push([c + h(ni, nj), ni, nj]);
      }
    }
    return null;
  };

  /* ---- plan ---- */
  w.planFor = app => {
    if (app.mode === 'in') {
      return {bounds: {x0: 0, z0: 0, x1: FLAT.w, z1: FLAT.d}, rooms: ROOMS.map(r => [r[2], r[3], r[4], r[5]]),
        dots: w.places.filter(p => p.room).map(p => [p.room[0], p.room[1]])};
    }
    return {bounds: {x0: SITE.x0, z0: SITE.z0, x1: SITE.x1, z1: SITE.z1},
      rooms: [[OX, OZ, OX + W, OZ + D], [46, 8, 66, 26], [49.5, 35.5, 64.5, 50.5], [-33, 50, -11, 64], [-27, 22, -13, 34]],
      dots: w.places.filter(p => !p.floor).map(p => [p.pos[0], p.pos[1], '#d9b26a'])};
  };

  /* ---- tour ---- */
  w.tour = [
    {place: 'gate', cap: 'The gate on the main road: the only way in, staffed day and night.', dur: 5},
    {place: 'parking', cap: 'Covered parking under the podium, two bays for every flat.', dur: 5},
    {place: 'lobby', cap: 'The lobby: seating, post and two lifts.', dur: 5},
    {floor: 9, room: 'foyer', cap: 'The ninth floor landing is yours alone: one flat on every floor.', dur: 5},
    {floor: 9, room: 'hall', cap: 'The hall: sofa group, TV wall, and the balcony beyond.', dur: 6},
    {floor: 9, room: 'balcony', cap: 'The balcony, nine floors above the garden.', dur: 5},
    {floor: 9, room: 'dining', cap: 'Dining, open to the hall and to the kitchen.', dur: 5},
    {floor: 9, room: 'kitchen', cap: 'The kitchen, with an island and a utility behind it.', dur: 5},
    {floor: 9, room: 'master', cap: 'Master bedroom, with its own bathroom and wardrobe wall.', dur: 5},
    {floor: 9, room: 'bed2', cap: 'Bedroom 2, wide windows at the front.', dur: 4},
    {floor: 9, room: 'bed4', cap: 'Bedroom 4, a quiet corner at the back.', dur: 4},
    {place: 'pool', cap: 'The pool deck, with loungers and umbrellas along the side.', dur: 5},
    {place: 'gym', cap: 'The gym in the clubhouse.', dur: 4},
    {place: 'kids', cap: 'The children\u2019s play area.', dur: 4},
    {place: 'court', cap: 'The basketball court.', dur: 4},
    {place: 'out', cap: 'The tower from outside: fifteen floors, one flat on each.', dur: 6}
  ];

  /* ---- night lamps ---- */
  const lampMeshes = [];
  for (const p of w.places) {
    if (p.floor) continue;
    const m = new THREE.PointLight(0xffdfae, 0, 22, 2);
    m.position.set(p.pos[0], 3.4, p.pos[1]); root.add(m); lampMeshes.push(m);
  }
  w.setNight = on => { litMesh.visible = !!on; lobbyGlow.visible = !!on; };
  w.setLamps = on => {
    const lit = on;
    for (const l of lampMeshes) l.intensity = lit ? .5 : 0;
    lampGlow.bulb.opacity = lit ? .95 : 0;
    lampGlow.beam.opacity = lit ? .18 : 0;
    // keep each fitting's own output: these were built at 14-26 candela, and
    // forcing them to 1 was why a furnished flat read as an empty grey box
    furn.lights.forEach((l, i) => { l.intensity = lit ? furn.base[i] : 0; });
  };
  w.flatG = flatG; w.flatLights = furn.lights;
  w.insidePicks = furn.picks;
  w.outsidePicks = outsidePicks;
  w.groundPicks = groundPicks;
  w.canOutside = true;
  w.setPlaceState = id => { /* keeps the current place when a shot is taken */ };
  w.tick = (dt, app) => {
    const inside = app.mode === 'in' || (app.mode === 'free' && !!app.photo);
    if (inside && !flatG.visible) flatG.visible = true;
    if (!inside && flatG.visible) flatG.visible = false;
  };
  w.outSide = (app, first) => {
    app.orbit.tgt.set(OX + W / 2, 22, OZ + D / 2);
    app.orbit.a = first ? -.5 : -.5; app.orbit.e = .2; app.orbit.d = 118;
    app.orbit.ta = app.orbit.a; app.orbit.te = app.orbit.e; app.orbit.td = app.orbit.d;
    app.cam.fov = innerWidth < innerHeight ? 62 : 46; app.cam.updateProjectionMatrix();
  };
  return w;
}
