
## People and animation

The three avatars are in `models/people/`. They ship in their static source pose, which is a T-pose; do not put one in a scene that way. Two Rocketbox clips are in `models/animations/` and both are ready to use:

```js
import { mountAvatar, playClip } from '/assets/library/tools/attach-animation.js';

const avatar = await loader.loadAsync('/assets/library/models/people/Female_Adult_01.glb');
const walk = await loader.loadAsync('/assets/library/models/animations/walk.glb');

const holder = mountAvatar(avatar.scene, { facing: Math.PI, position: [1.2, 0, -0.8] });
scene.add(holder);

const { mixer } = playClip(avatar.scene, walk.animations[0]);
// render loop
mixer.update(delta);
```

`attach-animation.js` carries the three steps that make it work and the reason for each. Skipping any one of them gives you a person lying on the floor.

The clips are not Draco or Meshopt compressed, on purpose: animation-only files gain little and every decoder a page has to load is a thing that can fail.

## Choosing between the 1k and 2k sets

- Phone, tablet, or any scene with a walkthrough running: 1k.
- Desktop, 2k, but only for surfaces the camera gets close to: the floor, a counter top, a wall within about two metres.
- Anything past ten metres, and every outdoor surface: 1k. The 2k file is four times the pixels and nobody can see them.
- Budget: one 1k set is about 2.5 to 3 MB, so three sets is roughly 9 MB, which is the practical ceiling for a phone scene. Adding a fourth buys less than the loading time it costs.
- Both sizes use the same map names, so switching is a string change, not a code change.

## Choosing an HDRI

| file | light | use it for |
| --- | --- | --- |
| `kloppenheim_06_puresky` | clear midday sky, hard sun | default for exteriors and bright interiors |
| `venice_sunset` | golden hour, warm low sun | hero exterior shots, evening mood |
| `autumn_field_puresky` | overcast, soft and flat | interiors where a hard sun would fight the lighting |
| `spruit_sunrise` | early morning, warm with haze | establishing shots, quiet mood |
| `dikhololo_night` | night sky | night mode, with the interior lights on |

- One HDRI per scene, as `scene.environment`. Do not stack two.
- Day/night toggle: swap `kloppenheim_06_puresky` for `dikhololo_night` and raise the interior lights.
- `environmentIntensity` around 0.6 reads right inside a room; about 1.0 outside, where the sky is the light.
- With `ACESFilmicToneMapping`, exposure lands around 1.0 to 1.2 indoors.

## Kitchen

`models/kitchen/kitchen-run-3.6m.glb` is a complete kitchen run built for this library, because the free furniture sets have no cabinetry.

- 3.6 m wide, 0.6 m deep, worktop at 0.92 m, wall units to 2.26 m. Origin at the centre of the run, on the floor, against a wall at z = 0, facing +z.
- Base carcass and plinth, six door fronts with drawer fronts and bar handles, marble worktop cut around an undermount sink, tiled splashback, four-burner induction hob, chimney hood, two wall units.
- 1.02 MB, Draco geometry, WebP textures at 1024 px, all from the same ambientCG sets as the rest of the library (Wood099 fronts, Marble012 worktop, Tiles141 splashback, Metal064 sink and handles, PaintedPlaster017 wall units).
- It is one run. For a different length, place two and hide the end panel, or scale X and accept the door widths.

## Car

`models/cars/hatchback.glb` is a small hatchback, built here, because no free car model exists that downloads without an account under a licence I could verify.

- 3.84 x 1.735 x 1.5 m, wheelbase 2.45 m, wheel radius 0.315 m: the dimensions of a Maruti Swift, so it sits correctly beside kerbs and parking bays.
- Clearcoat metallic paint (recolourable: it is a single material called `paint`), dark glass, rubber tyres, alloy rims, chrome handles, bumper trim, head and tail lights. About 380 KB, Draco, no textures.
- **Read this before using it close up.** It reads correctly at 10 metres and beyond, in a parking row or on a road: silhouette, glass band, wheels and shadow all land. It does not hold up in a hero close-up, because the sides are one lofted surface and the windscreen and rear glass are painted with the body rather than cut into it. Use it as a background prop, not as the subject of a shot.
- The honest alternative, if a close car shot is ever needed: a properly modelled car with a verified licence, which means either the Sketchfab account she has ruled out, or a paid model.
