# The interior bake: what it is, and how to run it

The reference build lights its rooms with a path-traced bake, shipped as an unlit material.
We cannot use their bake, so we produce our own with our own baker, and ship it the same way:
light is traced once, offline, written as vertex colour, and drawn on an unlit material.

## Command

    node tools/bake.mjs <room.json> --res 0.4 --samples 512 --out <name>

Writes two files:

- `bakes/<name>/<room>.raw.json` — the raw bake. Light only, no grading. This is the thing to
  sharpen or re-bake if a reveal reads wrong.
- `bakes/<name>/<room>.ship.json` — the graded bake that ships. Exposure and tint only, so a
  re-grade never needs a re-bake and a re-bake never needs a geometry change.

Both are build artefacts: change a wall, run the command again, commit the new bake.

## What the baker does

1. The room is a box with one or more window openings, defined in the room JSON.
2. Each surface is subdivided at `--res` metres and every vertex gets an inward normal.
3. Sky: for each vertex, `--samples` cosine-weighted rays are cast. A ray that leaves through a
   window carries sky radiance; a ray that hits a wall carries a dim inter-reflection term scaled
   by the room's albedo. That is one bounce, not a full solution.
4. Sun: one explicit shadow ray per vertex toward the sun. It counts only if it leaves through a
   window, and it is weighted by the cosine at the surface. This is what puts the sun patch on the
   floor and throws the gradient up the opposite wall.
5. Colours are written as linear radiance; the material keeps its own colour, so a wall can change
   paint without a re-bake.

## What it cannot do

- No sharp shadow edges. A per-vertex bake interpolates across the vertex grid, so a door reveal or
  a window jamb is soft. The fix, if it reads wrong rather than soft, is to subdivide around the
  reveals only rather than everywhere.
- One bounce. Inter-reflection is a constant term, not a solved transport, so a room with a very
  bright floor will not glow the way a path-traced one does.
- No specular. Glossy floors and glass are handled by one real light per room plus the room-look
  trick borrowed from the reference: a photograph of a furnished room bent to the room's box with a
  Fresnel term.

## Openings, reveals and frames

Each room JSON carries its real openings, taken from `WINDOWS` and the balcony `DOORS` in
`engine/flat.js`, clipped to that room's own wall span. Each opening also gets occluders:
the reveal jambs and head at the flat's 0.23 m wall depth, plus 0.06 m frame bars just
inside the opening. Without them a sun patch is a bare rectangle; with them the patch edge
lands on the frame, which is the only way the patch reads as light through a window.

## The constants, and why

Inter-reflection falloff is `1 / (1 + 0.03 * distance_to_opening)` and the bounce term is
`albedo * 1.10`. Those two numbers were set by measuring the ceiling ratio across all eight
rooms and moving them until the rooms sat in the 1.2 to 1.4 band that a real bounce gives:

| room | ceiling ratio |
|---|---|
| master | 1.24 |
| hall | 1.27 |
| drawing | 1.24 |
| kitchen | 1.20 |
| bed2 | 1.25 |
| bed3 | 1.23 |
| dining | 1.21 |
| balcony | 1.32 |

Earlier sweeps are recorded in the repo history: at bounce 0.45 and falloff 0.18 the rooms
read 2.6 to 3.0, which is a spotlight, and at bounce 0.90 and falloff 0.05 they read 1.36 to
1.61, which is still too strong at the far corner.

## A correction worth keeping

The first run of this baker reported a ceiling ratio of 1.63 on the test room. That number
was wrong. The vertex loop wrote positions with `p[f.u] = u` on a plain array, which sets a
property called `u` rather than an index, so every vertex of a face collapsed to one point.
The geometry was degenerate and the gradient was an artefact. The fix is an axis-to-index
map. Any ratio reported before that fix should be ignored.

## The test from the brief

"The ceiling near a window is slightly brighter than the ceiling in the far corner."

On the test room (4.6 x 3.0 x 3.4 m, one window 2.6 m wide, 0.9 to 2.3 m), the bake reports
ceiling minimum 0.0758 and maximum 0.0891, a ratio of 1.18. It passes, and it is slight, exactly
as the brief describes. The stronger gradients are on the floor and the wall facing the window,
which is where a viewer reads the light.
