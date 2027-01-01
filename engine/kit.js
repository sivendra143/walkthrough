import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- palette ---------- */
export const C = {
  ink: 0x0e3234, deep: 0x0a2526, ivory: 0xf6f1e7, brass: 0xd9b26a,
  cream: 0xe6dcc8, cream2: 0xd8cbb2, wall: 0xf1ece1, wall2: 0xe4ddd0,
  glass: 0x9fc4d4, glassDark: 0x4d7486, frame: 0x6b5a44, wood: 0x9a6b43,
  wood2: 0x7a5232, stone: 0xcfc6b6, dark: 0x2b2b2b, white: 0xf7f5f0,
  green: 0x6fa04b, green2: 0x4f7d38, grass: 0x77a24f, road: 0x5d6066,
  water: 0x63b7cf, sand: 0xd9c9a3, red: 0xb4463c, blue: 0x3f6f92
};

/* ---------- canvas textures ---------- */
const cache = new Map();
function cv(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size); return c;
}
export function tex(name, size = 256, draw, rx = 1, ry = 1) {
  const k = name + rx + 'x' + ry;
  if (cache.has(k)) return cache.get(k);
  const t = new THREE.CanvasTexture(cv(size, draw));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, t); return t;
}
const speck = (g, s, n, cols, r0 = .6, r1 = 1.6) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[(Math.random() * cols.length) | 0];
    const r = r0 + Math.random() * (r1 - r0);
    g.beginPath(); g.arc(Math.random() * s, Math.random() * s, r, 0, 6.3); g.fill();
  }
};
export const TX = {
  grass: (rx = 1, ry = 1) => tex('grass', 256, (g, s) => {
    g.fillStyle = '#79a851'; g.fillRect(0, 0, s, s);
    speck(g, s, 1400, ['#6d9a47', '#84b45b', '#5f8b3c', '#8cbb63'], .5, 1.4);
  }, rx, ry),
  lawn: (rx = 1, ry = 1) => tex('lawn', 256, (g, s) => {
    g.fillStyle = '#8ab95f'; g.fillRect(0, 0, s, s);
    g.globalAlpha = .5; for (let i = 0; i < 40; i++) { g.strokeStyle = '#96c46b'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, i * 7); g.lineTo(s, i * 7 + 12); g.stroke(); }
    g.globalAlpha = 1; speck(g, s, 600, ['#7fb055', '#93c168'], .4, 1.1);
  }, rx, ry),
  paver: (rx = 1, ry = 1) => tex('paver', 256, (g, s) => {
    g.fillStyle = '#ded7c9'; g.fillRect(0, 0, s, s);
    const n = 4, w = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = ['#e3dccd', '#dad3c4', '#e7e0d2', '#d6cfc0'][(i * 3 + j * 7) % 4];
      g.fillRect(i * w + 1.2, j * w + 1.2, w - 2.4, w - 2.4);
    }
    g.globalAlpha = .12; speck(g, s, 500, ['#a99e8c'], .5, 1.2); g.globalAlpha = 1;
  }, rx, ry),
  road: (rx = 1, ry = 1) => tex('road', 256, (g, s) => {
    g.fillStyle = '#63666b'; g.fillRect(0, 0, s, s);
    g.globalAlpha = .35; speck(g, s, 2200, ['#585b60', '#6d7075', '#4f5257'], .4, 1.2); g.globalAlpha = 1;
  }, rx, ry),
  marble: (rx = 1, ry = 1) => tex('marble', 512, (g, s) => {
    g.fillStyle = '#f2efe9'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(${180 + Math.random() * 40},${175 + Math.random() * 40},${170 + Math.random() * 40},.5)`;
      g.lineWidth = .5 + Math.random() * 1.6; g.beginPath();
      let x = Math.random() * s, y = 0; g.moveTo(x, y);
      while (y < s) { y += 14; x += (Math.random() - .5) * 34; g.lineTo(x, y); } g.stroke();
    }
  }, rx, ry),
  wood: (rx = 1, ry = 1) => tex('wood', 256, (g, s) => {
    const n = 6, h = s / n;
    for (let i = 0; i < n; i++) {
      const v = 150 + ((i * 37) % 40);
      g.fillStyle = `rgb(${v},${v - 42},${v - 82})`; g.fillRect(0, i * h, s, h - 1);
      g.globalAlpha = .18; for (let j = 0; j < 8; j++) { g.strokeStyle = '#000'; g.beginPath(); g.moveTo(0, i * h + j * h / 8); g.lineTo(s, i * h + j * h / 8 + 1); g.stroke(); }
      g.globalAlpha = 1;
    }
  }, rx, ry),
  tile: (rx = 1, ry = 1) => tex('tile', 256, (g, s) => {
    g.fillStyle = '#eae7e0'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#d3cec4'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * s / 2, 0); g.lineTo(i * s / 2, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 2); g.lineTo(s, i * s / 2); g.stroke(); }
  }, rx, ry),
  facade: (rx = 1, ry = 1) => tex('facade', 256, (g, s) => {
    g.fillStyle = '#e8ddc7'; g.fillRect(0, 0, s, s);
    g.globalAlpha = .25; for (let i = 0; i < 60; i++) { g.strokeStyle = i % 2 ? '#f3ead7' : '#dbcfb6'; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); g.moveTo(0, i * 5); g.lineTo(s, i * 5 + (Math.random() - .5) * 6); g.stroke(); }
    g.globalAlpha = 1;
  }, rx, ry),
  water: (rx = 1, ry = 1) => tex('water', 256, (g, s) => {
    g.fillStyle = '#5cb4d0'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(255,255,255,${.05 + Math.random() * .12})`; g.lineWidth = 1 + Math.random() * 2;
      g.beginPath(); const y = Math.random() * s; g.moveTo(0, y);
      for (let x = 0; x < s; x += 16) g.lineTo(x, y + Math.sin(x / 26 + i) * 3); g.stroke();
    }
  }, rx, ry),
  winGrid: (rx = 1, ry = 1, tone = 0) => tex('win' + tone, 128, (g, s) => {
    const wall = ['#c6ac86', '#b99e78', '#d0b993', '#ac9270', '#cdbfa4', '#b4a086'][tone % 6];
    g.fillStyle = wall; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, s - 13, s, 3);
    g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, s - 10, s, 10);
    const wx = s * .22, wy = s * .16, ww = s * .56, wh = s * .54;
    g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(wx - 4, wy - 4, ww + 9, wh + 10);
    g.fillStyle = '#f0eade'; g.fillRect(wx - 2, wy - 2, ww + 5, wh + 6);
    const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
    gr.addColorStop(0, 'rgba(158,196,219,.98)'); gr.addColorStop(.45, 'rgba(56,82,100,.98)'); gr.addColorStop(1, 'rgba(34,54,68,1)');
    g.fillStyle = gr; g.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
    g.fillStyle = 'rgba(238,234,226,.92)'; g.fillRect(wx + ww / 2 - 1, wy + 1, 2, wh - 2);
    g.fillStyle = '#f4eee2'; g.fillRect(wx - 5, wy + wh + 3, ww + 10, 5);
  }, rx, ry),
  gravel: (rx = 1, ry = 1) => tex('gravel', 128, (g, s) => {
    g.fillStyle = '#cfc7b6'; g.fillRect(0, 0, s, s); speck(g, s, 900, ['#bdb4a2', '#ded6c6', '#a89f8d'], .6, 1.6);
  }, rx, ry)
};

