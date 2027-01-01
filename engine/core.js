import * as THREE from 'three';
import {makeSky, lights, loadPBR, photoTex} from './kit.js?v=202701012115';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';

const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = t => t * t * (3 - 2 * t);
export const ORD = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

export class App {
  constructor(content, world) {
    this.c = content; this.w = world;           // world: builder result
    this.canvas = $('view');
    this.touch = matchMedia('(pointer:coarse)').matches;
    this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({canvas: this.canvas, antialias: !this.touch, powerPreference: 'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.touch ? 1.6 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.sky = makeSky(this.scene);
    /* photographic sky dome (CC0 panorama), drawn without tone mapping, plus environment light from the same photo */
    {
      const st = photoTex('sky.jpg', 1, 1);
      st.mapping = THREE.EquirectangularReflectionMapping; st.wrapS = THREE.RepeatWrapping; st.wrapT = THREE.ClampToEdgeWrapping;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.MeshBasicMaterial({map: st, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false}));
      dome.rotation.y = -Math.PI * .62; dome.frustumCulled = false; dome.name = 'skyPhoto'; this.scene.add(dome); this.skyPhoto = dome;
      st.addEventListener?.('update', () => {});
      const pm = new THREE.PMREMGenerator(this.renderer);
      const bake = () => { try { this.envDay = pm.fromEquirectangular(st).texture; if (!this.night) { this.scene.environment = this.envDay; this.scene.environmentIntensity = .95; } } catch (e) {} };
      if (st.image && st.image.width) bake(); else { const iv = setInterval(() => { if (st.image && st.image.width) { clearInterval(iv); bake(); } }, 120); }
    }
    if (world.root) this.scene.add(world.root);
    this.lights = lights(this.scene);
    this.scene.fog = new THREE.Fog(0xaeb8bf, 90, 620);
    this.inLight = new THREE.HemisphereLight(0xfff6e6, 0xd8d0c2, 0);
    this.scene.add(this.inLight);
    this.inAmb = new THREE.AmbientLight(0xfff2df, 0);
    this.scene.add(this.inAmb);
    this.cam = new THREE.PerspectiveCamera(50, 1, .08, 3000);
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.mode = 'out';
    this.time = 'day'; this.night = false; this.lamps = true; this.clay = false;
    this.orbit = {a: world.orbit.a, e: world.orbit.e, d: world.orbit.d, ta: world.orbit.a, te: world.orbit.e, td: world.orbit.d, tgt: new THREE.Vector3(...world.orbit.tgt)};
    this.fp = {x: world.start.x, z: world.start.z, y: 0, yaw: world.start.yaw || 0, pitch: 0, room: null};
    this.walk = {f: 0, t: 0, run: false, path: null, ix: 0};
    this.keys = new Set(); this.ptr = new Map(); this.drag = 0; this.pinch = 0;
    this.tour = null; this.tourI = 0; this.tourT = 0; this.cap = '';
    this.mapOn = true; this.label = null;
    this.hover = null; this.hoverT = 0;
    this.photo = new URLSearchParams(location.search).get('shot');
    this.resize(); addEventListener('resize', () => this.resize());
    this.bind(); this.place(null, true); this.setTime('day');
    if (this.photo) this.setupPhoto();
    this.clock = new THREE.Clock(); this.frames = 0;
    this.renderer.setAnimationLoop(() => this.frame());
  }

  /* ---------- sizing ---------- */
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }

