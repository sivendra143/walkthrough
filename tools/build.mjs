// Static site builder: content/<id>.json -> <id>/index.html + <id>/3d/index.html + index.html
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// Build stamp: every deploy gets a new one, and the engine files carry it as a
// query string, so a returning visitor can never run an old engine against a
// new page. Printed in the frame too, so a screenshot proves which build it is.
const STAMP = process.env.STAMP || new Date().toISOString().replace(/\D/g, '').slice(0, 12);
for (const f of fs.readdirSync(path.join(root, 'engine'))) {
  if (!f.endsWith('.js')) continue;
  const fp = path.join(root, 'engine', f);
  const src = fs.readFileSync(fp, 'utf8');
  const out = src
    .replace(/(from\s*['"])(\.\.?\/[^'"?]+\.js)(\?v=[^'"]*)?(['"])/g, `$1$2?v=${STAMP}$4`)
    .replace(/(import\s*['"])(\.\.?\/[^'"?]+\.js)(\?v=[^'"]*)?(['"])/g, `$1$2?v=${STAMP}$4`);
  if (out !== src) fs.writeFileSync(fp, out);
}
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const write = (p, s) => { fs.mkdirSync(path.dirname(path.join(root, p)), {recursive: true}); fs.writeFileSync(path.join(root, p), s); };
const plan = JSON.parse(read('content/plan-4bhk.json'));
const ids = fs.readdirSync(path.join(root, 'content')).filter(f => f.endsWith('.json') && !f.startsWith('plan-')).map(f => f.replace('.json', ''));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ORD = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

function planSvg(c) {
  const rooms = plan.rooms.map(([id, name, x0, z0, x1, z1]) => {
    const open = (c.rooms || []).find(r => r[0] === id);
    const cls = 'r' + (open ? ' go' : '');
    const big = (x1 - x0) > 2.6 && (z1 - z0) > 2.4;
    const ft = v => Math.round(v * 3.2808);
    return `<rect class="${cls}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}"${open ? ` data-r="${id}" tabindex="0" role="button" aria-label="${esc(name)}"` : ''}/>` +
      (big ? `<text x="${(x0 + x1) / 2}" y="${(z0 + z1) / 2 + .2}">${esc(name)}</text><text class="s" x="${(x0 + x1) / 2}" y="${(z0 + z1) / 2 + .85}">${ft(x1 - x0)} x ${ft(z1 - z0)} ft</text>` : '');
  }).join('');
  return `<svg id="fp" viewBox="-.3 -.3 ${plan.w + .6} ${plan.d + .6}" role="group" aria-label="Plan of the flat">${rooms}</svg>`;
}

function plotPlan(c) {
  const [W, D] = c.layout.size, x0 = -W / 2, z0 = -D / 2;
  const rects = c.plots.map(p => `<rect class="p" data-n="${p.n}" data-a="${p.a}" data-f="${p.face}" data-rd="${p.rd}" x="${p.r[0]}" y="${p.r[1]}" width="${p.r[2] - p.r[0]}" height="${p.r[3] - p.r[1]}" tabindex="0" role="button" aria-label="Plot ${p.n}"/>`).join('');
  const roads = c.layout.roads.map(([ax, az, bx, bz, wd]) => {
    const len = Math.hypot(bx - ax, bz - az) + wd, ang = Math.atan2(bx - ax, bz - az);
    return `<rect class="rd" x="${(ax + bx) / 2 - wd / 2}" y="${Math.min(az, bz) - wd / 2}" width="${wd}" height="${Math.abs(bz - az) + wd}" transform="rotate(${-ang * 180 / Math.PI} ${(ax + bx) / 2} ${(az + bz) / 2})" opacity=".0"/>`;
  }).join('');
  return `<svg id="fp" viewBox="${x0 - 2} ${z0 - 2} ${W + 4} ${D + 4}" role="group" aria-label="Plot layout" style="background:#f6f1e7">${roads}${rects}</svg>`;
}
function plotJs(c) {
  return `const BL = ${JSON.stringify([...new Set(c.plots.map(p => p.b))])};
let bl = 'All';
const blEl = $('bl');
function drawBlocks(){ blEl.replaceChildren(...['All', ...BL].map(k => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k === 'All' ? 'All blocks' : 'Block ' + k; b.setAttribute('aria-pressed', k === bl); b.onclick = () => { bl = k; drawBlocks(); paint(); }; return b; })); }
function paint(){ document.querySelectorAll('#fp .p').forEach(e => { const on = bl === 'All' || e.dataset.n.startsWith(bl + '-'); e.style.opacity = on ? 1 : .18; e.style.pointerEvents = on ? 'auto' : 'none'; }); }
function pick(e){ const n = e.dataset.n; document.querySelectorAll('#fp .p.on').forEach(x => x.classList.remove('on')); e.classList.add('on');
  $('c-k').textContent = 'Plot ' + n; $('c-n').textContent = e.dataset.a + ' sq yd'; $('c-a').textContent = e.dataset.f + ' facing, on the ' + e.dataset.rd + ' ft road. ' + Math.round(e.dataset.a * 9).toLocaleString('en-IN') + ' sq ft.';
  $('c-go').setAttribute('href', T + '#plot-' + n); }
document.querySelectorAll('#fp .p').forEach(e => { e.onclick = () => pick(e); e.onkeydown = q => { if (q.key === 'Enter' || q.key === ' ') { q.preventDefault(); pick(e); } }; });
drawBlocks(); paint();`;
}
function landing(c) {
  const img = n => `../assets/img/${c.id}/${n}.webp`;
  const nav = (c.nav || []).map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join('');
  const facts = (c.facts || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const chips = c.chips.map(([h, t]) => `<a href="3d/index.html#${h}" data-3d>${esc(t)}</a>`).join('');
  const township = c.kind === 'township';
  const plotSvg = township ? plotPlan(c) : '';
  const rooms = c.rooms.map(([id, name, note]) => `<a href="3d/index.html#floor-9/${id}" data-3d><img src="${img(id)}" alt="${esc(name)} in the 3D model" width="900" height="600" loading="lazy"><b>${esc(name)}</b><span>${esc(note)}</span></a>`).join('');
  const grounds = c.grounds.map(([id, name, note], i) => `<figure${i % 4 === 0 || i === c.grounds.length - 1 ? ' class="wide"' : ''}><a href="3d/index.html#${id}" data-3d><img src="${img(id)}" alt="${esc(name)} in the 3D model" loading="lazy"><figcaption><b>${esc(name)}</b>${esc(note)}</figcaption></a></figure>`).join('');
  const endDl = (c.endFacts || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(c.name)}: ${esc(c.tagline || c.lead.slice(0, 70))}</title>
<meta name="description" content="${esc(c.lead)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0e3234">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(c.name)}">
<meta property="og:description" content="${esc(c.lead)}">
<meta property="og:image" content="${img('hero')}">
<link rel="icon" href="../assets/brand/logo-mark.svg">
<link rel="preload" as="image" href="${img('hero')}" media="(min-width:901px)"><link rel="preload" as="image" href="${img('hero-tall')}" media="(max-width:900px)">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&family=Mukta:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="../assets/landing.css">
</head>
<body>
<header id="nav"><div class="in"><a class="logo" href="#hero"><img src="../assets/brand/logo-mark.svg" alt="">${esc(c.name)}</a><span class="lnk">${nav}</span><a class="btn" href="3d/index.html" data-3d>View in 3D</a></div></header>
<section id="hero"><img class="bg" src="${img('hero')}" alt="${esc(c.name)} in 3D" width="1600" height="900"><div class="in" id="say">
  <h1>${c.headline}</h1><p>${esc(c.lead)}</p>
  <div class="row"><a class="btn" href="3d/index.html" data-3d><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>Start the walkthrough</a><a class="btn line" href="${township ? '#plots' : '#flat'}">${township ? 'See the plots' : 'See the flat'}</a></div>
</div></section>
<dl class="in" id="facts">${facts}</dl>
<section id="live" class="pad"><div class="in"><h2>Take a walk inside</h2><p class="lead">${township ? 'Start at the gate, walk any road and stop at a plot. It runs right here on the page, on a phone or a laptop.' : 'Start outside the building, choose a floor and go in. It runs right here on the page, on a phone or a laptop.'}</p>
  <div id="box"><button class="btn" id="play" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>Start the walkthrough</button><div id="top" hidden><span>${esc(c.name)}</span><button id="big" type="button">Full screen</button><button id="shut" type="button">Close</button></div></div>
  <div id="go"><b>Go straight to</b><div class="chips">${chips}</div></div>
  <div id="how"><p><b>On a laptop</b>Use the arrow keys to walk and drag the mouse to look around.</p><p><b>On a phone</b>Move the round stick to walk and drag anywhere else to look around.</p><p><b>Try this too</b>${township ? 'Take the guided tour, switch to evening, or tap any plot to see its size.' : 'Take the guided tour, switch to night, or tap the TV and the lamps.'}</p></div>
</div></section>
${township ? `<section id="plots" class="pad"><div class="in"><h2>Find your plot</h2><p class="lead">Pick a block, then tap a plot on the plan to see its area, sides and facing. Open it in 3D to stand in front of it.</p>
  <div class="chips" id="bl" role="group" aria-label="Block"></div>
  <div class="two">${plotSvg}<div id="card" aria-live="polite"><div class="t"><p class="k" id="c-k">Plot</p><h3 id="c-n">Choose a plot</h3><p class="a" id="c-a">Tap any plot on the plan.</p><a class="btn" id="c-go" href="3d/index.html#gate" data-3d>Walk to it in 3D</a></div></div></div>
  <p class="note">Sample layout for this demo: plot areas and side lengths are indicative, not a sanctioned layout plan.</p></div></section>` : `<section id="flat" class="pad"><div class="in"><h2>Walk in from the plan</h2><p class="lead">Choose a floor and tap a room. Open it in 3D to stand inside that room, with the view from that height.</p>
  <div id="pickers"><div id="fl" class="chips" role="group" aria-label="Floor"></div></div>
  <div class="two">${planSvg(c)}<div id="card" aria-live="polite"><img id="c-i" src="${img('hall')}" alt=""><div class="t"><p class="k" id="c-k"></p><h3 id="c-n"></h3><p class="a" id="c-a"></p><a class="btn" id="c-go" href="3d/index.html#floor-9/hall" data-3d>Stand in this room</a></div></div></div>
  <p class="note">Room sizes are approximate and measured from the 3D model. Carpet area is shown only when the project supplies a sanctioned figure.</p>
</div></section>`}
${township ? '' : `<section id="rooms" class="pad"><div class="in"><h2>Every room, ready to walk into</h2><p class="lead">Tap a picture and the walkthrough opens in that room on the 9th floor.</p><div id="hl">${rooms}</div></div></section>`}
<section id="built" class="pad"><div class="in"><h2>See it by day and by night</h2><p class="lead">Slide across to see the same view after dark. The walkthrough can switch too, inside the flat and outside.</p>
  <div id="cmp"><img src="${img('day')}" alt="The tower and its grounds by day" loading="lazy"><img class="af" src="${img('eve')}" alt="The same view at night with the lights on" loading="lazy"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6v12l-7-6zM15 6v12l7-6z"/></svg></i><span class="l">Day</span><span class="r">Night</span><input type="range" min="0" max="100" value="50" aria-label="Compare day with night"></div>
</div></section>
<section id="look" class="pad"><div class="in"><h2>On the ground</h2><div class="pics">${grounds}</div>
  <p class="note">All pictures are rendered from our own 3D model. Furniture, cars and planting are shown to give a feel of the place, and are not part of the sale.</p>
</div></section>
<section id="end" class="pad"><div class="in"><div><h2>${esc(c.end[0])}</h2><p>${esc(c.end[1])}</p><div class="row"><a class="btn" href="3d/index.html" data-3d><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>Start the walkthrough</a><a class="btn line" id="wa" hidden>Ask on WhatsApp</a><a class="btn line" id="tel" hidden>Call us</a></div></div>
  <dl>${endDl}</dl></div></section>
<footer><div class="in">${esc(c.name)}. 3D walkthrough by IT Prior Innovations.</div></footer>
<script>{
const PHONE = ${JSON.stringify(c.contact || '')};
const $ = i => document.getElementById(i), wide = matchMedia('(min-width:901px)'), T = '3d/index.html';
if (PHONE) { $('wa').href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent('Hello, I would like to know more about ${esc(c.name)}.'); $('tel').href = 'tel:+' + PHONE; $('wa').hidden = $('tel').hidden = false; }
const bar = () => $('nav').classList.toggle('on', scrollY > 40); addEventListener('scroll', bar, {passive: true}); bar();
$('cmp').querySelector('input').oninput = e => $('cmp').style.setProperty('--v', e.target.value + '%');
const box = $('box'); let frame = null, half = false; const seen = () => document.body.classList.toggle('run', !!frame && half);
new IntersectionObserver(q => { half = q[q.length - 1].intersectionRatio > .5; seen(); }, {threshold: [.45, .55]}).observe(box);
function start(url, full) { frame?.remove(); frame = document.createElement('iframe'); frame.title = '3D walkthrough'; frame.allow = 'fullscreen; screen-wake-lock'; frame.src = url; frame.onload = () => frame?.contentWindow.focus(); box.append(frame); $('play').hidden = true; $('top').hidden = false; if (full) grow(); else { box.scrollIntoView({block: 'center'}); seen(); } }
function grow() { if (box.classList.contains('full')) return; box.classList.add('full'); document.body.style.overflow = 'hidden'; history.pushState({full: 1}, ''); }
function stop() { frame?.remove(); frame = null; box.classList.remove('full'); document.body.style.overflow = ''; $('play').hidden = false; $('top').hidden = true; seen(); }
$('play').onclick = () => start(T, !wide.matches); $('big').onclick = grow; $('shut').onclick = () => box.classList.contains('full') ? history.back() : stop();
addEventListener('popstate', () => { if (box.classList.contains('full')) stop(); });
document.querySelectorAll('[data-3d]').forEach(a => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); start(a.getAttribute('href'), true); }));
const R = ${JSON.stringify(plan.rooms.map(([id, name, x0, z0, x1, z1]) => [id, name, x0, z0, x1, z1]))};
let fl = 9, room = 'hall'; const ft = v => Math.round(v * 3.2808);
function show() { const r = R.find(q => q[0] === room) || R[0]; document.querySelectorAll('#fp .go').forEach(e => e.classList.toggle('on', e.dataset.r === room));
  $('c-i').src = '../assets/img/${c.id}/' + room + '.webp'; $('c-i').alt = r[1]; $('c-k').textContent = ${JSON.stringify(c.floorLabel || 'floor')}.replace('N', fl); $('c-n').textContent = r[1];
  $('c-a').textContent = 'About ' + ft(r[4] - r[2]) + ' x ' + ft(r[5] - r[3]) + ' ft'; $('c-go').setAttribute('href', T + '#floor-' + fl + '/' + room); }
document.querySelectorAll('#fp .go').forEach(e => { e.onclick = () => { room = e.dataset.r; show(); }; e.onkeydown = q => { if (q.key === 'Enter' || q.key === ' ') { q.preventDefault(); room = e.dataset.r; show(); } }; });
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
$('fl').append(...Array.from({length: ${c.tower ? c.tower.floors : 15}}, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.setAttribute('aria-label', ord(i + 1) + ' floor'); b.setAttribute('aria-pressed', i + 1 === fl); b.onclick = () => { fl = i + 1; [...$('fl').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i)); show(); }; return b; }));
${township ? plotJs(c) : 'show();'}
}</script>
</body>
</html>`;
}

const app3d = read('3d/index.html');
const out = [];
for (const id of ids) {
  const c = JSON.parse(read(`content/${id}.json`));
  write(`${id}/index.html`, landing(c));
  write(`${id}/3d/index.html`, app3d
    .replace('href="../assets/app.css"', 'href="../../assets/app.css"')
    .replaceAll('../assets/brand/', '../../assets/brand/')
    .replace('href="../../assets/app.css"', `href="../../assets/app.css?v=${STAMP}"`)
    .replace('src="../engine/app.js"', `src="../../engine/app.js?v=${STAMP}"`)
    .replace('__STAMP__', STAMP)
    .replace('data-c="sai-residency"', `data-c="${id}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(c.name)} in 3D</title>`)
    .replace('id="ltext">Loading', `id="ltext">${esc(c.name)}`)
    .replace(/<header id="intro">[\s\S]*?<\/header>/, `<header id="intro"><h1><img src="../../assets/brand/logo-mark.svg" alt="" width="92" height="100"><span>${esc(c.name.split(' ')[0])}<small>${esc(c.name.split(' ').slice(1).join(' ') || c.kind)}</small></span></h1><p>${esc(c.intro || c.lead)}</p></header>`));
  out.push(c);
  console.log('built', id);
}
// chooser
write('index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>3D property walkthroughs</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="assets/brand/logo-mark.svg">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&family=Mukta:wght@400;600&display=swap">
<link rel="stylesheet" href="assets/landing.css"><style>body{background:#f6f1e7}#list{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:22px;margin:40px auto 80px}.c{background:#fff;border-radius:18px;overflow:hidden;text-decoration:none;color:inherit;box-shadow:0 10px 30px #0a25261a}.c img{aspect-ratio:16/9;object-fit:cover}.c div{padding:18px 20px 22px}.c b{font-family:Marcellus,serif;font-size:23px;font-weight:400}.c p{color:#4f6465;font-size:15px;margin:6px 0 0}header{padding:44px 0 8px}</style></head>
<body><header class="in"><h1 style="font-size:44px">3D walkthroughs</h1><p class="lead">Pick a property. Each one opens a landing page with the walkthrough built in.</p></header>
<div class="in" id="list">${out.map(c => `<a class="c" href="${c.id}/"><img src="assets/img/${c.id}/hero.webp" alt=""><div><b>${esc(c.name)}</b><p>${esc(c.place || '')}</p></div></a>`).join('')}</div></body></html>`);
console.log('built chooser');