/* ---------- real models (CC0, Poly Haven) ---------- */
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const MODELS = {};
export async function loadModels(base = '../assets/models/') {
  const man = await (await fetch(base + 'manifest.json')).json();
  const gl = new GLTFLoader();
  await Promise.all(Object.entries(man).map(([id, m]) => new Promise(ok => gl.load(base + m.file, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.material.envMapIntensity = 1; } });
    MODELS[id] = g.scene; ok();
  }, undefined, () => ok()))));
  return MODELS;
}
export function put(parent, id, x, y, z, ry = 0, scale = 1) {
  const src = MODELS[id]; if (!src) return null;
  const o = src.clone(true);
  o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(scale);
  parent.add(o); return o;
}

/* ---------- PBR texture sets (CC0, Poly Haven) ---------- */
const SETS = ['painted_plaster_wall', 'asphalt_02', 'aerial_grass_rock', 'marble_01', 'wood_floor_deck'];
const P = {};
export async function loadPBR(base = '../assets/tex/') {
  const tl = new THREE.TextureLoader();
  const one = u => new Promise((ok, no) => tl.load(u, ok, undefined, no));
  await Promise.all(SETS.map(async id => {
    const [d, n, r] = await Promise.all([one(base + id + '_diff_1k.webp'), one(base + id + '_nor_gl_1k.webp'), one(base + id + '_rough_1k.webp')]);
    for (const t of [d, n, r]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    d.colorSpace = THREE.SRGBColorSpace;
    P[id] = {map: d, normalMap: n, roughnessMap: r};
  }));
  return P;
}
export function pbr(id, rx = 1, ry = 1, o = {}) {
  const set = P[id]; if (!set) return M(0xcccccc);
  const key = 'pbr' + id + rx + ry + JSON.stringify(o);
  if (mats.has(key)) return mats.get(key);
  const clone = t => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); return c; };
  const m = new THREE.MeshStandardMaterial(Object.assign({
    map: clone(set.map), normalMap: clone(set.normalMap), roughnessMap: clone(set.roughMap !== undefined ? set.roughMap : set.roughnessMap),
    normalScale: new THREE.Vector2(.6, .6), roughness: 1, metalness: 0
  }, o));
  mats.set(key, m); return m;
}


