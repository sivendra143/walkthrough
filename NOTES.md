# 3D property walkthroughs (build state)

## What this is
Our own product, matching the three Landtrix references (one tower + two plotted townships) in structure,
interaction and feel. Own repository, GitHub Pages, own images rendered from our own 3D model.

## Layout
- engine/kit.js      materials, canvas textures, Batch merger, props (tree, car, bench, lamp, railing)
- engine/core.js     App: renderer, orbit/first-person modes, controls, picking, A* walk, tour, plan canvas,
                     hash routing, photo mode (?shot=NAME), night
- engine/flat.js     4 BHK plan (ROOMS/DOORS/WINDOWS), wall builder with openings, collision grid
- engine/furnish.js  furniture per room, ceiling lights, point lights
- engine/site.js     grounds: wall, gate, parking, pool, clubhouse, kids, court, garden, distant city
- engine/tower.js    tower shell, lobby, places, collision, pathTo, plan, tour, night lamps, world API
- engine/township.js NOT BUILT YET (throws)
- 3d/index.html      3D app template (dev copy at /3d/index.html, data-c="sai-residency")
- assets/app.css, assets/landing.css
- tools/build.mjs    static builder: content/*.json -> <id>/index.html + <id>/3d/index.html + chooser
- tools/shots.sh     renders landing photos from the model into assets/img/<id>/*.webp
- content/sai-residency.json  tower property (facts, rooms, grounds, shots)
- content/plan-4bhk.json      plan rooms for the landing SVG (generated from flat.js ROOMS)

## Run locally
cd /workspace/wt && python3 -m http.server 8899
/3d/index.html?shot=hero   (photo mode, UI hidden)
/sai-residency/            (landing page)

## Rendering photos (headless, slow ~35 s each)
timeout 110 bash /tmp/one.sh hall master kitchen      (one.sh takes shot names, 900x600)
hero/hero-tall/day/eve need their own sizes: 1600x900, 780x1040, 1600x900, 1600x900
Then: python3 - <<'PY' ... PIL convert /tmp/shot-*.png -> assets/img/<id>/<name>.webp
Then: node tools/build.mjs

## Open work
1. Re-render hero, hero-tall, day, eve with the new cameras; re-render rooms (hall/master/kitchen were
   captured before the ROOM_SPOT change).
2. Township engine (plots, roads, find-a-plot, home ideas, sun) + two township content files.
3. Landing page for townships (plot picker instead of room plan).
4. Visual polish: tower facade detail, parking canopy, clubhouse, interior lighting/shadows.
5. Publish: repo under sivendra143, Pages on, deploy key for git push, verify live URL on phone.

## Decisions taken (reported to main)
- One continuous visit crossing floors via the lift; one layout template per flat type with per-floor overrides.
- Floor-plan source: client's sanctioned drawing; otherwise the plan is labelled indicative.
- Buyer-facing area: carpet area (RERA s.2(k)) only, from sanctioned documents; otherwise no number.
- Own demo properties, not the reference company's real projects (their names/addresses/RERA numbers).

## State as of 2 Jan 00:05 (local only, NOT pushed past 3571c9c)
Live site she is looking at: commit 3571c9c (facade pass). Do not push to main until main says she has responded.
Unpushed local work:
- road lightened (asphalt color 0xc2c5c9), lane dashes thinned to 2.4x0.14
- gate leaves rebuilt as top/bottom rail + 13 vertical bars per leaf
- near-ring neighbours: balcony slabs + rails per floor, varied parapet heights, stair head, water tanks
- content/sai-residency.json shots: `gate` [46,9,98]->[27,3.4,75] fov52, `car` [37,4.2,68]->[26.8,1.0,75.5] fov46, hero [78,40,132]->[29,28,38] fov50
Open issue: hatchback GLB (assets/models/hatchback.glb, 22 KB) is placed at (27.2,0,74.2) in engine/site.js but does not render. Check node scale / bounding box before moving it.
Next: neighbours done; then the car; then interiors (ask main for the 53-stop walk order + floor-plan model).

## 2 Jan 00:32 — interior clay pass, local only (live site still 1cf267f)
- docs/method-archviz.md: studio order + buyer's four questions + unit-record fields + generic record types (flat/plot/hotel room).
- docs/views-sai-residency.md: the 12 named views with purpose and reference. Drawing room has NO exterior window (borrowed light via hall/balcony) — shoot it as such.
- Clay mode: ?shot=<name> with "clay":true in the shot. applyClay() in core.js replaces materials with grey (keeps transparent glazing), white background, one sun + hemi + small ambient. frame() skips its light overrides when this.clay.
- Clay cameras (floor 9, eye 1.58, level, fov 40 vertical ≈ 65 horizontal): v6-hall, v7-master, v8-drawing, clay-a..d in content/sai-residency.json. OX=20, OZ=26, flatY=32.6.
- Renders: ~55-75 s each at 1600x900; use timeout 95 and virtual-time-budget 45000 or chrome gets killed before the frame.
Next: finish clay for views 6/9/10/11, then the three exterior fixes in main's order (vary neighbours, ground texture + real tree canopy, aerial perspective), then phone interaction test, then materials/lighting for the chosen views.
