import {App} from './core.js?v=202701012115';
import {buildTower} from './tower.js?v=202701012115';
import {buildTownship} from './township.js?v=202701012115';

import * as THREE from 'three';
import {loadPBR, loadModels} from './kit.js?v=202701012115';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';

const id = document.body.dataset.c || 'sai-residency';
// real loading progress, driven by the work itself, never by a timer
const lbar = document.getElementById('lbar'), lstep = document.getElementById('lstep');
const prog = (label, f) => {
  if (lbar) { lbar.style.animation = 'none'; lbar.style.transition = 'width .25s'; lbar.style.width = Math.round(f * 100) + '%'; }
  if (lstep) lstep.textContent = label;
};
prog('Reading the property', .08);
const url = new URL('../content/' + id + '.json', import.meta.url);
const res = await fetch(url);
const content = await res.json();
prog('Property read', .18);
const texBase = new URL('../assets/tex/', import.meta.url).href;
prog('Loading surface textures', .3);
await loadPBR(texBase);
prog('Surface textures ready', .5);
prog('Loading furniture models', .55);
const models = await loadModels(new URL('../assets/models/', import.meta.url).href).catch(() => ({}));
prog('Furniture models ready', .7);
prog('Loading the sky', .75);
const hdr = await new Promise((ok, no) => new RGBELoader().load(texBase + (new URLSearchParams(location.search).get('sky') === 'sunset' ? 'venice_sunset_1k.hdr' : 'kloofendal_43d_clear_puresky_1k.hdr'), ok, undefined, no)).catch(() => null);
document.title = content.name + ' in 3D';
document.body.classList.toggle('night', false);
content.__models = models;
prog('Building the site', .85);
const world = content.kind === 'township' ? buildTownship(content) : buildTower(content);
prog('Placing furniture', .95);
const app = new App(content, world);
if (hdr) {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(app.renderer);
  app.scene.environment = pm.fromEquirectangular(hdr).texture;
  app.scene.environmentIntensity = 0.5;
  // HDRI is used for light and reflections only: the drawn sky carries the cloud structure and the sun
  app.scene.background = null;
  app.sky.visible = true;
  pm.dispose();
  document.title += ' [hdr]';
} else document.title += ' [no-hdr]';
world.app = app;
app.ui();
app.readHash();
{ const t = new URLSearchParams(location.search).get('time'); if (t) app.setTime(t); }
prog('Ready', 1);
window.__app = app;
if (new URLSearchParams(location.search).has('dbg')) {
  const d = {mode: app.mode, time: app.time, room: app.fp.room || null,
    cam: app.cam.position.toArray().map(n => +n.toFixed(2)),
    sun: +app.lights.sun.intensity.toFixed(2), hemi: +app.lights.hemi.intensity.toFixed(2),
    inLight: +app.inLight.intensity.toFixed(2), inAmb: +app.inAmb.intensity.toFixed(2),
    flat: world.flatG ? {vis: world.flatG.visible, kids: world.flatG.children.length, pos: world.flatG.position.toArray().map(n => +n.toFixed(1))} : null,
    lamps: (world.flatLights || []).map(l => +l.intensity.toFixed(1)),
    models: Object.keys(models || {}).length, env: !!app.scene.environment};
  setTimeout(() => {
    d.cam2 = app.cam.position.toArray().map(n => +n.toFixed(2));
    d.fp = [+app.fp.x.toFixed(2), +app.fp.z.toFixed(2), +app.fp.yaw.toFixed(2)];
    d.sun2 = +app.lights.sun.intensity.toFixed(2); d.inLight2 = +app.inLight.intensity.toFixed(2); d.inAmb2 = +app.inAmb.intensity.toFixed(2);
    d.frames = app.frames;
    const el = document.createElement('pre'); el.id = 'dbg'; el.textContent = JSON.stringify(d); document.body.appendChild(el);
  }, 9000);
}
window.__ready = true;