/* ---------- photo textures (CC0: ambientCG / Poly Haven) ---------- */
const photoCache = new Map();
export function photoTex(file, rx = 1, ry = 1, srgb = true) {
  const key = file + rx + 'x' + ry + (srgb ? 's' : 'l');
  if (photoCache.has(key)) return photoCache.get(key);
  const t = new THREE.TextureLoader().load(new URL('../assets/tex/' + file, import.meta.url).href);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  photoCache.set(key, t); return t;
}
export function groundMat(rx = 1, ry = 1) {
  const key = 'groundMat' + rx + 'x' + ry;
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    map: photoTex('grass.jpg', rx, ry), normalMap: photoTex('grass_n.jpg', rx, ry, false),
    normalScale: new THREE.Vector2(.5, .5), color: 0x9ecb6e, roughness: 1, metalness: 0, envMapIntensity: .3
  });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    vec3 far_ = texture2D( map, vMapUv * .113 ).rgb;
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * ( .45 + far_ * 3.2 ), .7 );`); };
  mats.set(key, m); return m;
}
export function roadMat(rx = 1, ry = 1) {
  const key = 'roadMat' + rx + 'x' + ry;
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    map: photoTex('asphalt.jpg', rx, ry), normalMap: photoTex('asphalt_n.jpg', rx, ry, false),
    normalScale: new THREE.Vector2(.7, .7), color: 0x8996a8, roughness: .95, metalness: 0, envMapIntensity: .5
  });
  mats.set(key, m); return m;
}
export function paverMat(rx = 1, ry = 1) {
  const key = 'paverMat' + rx + 'x' + ry;
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    map: photoTex('paver.jpg', rx, ry), normalMap: photoTex('paver_n.jpg', rx, ry, false),
    normalScale: new THREE.Vector2(.6, .6), color: 0xd8cfc0, roughness: .85, metalness: 0, envMapIntensity: .55
  });
  mats.set(key, m); return m;
}

/* ---------- library materials (ambientCG sets in assets/library/materials) ---------- */
const libMats = new Map();
export function libMat(name, rx = 1, ry = 1, o = {}) {
  const key = name + rx + ry + JSON.stringify(o);
  if (libMats.has(key)) return libMats.get(key);
  const base = new URL('../assets/library/materials/' + name + '/1k/', import.meta.url).href;
  const L = f => { const t = new THREE.TextureLoader().load(base + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  const c = L('color.jpg'); c.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial(Object.assign({
    map: c, normalMap: L('normalgl.jpg'), roughnessMap: L('roughness.jpg'),
    normalScale: new THREE.Vector2(.9, .9), roughness: 1, metalness: 0
  }, o));
  libMats.set(key, m); return m;
}


/* ---------- glass: a basic material with a Fresnel term reflecting the sky panorama ----------
   Their glass is not a physical transmissive material; it is a cheap basic shader that mixes a
   sky reflection in at grazing angles. That is what makes a window read as glass rather than a hole. */
export function glassSky(skyTex, opts = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      tSky: {value: skyTex}, uTint: {value: new THREE.Color(opts.tint ?? 0xdfe9ee)},
      uBase: {value: opts.base ?? .16}, uGain: {value: opts.gain ?? 1.0}
    },
    vertexShader: `varying vec3 vW; varying vec3 vN;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `uniform sampler2D tSky; uniform vec3 uTint; uniform float uBase, uGain;
      varying vec3 vW; varying vec3 vN;
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(vN);
        float f = pow(1.0 - abs(dot(N, V)), 4.0);
        vec3 R = reflect(-V, N);
        vec2 uv = vec2(atan(R.z, R.x) * 0.15915494 + 0.5, asin(clamp(R.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        vec3 sky = texture2D(tSky, uv).rgb * uGain;
        vec3 c = mix(uTint * 0.35, sky, clamp(f * 1.6, 0.0, 1.0));
        gl_FragColor = vec4(c, clamp(uBase + f * 0.95, 0.0, 1.0));
      }`
  });
  m.toneMapped = false;
  return m;
}