  /* ---------- ui ---------- */
  ui() {
    const w = this.w;
    $('b-out').hidden = !!this.photo;
    $('b-lift').hidden = !w.floors;
    $('b-places').hidden = !w.places.length;
    $('b-map').hidden = this.mode === 'out';
    // every chip states what is true now, never what the click will do
    const now = {day: 'Morning', morning: 'Evening', night: 'Night'}[this.time] || 'Morning';
    const next = {day: 'Evening', morning: 'Night', night: 'Morning'}[this.time] || 'Night';
    $('b-night').textContent = now;
    $('b-night').setAttribute('aria-pressed', this.time !== 'day');
    $('b-night').title = 'Now ' + now.toLowerCase() + '. Switch to ' + next.toLowerCase();
    $('b-lamp').hidden = !this.w.lamps;
    $('b-lamp').textContent = this.lamps ? 'Lights on' : 'Lights off';
    $('b-lamp').setAttribute('aria-pressed', this.lamps);
    $('b-lamp').title = this.lamps ? 'Now on. Switch the lamps off.' : 'Now off. Switch the lamps on.';
    $('b-map').textContent = this.mapOn ? 'Hide plan' : 'Show plan';
    $('b-map').setAttribute('aria-pressed', this.mapOn);
    $('map').hidden = !this.mapOn || this.mode === 'out' || this.photo;
    $('b-tour').textContent = this.tour ? 'Stop tour' : 'Tour';
    $('pad').hidden = !!this.photo;
    $('stick').hidden = !!this.photo || !this.touch;
    const here = this.here();
    $('where').hidden = !here;
    if (here) { $('wfloor').textContent = here.a || ''; $('wroom').textContent = here.b || ''; }
  }
  say(t, ms = 3600) { const n = $('note'); n.textContent = t; n.hidden = false; clearTimeout(this._say); this._say = setTimeout(() => n.hidden = true, ms); }
  here() { return this.w.here ? this.w.here(this) : null; }

