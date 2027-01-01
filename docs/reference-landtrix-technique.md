# What their bundle actually does

Read from the Landtrix Keshav bundle we pulled on 1 Jan: `k-app.js`, `k-light.js`,
`k-site.js`, `k-facade.js`, `k-grounds.js`, `keshav-apartments-3d.html`. Values are
quoted as they appear in their code. Technique only; none of their assets are used.

## Renderer (`k-app.js`)

- `new THREE.WebGLRenderer({canvas, antialias: !strain, powerPreference: 'high-performance'})`
- `renderer.setPixelRatio(Math.min(devicePixelRatio, PR))`
- `renderer.toneMapping = THREE.AgXToneMapping`  ← AgX, not ACES
- `renderer.toneMappingExposure = 1.2`
- `renderer.shadowMap.enabled = true`
- `renderer.shadowMap.type = touch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap`
- Engine: three 0.170.0 from jsDelivr, same version we use.

Exposure is animated, not fixed: `k-app.js:628`
`want = night ? (openAir ? 2.4 : 1.55) : openAir ? 1.25 : ga === 'park' ? 1.55 : (lamps ? 1.7 : 2.5)`
damped toward the target at 2.2 per second, so day-to-night is a transition, not a cut.

## The light rig (`k-site.js`)

- `scene.fog = new THREE.Fog(0xaeb8bf, 260, 1900)`
- `sun = new THREE.DirectionalLight(0xfff0d6, 6.6)`, positioned along a fixed SUN
  vector times 220 plus the site centre (11, 0, 20), target at the site centre.
- shadow camera: left -95, right 95, top 95, bottom -80, near 20, far 420;
  `mapSize` 4096 on desktop and 2048 on touch; `bias = -.0006`;
  `normalBias = .25`; **`autoUpdate = false` with `needsUpdate = true`** — the
  shadow map is rendered once, not every frame.
- `dome2 = new THREE.HemisphereLight(0xcfe0f5, 0x8f8a74, 2.1)` — sky blue over
  olive ground, and it is doing real work at 2.1.
- Night: `sun.intensity = .5`, `sun.color.set(0x9db4ff)`, `scene.fog.color.set(0x2a2c38)`.

## Outdoors is not PBR

`k-light.js` `outdoor()` returns a `MeshLambertMaterial`, and every outdoor mesh
goes through it: the site, the facade, the grounds, the imported GLBs. Their
outdoor look is diffuse-only plus one strong sun and a strong hemisphere. No
metalness, no environment map, no roughness map outdoors.

## Interiors are baked

`k-light.js` header: interiors get a path-traced bake, stored as either a lightmap
(`lm`) or per-vertex (`vl`), **split into a daylight channel and a lamp channel**
so both can be switched live. Interiors are drawn with `MeshBasicMaterial` plus an
`onBeforeCompile` shader that reads the bake and does no lighting sums of its own.
Specular is faked by sampling a picture of a furnished room (`roomLook`) bent to
the room's bounding box, with a Fresnel term. Glass is `MeshBasicMaterial` with
`opacity = .10 + .62 * fr` outside and `.035 + .42 * fr` inside, reflecting a sky
texture at LOD 2.

That is why their rooms open instantly on a phone: there are no realtime lights
indoors at all.

## Night is emissive geometry, not lights

`k-facade.js`: bronze fins, an LED strip mesh with `emissiveIntensity` .25 by day
and 3.2 at night, instanced bulbs at .6 and 6, and an additive `PlaneGeometry`
beam with a canvas-generated gradient texture at opacity .16 by day and 1 at
night. Wall lights are instanced boxes plus a glow quad plus a beam quad, one
draw call each. No point lights per lamp.

Palette: `ext: 0xcdb592`, `ext_dark: 0x3a2c22`, `ext_stone: 0xf0dcb8`.

## Camera (`k-app.js`)

`new THREE.PerspectiveCamera(50, 1, .08, 4000)`; the field of view is set per mode:
outside 46 desktop and 62 portrait; a place 66 desktop and 78 portrait; the car
watch 58 and 78; interior zoom clamped to 22-84.

## What we change in ours, in order

1. `ACESFilmicToneMapping` to `AgXToneMapping`, exposure 1.2, animated toward a
   target per state instead of jumping.
2. Sun 3.2 to 6.6 in `0xfff0d6`; hemisphere 1.15 to 2.1 in `0xcfe0f5` over
   `0x8f8a74`.
3. Fog `0xaeb8bf, 260, 1900` for day; `0x2a2c38` at night.
4. Shadow `normalBias` .05 to .25, `bias` -.0006, and `autoUpdate = false` with a
   manual `needsUpdate` when the sun moves. That is a large performance win on a
   phone.
5. Outdoors to `MeshLambertMaterial` where we do not need PBR.
6. Night lamps as emissive geometry with additive beams, not point lights.
7. Camera fields of view per mode, 46 desktop and 62 portrait outside.