/* ---------- materials ---------- */
export const mats = new Map();
export function M(key, o = {}) {
  const k = key + JSON.stringify(o);
  if (mats.has(k)) return mats.get(k);
  const p = {roughness: .82, metalness: 0};
  if (typeof key === 'number') p.color = key;
  else if (o.map) p.map = o.map;
  const m = new THREE.MeshStandardMaterial(Object.assign(p, o));
  mats.set(k, m); return m;
}
export const mat = (color, o = {}) => M(color, o);
/* outdoors: diffuse only, as the reference bundle does (k-light.js outdoor()) */
export const outdoor = (o = {}) => {
  const {roughness, metalness, envMapIntensity, normalMap, roughnessMap, metalnessMap, ...rest} = o;
  return new THREE.MeshLambertMaterial(rest);
};
// Clear glass, not smoked: a window has to show the sky behind it or it reads
// as a black hole in the wall. Nearly transparent, a faint Fresnel sheen, and
// no depth write so the view through it is never clipped.
export const glassM = () => M('glass', {color: 0xdbe8ee, roughness: .05, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide});
export const waterM = () => M('water', {map: TX.water(6, 6), color: 0xbfe8f2, roughness: .18, metalness: .25, transparent: true, opacity: .9});

/* ---------- batching ---------- */
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(), v3 = new THREE.Vector3();
export class Batch {
  constructor() { this.map = new Map(); }
  push(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const k = material.uuid; let a = this.map.get(k);
    if (!a) { a = {material, geos: []}; this.map.set(k, a); }
    eul.set(rx, ry, rz); q.setFromEuler(eul); v3.set(sx, sy, sz);
    const g = geo.clone(); g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q, v3));
    if (g.attributes.uv && !g.attributes.uv1) g.setAttribute('uv1', g.attributes.uv);
    a.geos.push(g); return this;
  }
  box(w, h, d, material, x, y, z, ry = 0, rx = 0, rz = 0) {
    return this.push(new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
  }
  cyl(rt, rb, h, seg, material, x, y, z, ry = 0) {
    return this.push(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z, 0, ry, 0);
  }
  flat(w, d, material, x, y, z, ry = 0) {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
    return this.push(g, material, x, y, z, 0, ry, 0);
  }
  flush(parent, shadows = true) {
    const out = [];
    for (const {material, geos} of this.map.values()) {
      if (!geos.length) continue;
      const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!g) { geos.forEach(x => { const m = new THREE.Mesh(x, material); m.castShadow = m.receiveShadow = shadows; parent.add(m); }); continue; }
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = shadows; parent.add(mesh); out.push(mesh);
    }
    this.map.clear(); return out;
  }
}