  /* ---------- modes and places ---------- */
  place(id, first) {
    const w = this.w;
    if (id === null || id === 'out') {
      if (!w.canOutside && !first) return;
      this.mode = 'out'; this.tour = null;
      if (w.outSide) w.outSide(this, first);
      this.ui(); return;
    }
    const p = w.places.find(q => q.id === id);
    if (!p) return;
    this.tour = null;
    if (p.floor) { this.enterFlat(p.floor, p.room, p.pos, p.look); }
    else if (p.kind === 'in') { this.mode = 'in'; this.setFP(p.pos, p.look); }
    else { this.mode = 'ground'; this.setFP(p.pos, p.look); }
    this.ui(); this.hash(id);
  }
  setFP(pos, look) {
    this.fp.x = pos[0]; this.fp.z = pos[1]; this.fp.y = pos[2] || 0;
    this.fp.yaw = Math.atan2((look ? look[0] : pos[0]) - pos[0], (look ? look[1] : pos[1] - 10) - pos[1]);
    this.fp.pitch = 0;
    this.walk.path = null;
  }
  enterFlat(n, room, pos, look) {
    const w = this.w;
    this.mode = 'in'; this.floor = n;
    w.showFloor(n);
    const spot = room && w.roomSpot ? w.roomSpot(room) : null;
    const p = pos || (spot ? spot.pos : w.flatStart.pos), l = look || (spot ? spot.look : w.flatStart.look);
    this.setFP(p, l);
    // the flat sits on its own floor: without this the eye stays at ground level
    // and every interior frame is shot 30 m below the room it names
    if (w.floorY) this.fp.y = w.floorY(n);
    // never stand inside a wall: if the spot is solid, step out to the nearest
    // open point, so a floor link can not open on a screen full of plaster
    if (w.free && !w.free(this.fp.x, this.fp.z)) {
      let best = null;
      for (let r = .25; r <= 3 && !best; r += .25) {
        for (let a = 0; a < 8; a++) {
          const th = a * Math.PI / 4, x = this.fp.x + Math.cos(th) * r, z = this.fp.z + Math.sin(th) * r;
          if (w.free(x, z)) { best = [x, z]; break; }
        }
      }
      if (best) { this.fp.x = best[0]; this.fp.z = best[1]; }
    }
    if (room) this.fp.room = room;
  }
  hash(id) {
    if (this.photo) return;
    const h = '#' + id;
    if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
  }
  readHash() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!h) return;
    if (h === 'night' || h === 'evening') { this.setTime('night'); return; }
    if (h === 'morning' || h === 'day') { this.setTime(h); return; }
    if (h === 'lift' || h === 'places' || h === 'help') { this.togglePanel(h); return; }
    const m = h.match(/^floor-(\d+)(?:\/([\w-]+))?$/);
    if (m && this.w.showFloor) {
      const n = +m[1], room = m[2];
      // a room name that is not honoured is rewritten to the floor, so a copied
      // address never carries a link that opens somewhere else
      if (room && this.w.hasRoom && !this.w.hasRoom(room)) { this.enterFlat(n); this.hash('floor-' + n); this.ui(); return; }
      this.enterFlat(n, room); this.ui(); return;
    }
    if (h.startsWith('plot-') && this.w.plotTap) { const id = h.slice(5); this.w.plotTap(id, this); return; }
    if (this.w.places.find(p => p.id === h)) { this.place(h); }
  }

  /* ---------- time of day: day, morning, night ---------- */
  setTime(t) {
    const P = {
      day:     {sun: [118, 60, 54], sunI: 6.6, sunC: 0xfff0d6, hemiI: 1.15, hemiC: 0xcfe0f5, fillI: .3,
                top: 0x3d78ad, mid: 0x9cc0d8, bot: 0xdfe9ee, fog: 0xaeb8bf, fn: 300, ff: 1500, exp: 1.2, cloud: .85, sunCol: 0xffe9c8, haze: 0xdcdfdd, env: .5},
      morning: {sun: [156, 32, 88], sunI: 5.6, sunC: 0xffcf9c, hemiI: 1.15, hemiC: 0xcfe3f2, fillI: .35,
                top: 0x5f9fd4, mid: 0xc2daea, bot: 0xf4ede2, fog: 0xdbe8ef, fn: 260, ff: 1300, exp: 1.25, cloud: .45, sunCol: 0xffd9a8, haze: 0xf2e6d6, env: .45},
      night:   {sun: [118, 60, 54], sunI: .5, sunC: 0x9db4ff, hemiI: .34, hemiC: 0x26374c, fillI: .28,
                top: 0x081524, mid: 0x102234, bot: 0x1d3145, fog: 0x152434, fn: 140, ff: 900, exp: 1.55, cloud: .1, sunCol: 0x93aac6, haze: 0x2a2c38, fog: 0x2a2c38, env: .05}
    };
    const p = P[t] || P.day;
    this.time = P[t] ? t : 'day'; this.night = this.time === 'night';
    const s = this.lights, u = this.sky.material.uniforms;
    s.sun.position.set(...p.sun);
    s.sun.intensity = p.sunI; s.sun.color.set(p.sunC);
    s.hemi.intensity = p.hemiI; s.hemi.color.set(p.hemiC);
    s.fill.intensity = p.fillI;
    u.top.value.set(p.top); u.mid.value.set(p.mid); u.bot.value.set(p.bot);
    u.sunCol.value.set(p.sunCol); u.cloud.value = p.cloud;
    if (u.haze) u.haze.value.set(p.haze);
    if (p.env !== undefined) this.scene.environmentIntensity = p.env;
    u.sunDir.value.copy(new THREE.Vector3(...p.sun).normalize());
    this.scene.fog.color.set(p.fog);
    this.scene.fog.near = p.fn; this.scene.fog.far = p.ff;
    this.expTarget = p.exp;
    if (this.skyPhoto) { this.skyPhoto.visible = !this.night; this.sky.visible = this.night; }
    if (!this.night && this.envDay) { this.scene.environment = this.envDay; this.scene.environmentIntensity = .5; }
    document.body.classList.toggle('night', this.night);
    this.w.setNight && this.w.setNight(this.night);
    this.w.setLamps && this.w.setLamps(this.lamps);
    this.ui();
  }
  setNight(on) { this.setTime(on ? 'night' : 'day'); }

  setLamps(on) { this.lamps = !!on; this.w.setLamps && this.w.setLamps(this.lamps); this.ui(); }

  /* ---------- input ---------- */
  bind() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => {
      this.ptr.set(e.pointerId, {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY});
      this.drag = 0; cv.setPointerCapture?.(e.pointerId);
      if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    cv.addEventListener('pointermove', e => {
      const p = this.ptr.get(e.pointerId); if (!p) { this.mouse(e); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      this.drag += Math.abs(dx) + Math.abs(dy);
      if (this.ptr.size === 2) {
        const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) this.zoomBy((this.pinch - d) / 40);
        this.pinch = d; return;
      }
      if (this.mode === 'out') { this.orbit.ta -= dx * .005; this.orbit.te = clamp(this.orbit.te + dy * .004, -.05, 1.15); }
      else { this.fp.yaw -= dx * .0042; this.fp.pitch = clamp(this.fp.pitch - dy * .0032, -1.1, 1.1); }
    });
    const up = e => {
      const p = this.ptr.get(e.pointerId); this.ptr.delete(e.pointerId); this.pinch = 0;
      if (!p || e.type !== 'pointerup' || this.drag > 8) return;
      this.tap(e);
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => this.ptr.delete(e.pointerId));
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(e.deltaY > 0 ? .1 : -.1); }, {passive: false});
    addEventListener('keydown', e => {
      if (e.target.matches('input,textarea')) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', ' '].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.walk.run = true;
      if (e.code === 'Escape') this.closeAll();
    });
    addEventListener('keyup', e => { this.keys.delete(e.code); if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.walk.run = false; });
    // joystick
    const st = $('stick');
    const move = e => {
      const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
      const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      this.walk.f = -dy; this.walk.t = dx;
      st.firstElementChild.style.transform = `translate(${dx * 26}px,${dy * 26}px)`;
    };
    st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); move(e); st._on = true; });
    st.addEventListener('pointermove', e => { if (st._on) move(e); });
    st.addEventListener('pointerup', () => { st._on = false; this.walk.f = this.walk.t = 0; st.firstElementChild.style.transform = ''; });
    st.addEventListener('pointercancel', () => { st._on = false; this.walk.f = this.walk.t = 0; st.firstElementChild.style.transform = ''; });
    // buttons
    $('b-tour').onclick = () => this.startTour();
    $('b-night').onclick = () => this.setTime({day: 'morning', morning: 'night', night: 'day'}[this.time] || 'night');
    $('b-lamp').onclick = () => this.setLamps(!this.lamps);
    $('b-map').onclick = () => { this.mapOn = !this.mapOn; this.ui(); };
    $('b-out').onclick = () => this.place('out');
    $('b-lift').onclick = () => this.togglePanel('lift');
    $('b-places').onclick = () => this.togglePanel('places');
    $('b-help').onclick = () => this.togglePanel('help');
    for (const b of document.querySelectorAll('.sheet .top button, .sheet .x')) b.onclick = () => this.closeAll();
    for (const b of document.querySelectorAll('#pad button')) {
      const k = b.dataset.k;
      const on = e => { e.preventDefault(); this.padKey(k, true); };
      const off = () => this.padKey(k, false);
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    }
    $('z-in').onclick = () => this.zoomBy(-.12); $('z-out').onclick = () => this.zoomBy(.12);
    addEventListener('hashchange', () => this.readHash());
  }
  padKey(k, on) {
    const map = {up: 'f+', down: 'f-', left: 't-', right: 't+'};
    this.pad = this.pad || {f: 0, t: 0};
    if (k === 'up') this.pad.f = on ? 1 : 0;
    if (k === 'down') this.pad.f = on ? -1 : 0;
    if (k === 'left') this.pad.t = on ? -1 : 0;
    if (k === 'right') this.pad.t = on ? 1 : 0;
  }
  togglePanel(id) {
    const on = $(id).hidden;
    this.closeAll();
    if (on) { $(id).hidden = false; this.fill(id); }
  }
  closeAll() { for (const id of ['lift', 'places', 'help']) $(id).hidden = true; }
  fill(id) {
    if (id === 'lift' && this.w.floors) {
      const k = $('keys'); k.replaceChildren(...this.w.floors.map(n => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = n;
        b.setAttribute('aria-label', ORD(n) + ' floor');
        if (this.mode === 'in' && this.floor === n) b.setAttribute('aria-pressed', 'true');
        b.onclick = () => { this.closeAll(); this.enterFlat(n); this.ui(); this.hash('floor-' + n); };
        return b;
      }));
    }
    if (id === 'places') {
      $('plist').replaceChildren(...this.w.places.map(p => {
        const b = document.createElement('button'); b.type = 'button';
        b.innerHTML = `<span class="pi">${p.icon || ''}</span><span><b>${p.name}</b><i>${p.note || ''}</i></span>`;
        b.onclick = () => { this.closeAll(); this.place(p.id); };
        return b;
      }));
    }
  }
  zoomBy(d) {
    if (this.mode === 'out') this.orbit.td = clamp(this.orbit.td * (1 + d * 1.1), 40, 230);
    else { this.cam.fov = clamp(this.cam.fov - d * 9, 24, 78); this.cam.updateProjectionMatrix(); }
  }

  /* ---------- picking ---------- */
  aim(e) { this.ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); this.ray.setFromCamera(this.ndc, this.cam); }
  mouse(e) {
    if (this.touch || this.mode === 'out') { this.hovering(e); return; }
    this.hovering(e);
  }
  hovering(e) {
    this.hoverT = 0;
    const hit = this.pickAt(e);
    const lbl = hit ? this.labelFor(hit) : null;
    this.canvas.classList.toggle('hot', !!lbl);
    if (lbl !== this.label) { this.label = lbl; this.tag(lbl, e); }
    if (lbl) this.tag(lbl, e);
  }
  tag(t, e) {
    const g = $('tag');
    if (!t) { g.hidden = true; return; }
    g.textContent = t; g.hidden = false;
    if (e) g.style.transform = `translate(${Math.min(innerWidth - 220, e.clientX + 18)}px,${Math.max(10, e.clientY - 44)}px)`;
  }
  pickAt(e) {
    this.aim(e); this.ray.far = this.mode === 'out' ? 1400 : 40;
    const objs = this.mode === 'out' ? this.w.outsidePicks : this.w.insidePicks;
    const hits = this.ray.intersectObjects(objs, true).filter(h => h.object.visible);
    this.ray.far = Infinity;
    return hits[0] || null;
  }
  labelFor(hit) {
    if (!hit) return null;
    let o = hit.object;
    while (o && !o.userData.pick) o = o.parent;
    if (!o) return null;
    const u = o.userData.pick;
    if (u.kind === 'floor') return ORD(this.w.floorAt(hit.point.y)) + ' floor';
    return u.label || null;
  }
  tap(e) {
    if (this.tour) return this.stopTour();
    const hit = this.pickAt(e);
    if (hit) {
      let o = hit.object; while (o && !o.userData.pick) o = o.parent;
      const u = o && o.userData.pick;
      if (u) {
        if (u.kind === 'floor') { const n = this.w.floorAt(hit.point.y); this.enterFlat(n); this.ui(); return this.hash('floor-' + n); }
        if (u.kind === 'place') { this.place(u.id); return; }
        if (u.kind === 'act') { this.w.act && this.w.act(u, this); return; }
        if (u.kind === 'plot') { this.w.plotTap && this.w.plotTap(u.id, this); return; }
        if (u.kind === 'car') { this.w.carTap && this.w.carTap(u.id, this); return; }
      }
    }
    if (this.mode === 'out') {
      // tap the ground: fly to that spot on the grounds
      const t = -this.ray.ray.origin.y / this.ray.ray.direction.y;
      if (t > 0) {
        const x = this.ray.ray.origin.x + this.ray.ray.direction.x * t, z = this.ray.ray.origin.z + this.ray.ray.direction.z * t;
        if (this.w.freeGround && this.w.freeGround(x, z)) { this.mode = 'ground'; this.setFP([x, z, 0], [x - Math.sin(this.orbit.a) * 20, z - Math.cos(this.orbit.a) * 20]); this.ui(); }
      }
      return;
    }
    // walk to the spot under the pointer
    this.aim(e); this.ray.far = 60;
    const gh = this.ray.intersectObjects(this.w.groundPicks, true)[0]; this.ray.far = Infinity;
    if (gh) this.goTo(gh.point.x, gh.point.z);
  }
  goTo(x, z) {
    const p = this.w.pathTo ? this.w.pathTo(this.fp.x, this.fp.z, x, z) : null;
    if (p && p.length) { this.walk.path = p; this.walk.ix = 0; }
    else if (this.w.free(this.fp.x, this.fp.z, x, z)) this.walk.path = [[x, z]];
    else this.say('No way through there');
  }

  /* ---------- movement ---------- */
  step(dt) {
    if (this.mode === 'out') {
      // the pad and the arrow keys fly the aerial view too
      let pf = 0, pt = 0;
      if (this.pad) { pf = this.pad.f || 0; pt = this.pad.t || 0; }
      const k0 = this.keys;
      if (k0.has('ArrowUp') || k0.has('KeyW')) pf += 1;
      if (k0.has('ArrowDown') || k0.has('KeyS')) pf -= 1;
      if (k0.has('ArrowLeft') || k0.has('KeyA')) pt -= 1;
      if (k0.has('ArrowRight') || k0.has('KeyD')) pt += 1;
      if (Math.abs(pt) > .08) this.orbit.ta += pt * 1.5 * dt;
      if (Math.abs(pf) > .08) this.orbit.td = Math.max(45, Math.min(900, this.orbit.td * (1 - pf * 1.5 * dt)));
      this.orbit.a = damp(this.orbit.a, this.orbit.ta, 8, dt);
      this.orbit.e = damp(this.orbit.e, this.orbit.te, 8, dt);
      this.orbit.d = damp(this.orbit.d, this.orbit.td, 6, dt);
      const {a, e, d, tgt} = this.orbit;
      this.cam.position.set(tgt.x + Math.sin(a) * Math.cos(e) * d, tgt.y + Math.sin(e) * d, tgt.z + Math.cos(a) * Math.cos(e) * d);
      this.cam.lookAt(tgt);
      return;
    }
    const k = this.keys;
    let f = 0, t = 0;
    if (k.has('ArrowUp') || k.has('KeyW')) f += 1;
    if (k.has('ArrowDown') || k.has('KeyS')) f -= 1;
    if (k.has('ArrowLeft') || k.has('KeyA')) t -= 1;
    if (k.has('ArrowRight') || k.has('KeyD')) t += 1;
    if (this.pad) { f += this.pad.f || 0; t += this.pad.t || 0; }
    f += this.walk.f; t += this.walk.t;
    const speed = (this.walk.run ? 5.2 : 2.7) * dt;
    const turn = 1.9 * dt;
    if (Math.abs(t) > .08) this.fp.yaw -= t * turn * (this.touch ? 1 : 1);
    if (this.walk.path) {
      const p = this.walk.path;
      let [tx, tz] = p[this.walk.ix] || p[p.length - 1];
      let dx = tx - this.fp.x, dz = tz - this.fp.z, d = Math.hypot(dx, dz);
      if (d < .28) { this.walk.ix++; if (this.walk.ix >= p.length) this.walk.path = null; }
      else {
        const want = Math.atan2(dx, dz);
        this.fp.yaw += Math.atan2(Math.sin(want - this.fp.yaw), Math.cos(want - this.fp.yaw)) * Math.min(1, dt * 9);
        const sp = Math.min(speed, d);
        const nx = this.fp.x + Math.sin(this.fp.yaw) * sp, nz = this.fp.z + Math.cos(this.fp.yaw) * sp;
        if (this.w.free(nx, nz)) { this.fp.x = nx; this.fp.z = nz; } else this.walk.path = null;
      }
    } else if (Math.abs(f) > .08) {
      const sp = speed * Math.min(1, Math.abs(f)) * Math.sign(f);
      const nx = this.fp.x + Math.sin(this.fp.yaw) * sp, nz = this.fp.z + Math.cos(this.fp.yaw) * sp;
      const sx = this.fp.x + Math.sin(this.fp.yaw) * Math.sign(sp) * .28, sz = this.fp.z + Math.cos(this.fp.yaw) * Math.sign(sp) * .28;
      if (this.w.free(nx, nz)) { this.fp.x = nx; this.fp.z = nz; }
      else if (this.w.free(sx, this.fp.z) && this.w.free(nx, this.fp.z)) { this.fp.x = nx; }
      else if (this.w.free(this.fp.x, sz) && this.w.free(this.fp.x, nz)) { this.fp.z = nz; }
    }
    const eye = 1.62;
    this.cam.position.set(this.fp.x, this.fp.y + eye, this.fp.z);
    this.cam.rotation.set(0, 0, 0);
    this.cam.rotateY(this.fp.yaw + Math.PI);
    this.cam.rotateX(this.fp.pitch);
  }

  /* ---------- tour ---------- */
  startTour() {
    if (this.tour) return this.stopTour();
    const steps = this.w.tour || [];
    if (!steps.length) return;
    this.tour = steps; this.tourI = -1; this.tourT = 0; this.next();
  }
  next() {
    if (!this.tour) return;
    this.tourI++;
    if (this.tourI >= this.tour.length) return this.stopTour();
    const s = this.tour[this.tourI];
    this.tourT = 0;
    this.cap = s.cap || '';
    $('cap').textContent = this.cap; $('cap').hidden = !this.cap;
    if (s.place) { const keep = this.tour; this.place(s.place); this.tour = keep; }
    if (s.floor) { this.enterFlat(s.floor, s.room); }
    if (s.look) { this.fp.yaw = s.look[0]; this.fp.pitch = s.look[1] || 0; }
    this.ui();
  }
  stopTour() {
    this.tour = null; $('cap').hidden = true; this.cap = '';
    this.ui();
  }

  /* ---------- plan ---------- */
  drawMap() {
    const cv = $('map'); if (cv.hidden) return;
    const g = cv.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = 190, h = 190;
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(10,37,38,.82)'; g.fillRect(0, 0, w, h);
    const plan = this.w.planFor ? this.w.planFor(this) : null;
    if (!plan) return;
    const {x0, z0, x1, z1} = plan.bounds;
    const s = Math.min((w - 22) / (x1 - x0), (h - 22) / (z1 - z0));
    const ox = (w - (x1 - x0) * s) / 2 - x0 * s, oz = (h - (z1 - z0) * s) / 2 - z0 * s;
    const px = x => ox + x * s, pz = z => oz + z * s;
    g.strokeStyle = '#8fb3ae'; g.lineWidth = 1.4; g.fillStyle = 'rgba(217,178,106,.13)';
    for (const r of plan.rooms || []) { g.fillRect(px(r[0]), pz(r[1]), (r[2] - r[0]) * s, (r[3] - r[1]) * s); g.strokeRect(px(r[0]), pz(r[1]), (r[2] - r[0]) * s, (r[3] - r[1]) * s); }
    for (const r of plan.roads || []) { g.fillStyle = 'rgba(240,240,240,.28)'; g.fillRect(px(r[0]), pz(r[1]), (r[2] - r[0]) * s, (r[3] - r[1]) * s); }
    for (const p of plan.dots || []) { g.fillStyle = p[2] || '#d9b26a'; g.beginPath(); g.arc(px(p[0]), pz(p[1]), 2.6, 0, 6.3); g.fill(); }
    // viewer
    const x = px(this.fp.x), z = pz(this.fp.z);
    g.fillStyle = '#f6f1e7'; g.beginPath(); g.arc(x, z, 3.6, 0, 6.3); g.fill();
    g.strokeStyle = '#f6f1e7'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, z);
    g.lineTo(x + Math.sin(this.fp.yaw) * 13, z + Math.cos(this.fp.yaw) * 13); g.stroke();
  }

  /* ---------- photo mode ---------- */
  /* ---------- clay pass: no materials, one flat light ---------- */
  applyClay() {
    this.clay = true;
    const clayM = new THREE.MeshStandardMaterial({color: 0xbdbab3, roughness: .95, metalness: 0});
    const glazed = new THREE.MeshStandardMaterial({color: 0xeef4f7, roughness: .2, metalness: 0, transparent: true, opacity: .22});
    this.scene.traverse(o => {
      if (!o.isMesh || o.material?.isShaderMaterial) return;
      const m = o.material;
      if (m && m.transparent) { o.material = glazed; return; }   // keep openings reading as openings
      o.material = clayM;
    });
    this.sky.visible = false;
    this.scene.background = new THREE.Color(0xf7f7f4);
    this.scene.fog = null;
    if ('environmentIntensity' in this.scene) this.scene.environmentIntensity = .28;
    this.inLight.intensity = 0; this.inAmb.intensity = 0;
    const l = this.lights;
    l.sun.intensity = 2.3; l.sun.color.set(0xffffff);
    l.hemi.intensity = .55; l.hemi.color.set(0xffffff); l.hemi.groundColor.set(0xcccccc);
    l.fill.intensity = .08;
    const amb = new THREE.AmbientLight(0xffffff, .18); this.scene.add(amb);
    this.renderer.toneMappingExposure = 1.0;
  }

  setupPhoto() {
    const s = (this.c.shots || {})[this.photo];
    document.body.classList.add('shot');
    if (!s) { this.say('No such shot'); return; }
    if (s.night) this.setNight(true);
    if (s.clay) this.applyClay();
    if (s.hide) for (const id of ['intro', 'bar', 'tog', 'pad', 'zoom', 'map', 'where', 'stick']) { const e = $(id); if (e) e.hidden = true; }
    if (s.floor && this.w.showFloor) this.w.showFloor(s.floor);
    let pos = s.pos, look = s.look;
    if (s.room && this.w.roomSpot) {
      const sp = this.w.roomSpot(s.room);
      const fy = 4.6 + ((s.floor || 9) - 1) * 3.5;
      pos = [sp.pos[0], fy + (s.eye || 1.58), sp.pos[1]];
      look = [sp.look[0], fy + 1.25, sp.look[1]];
    }
    if (pos) {
      this.mode = 'free'; this.freePose = {pos, look};
      this.cam.position.set(...pos); this.cam.lookAt(new THREE.Vector3(...look));
      if (s.fov) { this.cam.fov = s.fov; this.cam.updateProjectionMatrix(); }
    }
  }

  /* ---------- frame ---------- */
  frame() {
    const dt = Math.min(.05, this.clock.getDelta());
    const inside = this.mode === 'in' || (this.mode === 'free' && this.freePose && this.photo && (this.c.shots[this.photo] || {}).room);
    if (!this.clay) {
      this.inLight.intensity = inside ? .55 : 0;
      this.inAmb.intensity = inside ? 1.15 : 0;
      this.lights.sun.intensity = inside ? (this.night ? .05 : .7) : (this.night ? .12 : 2.1);
      this.lights.hemi.intensity = inside ? .3 : (this.night ? .22 : 1.15);
    }
    if (this.mode === 'free') {
      if (this.freePose) { this.cam.position.set(...this.freePose.pos); this.cam.lookAt(new THREE.Vector3(...this.freePose.look)); }
    } else this.step(dt);
    if (this.tour) {
      this.tourT += dt;
      const s = this.tour[this.tourI];
      if (this.tourT > (s.dur || 5.2)) this.next();
    }
    if (this.expTarget) this.renderer.toneMappingExposure += (this.expTarget - this.renderer.toneMappingExposure) * Math.min(1, dt * 2.2);
    if (this.w.tick) this.w.tick(dt, this);
    this.drawMap();
    this.renderer.render(this.scene, this.cam);
    if (++this.frames === 3) { $('load').hidden = true; document.body.classList.add('ready'); }
  }
}