/* ---------- alpha-card trees ---------- */
let leafTex = null;
export function leafTexture() {
  if (!leafTex) { leafTex = new THREE.TextureLoader().load(new URL('../assets/tex/leaf_cluster.webp', import.meta.url).href); leafTex.colorSpace = THREE.SRGBColorSpace; leafTex.anisotropy = 4; }
  return leafTex;
}
const leafMats = new Map();
const crownMats = new Map();
export function crownMat(tint = 0x86a562) {
  const key = 'crown' + tint;
  if (crownMats.has(key)) return crownMats.get(key);
  const m = new THREE.MeshStandardMaterial({
    map: photoTex('crown.png'), alphaTest: .42, side: THREE.DoubleSide,
    color: tint, roughness: 1, metalness: 0, envMapIntensity: .62
  });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
    THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')); };
  crownMats.set(key, m); return m;
}
function canopyGeo(cards, spread, hgt) {
  const L = [];
  for (let i = 0; i < cards; i++) {
    const a = Math.random() * 6.283, h = Math.acos(-.35 + Math.random() * 1.35), r = .45 + Math.random() * .55;
    const s = (1.3 + Math.random() * .9) * spread * .37;
    const cx = Math.sin(h) * Math.cos(a) * spread * r, cy = hgt + Math.cos(h) * spread * .8 * r, cz = Math.sin(h) * Math.sin(a) * spread * r;
    const g = new THREE.PlaneGeometry(s * 1.5, s * 1.5);
    g.rotateZ(Math.random() * 6.283); g.rotateX(-Math.PI / 2 + (-1.25 + Math.random() * 2.5)); g.rotateY(Math.random() * 6.283);
    g.translate(cx, cy, cz);
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3();
    for (let k2 = 0; k2 < 4; k2++) { v.fromBufferAttribute(p, k2); v.y -= hgt - spread * .5; v.normalize(); n.setXYZ(k2, v.x, v.y, v.z); }
    L.push(g);
  }
  return mergeGeometries(L);
}
const canopyCache = new Map();
export function cardTree(parent, x, z, s = 1, tint = 0x86a562) {
  const g = new THREE.Group();
  const key = Math.round(s * 20) + '_' + tint;
  if (!canopyCache.has(key)) canopyCache.set(key, canopyGeo(26, 1.85 * s, 3.3 * s));
  const m = new THREE.Mesh(canopyCache.get(key), crownMat(tint));
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.08 * s, .17 * s, 2.6 * s, 7).translate(0, 1.3 * s, 0), M(0x5d4a3a, {roughness: .95}));
  trunk.castShadow = true; g.add(trunk);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.7 * s, 16), new THREE.MeshBasicMaterial({color: 0x24301f, transparent: true, opacity: .3, depthWrite: false}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .04; g.add(sh);
  g.position.set(x, 0, z); parent.add(g); return g;
}

/* ---------- props ---------- */
const trunkM = () => mat(0x6d5137, {roughness: .95});
const leafM = () => mat(0x4e7d3a, {roughness: .95});
const leafM2 = () => mat(0x679a45, {roughness: .95});

export function tree(b, x, z, s = 1, kind = 0) {
  const h = (2.6 + (kind % 3) * .7) * s;
  b.cyl(.13 * s, .2 * s, h, 6, trunkM(), x, h / 2, z);
  if (kind % 4 === 3) { // slim
    for (let i = 0; i < 3; i++) b.push(new THREE.SphereGeometry(.9 * s, 7, 6), i % 2 ? leafM2() : leafM(), x, h + i * .7 * s, z, 0, 0, 0, 1, 1.25, 1);
    return;
  }
  const r = (1.15 + (kind % 2) * .35) * s;
  b.push(new THREE.SphereGeometry(r, 8, 6), leafM(), x, h + r * .5, z, 0, 0, 0, 1, .92, 1);
  b.push(new THREE.SphereGeometry(r * .72, 8, 6), leafM2(), x + r * .5, h + r * .9, z + r * .2, 0, 0, 0, 1, .9, 1);
  b.push(new THREE.SphereGeometry(r * .6, 8, 6), leafM(), x - r * .55, h + r * .75, z - r * .25, 0, 0, 0, 1, .9, 1);
}
export function palm(b, x, z, s = 1) {
  const h = 4.2 * s; b.cyl(.12 * s, .22 * s, h, 7, trunkM(), x, h / 2, z);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, g = new THREE.ConeGeometry(.42 * s, 2.1 * s, 4);
    g.rotateX(Math.PI / 2.1);
    b.push(g, leafM2(), x + Math.cos(a) * 1.0 * s, h + .15 * s, z + Math.sin(a) * 1.0 * s, 0, -a, 0);
  }
}
export function hedge(b, x, z, w, d, h = .8) {
  b.box(w, h, d, leafM(), x, h / 2, z);
}
export function bench(b, x, z, ry = 0) {
  const w = mat(0x8a6238);
  b.box(1.6, .09, .46, w, x, .45, z, ry); b.box(1.6, .4, .09, w, x - Math.sin(ry) * .22, .68, z - Math.cos(ry) * .22, ry);
  for (const s of [-1, 1]) b.box(.09, .45, .4, mat(0x4a4a4a), x + Math.cos(ry) * s * .65, .22, z - Math.sin(ry) * s * .65, ry);
}
export const lampGlow = {
  bulb: new THREE.MeshBasicMaterial({color: 0xffcf8a, transparent: true, opacity: 0}),
  beam: new THREE.MeshBasicMaterial({color: 0xffc078, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide})
};
export function lampPost(b, x, z, h = 3.4) {
  const m = mat(0x3c4749, {metalness: .3, roughness: .5});
  b.cyl(.07, .1, h, 8, m, x, h / 2, z);
  b.cyl(.24, .18, .16, 10, mat(0x2a3335, {metalness: .4, roughness: .4}), x, h + .06, z);
  b.cyl(.26, .26, .12, 10, lampGlow.bulb, x, h - .06, z);
  for (const a of [0, Math.PI / 2]) b.push(new THREE.PlaneGeometry(2.6, 3.4), lampGlow.beam, x, h * .62, z, 0, 0, 0, 1, 1, a);
}
export function umbrella(b, x, z, col = 0xe8e2d2) {
  b.cyl(.05, .05, 2.3, 6, mat(0x8b8b8b), x, 1.15, z);
  b.push(new THREE.ConeGeometry(1.5, .5, 8), mat(col), x, 2.35, z);
}
export function lounger(b, x, z, ry = 0) {
  const w = mat(0xf0ece2), f = mat(0xb9b3a4);
  b.box(.75, .1, 1.85, w, x, .38, z, ry);
  b.box(.75, .1, .75, w, x - Math.sin(ry) * .55, .66, z - Math.cos(ry) * .55, ry, .5);
  for (const [dx, dz] of [[-.3, -.75], [.3, -.75], [-.3, .75], [.3, .75]]) b.box(.07, .38, .07, f, x + Math.cos(ry) * dx - Math.sin(ry) * dz, .19, z - Math.sin(ry) * dx - Math.cos(ry) * dz, ry);
}
export function car(b, x, z, ry = 0, col = 0x2f3b45, s = 1) {
  const body = mat(col, {metalness: .45, roughness: .35}), glass = mat(0x25333c, {metalness: .6, roughness: .2});
  const L = 4.3 * s, W = 1.82 * s, H = .72 * s;
  b.box(W, H, L, body, x, .52 * s, z, ry);
  b.box(W * .93, .5 * s, L * .46, glass, x - Math.sin(ry) * .1 * s, 1.06 * s, z - Math.cos(ry) * .1 * s, ry);
  b.box(W * .97, .16 * s, L * .5, body, x, 1.28 * s, z + Math.cos(ry) * .0, ry);
  for (const [dx, dz] of [[-.8, 1.35], [.8, 1.35], [-.8, -1.35], [.8, -1.35]]) {
    const wx = x + Math.cos(ry) * dx * s - Math.sin(ry) * dz * s, wz = z - Math.sin(ry) * dx * s - Math.cos(ry) * dz * s;
    b.push(new THREE.CylinderGeometry(.33 * s, .33 * s, .22 * s, 10), mat(0x1c1c1c), wx, .33 * s, wz, 0, 0, Math.PI / 2, 1, 1, 1);
  }
  b.box(W * .9, .12 * s, .1 * s, mat(0xf6e7c2), x + Math.sin(ry) * (L / 2 - .02) * s, .58 * s, z + Math.cos(ry) * (L / 2 - .02) * s, ry);
  b.box(W * .9, .1 * s, .08 * s, mat(0x9b2f2a), x - Math.sin(ry) * (L / 2 - .02) * s, .6 * s, z - Math.cos(ry) * (L / 2 - .02) * s, ry);
}
export function person(b, x, z, ry = 0, col = 0x3d5a75) {
  const skin = mat(0xc08a5e), shirt = mat(col);
  b.cyl(.14, .2, .78, 7, shirt, x, 1.02, z, ry);
  b.cyl(.1, .12, .42, 7, mat(0x2f3a4a), x, .34, z, ry);
  b.push(new THREE.SphereGeometry(.13, 8, 6), skin, x, 1.52, z);
  b.cyl(.045, .045, .55, 5, skin, x + .18, 1.02, z);
  b.cyl(.045, .045, .55, 5, skin, x - .18, 1.02, z);
}
export function steps(b, x, z, w, n, dh, ry = 0, m = mat(C.stone)) {
  for (let i = 0; i < n; i++) b.box(w, dh, .34, m, x, dh * (i + .5), z + i * .34, ry);
}
export function railing(b, x1, z1, x2, z2, h = 1.05, col = 0x8b8b8b) {
  const m = mat(col, {metalness: .5, roughness: .4});
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
  const n = Math.max(2, Math.round(L / .5));
  for (let i = 0; i <= n; i++) b.cyl(.03, .03, h, 5, m, x1 + dx * i / n, h / 2, z1 + dz * i / n);
  b.box(.06, .06, L, m, (x1 + x2) / 2, h, (z1 + z2) / 2, a);
  b.box(.04, .04, L, m, (x1 + x2) / 2, h * .55, (z1 + z2) / 2, a);
}

/* ---------- sky ---------- */
export function makeSky(scene) {
  const geo = new THREE.SphereGeometry(1800, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      top: {value: new THREE.Color(0x2c6cab)}, mid: {value: new THREE.Color(0x86bce2)},
      bot: {value: new THREE.Color(0xd6e6ef)}, sunDir: {value: new THREE.Vector3(.30, .45, .84).normalize()},
      sunCol: {value: new THREE.Color(0xffe9c8)}, cloud: {value: .85}, haze: {value: new THREE.Color(0xdcdfdd)}
    },
    vertexShader: `varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, mid, bot, sunCol, sunDir, haze; uniform float cloud; varying vec3 vp;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        float a=h21(i), b=h21(i+vec2(1,0)), c=h21(i+vec2(0,1)), d=h21(i+vec2(1,1));
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v += a*vnoise(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vp);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(bot, mid, smoothstep(0.0, 0.30, h));
        c = mix(c, top, smoothstep(0.18, 0.85, h));
        // cloud deck: project onto a plane above, fbm for structure
        if (d.y > 0.02) {
          vec2 uv = d.xz / (d.y + 0.10) * 1.15;
          float f = fbm(uv * 1.05 + vec2(3.1, 7.7));
          float f2 = fbm(uv * 2.6 + vec2(11.0, 2.0));
          float m = smoothstep(0.50, 0.80, f * 0.72 + f2 * 0.28);
          m *= smoothstep(-0.01, 0.11, d.y) * cloud;
          vec3 cl = mix(vec3(0.80,0.84,0.87), vec3(1.0,0.99,0.97), smoothstep(0.4,1.0,f2));
          c = mix(c, cl, m * 0.72);
        }
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        c += sunCol * pow(sd, 220.0) * 2.4;              // disc
        c += sunCol * pow(sd, 8.0) * 0.30;               // broad glow
        c = mix(c, haze, smoothstep(0.06, -0.05, d.y)); // haze at horizon
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); return m;
}
export function lights(scene) {
  const hemi = new THREE.HemisphereLight(0xcfe0f5, 0x8f8a74, 2.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 6.6);
  sun.position.set(45, 68, 126); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const d = 92;
  Object.assign(sun.shadow.camera, {left: -d, right: d, top: d, bottom: -d, near: 1, far: 460});
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(10, 0, 26);
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .25;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xa8c4dd, .22); fill.position.set(-40, 30, -50); scene.add(fill);
  return {hemi, sun, fill};
}
