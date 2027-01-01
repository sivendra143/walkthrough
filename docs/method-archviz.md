# How we build a walkthrough, and why in this order

This is the method we follow on every property. It is the order architectural
visualisation studios work in, not the order a game scene gets built in, and the
order is the whole point: each step decides what the next one is allowed to spend
time on.

## 0. Start from the plan, in metres

Every dimension comes from a drawing, never from a guess. Walls have a real
thickness (230 mm external, 115 mm internal), doors a real clear width (900 mm,
750 mm to a bath), ceilings a real height (3.0 m to the slab, 2.7 m clear).
Room sizes are the fastest way to look fake, because the eye knows a bedroom
when it sees one. If no sanctioned drawing exists, the plan is labelled
indicative and no area is quoted as fact.

## 1. Camera first

Composition is decided before materials or lights, because both are chosen for
what the camera sees and work done outside the frame is wasted. The conventions:

- Exterior: 24-50 mm equivalent, camera 1.6 m above grade, subject off centre.
- Interior: eye height 1.75 m, 60-70 degrees horizontal field, one room leading
  into the next so the plan reads without a diagram.
- Nothing at a drone angle, nothing wider than a phone lens.

## 2. Clay pass: three to five candidates, keep two or three

Render the chosen cameras in grey clay: no materials, no props, one flat light.
At this stage we are judging only whether the space reads, whether the eye has
somewhere to go, and whether the frame is balanced. Most of the final quality is
decided here, and it is cheap to change. A weak composition is not rescued by
good rendering later.

## 3. Light before materials

One sun, one sky, and almost nothing else. Real darkness on the shaded side,
physical exposure rather than a lifted image, interior lit through the windows by
sun and sky before a single lamp is added. Judged on the clay pass, so that a
lighting mistake is not mistaken for a material mistake.

## 4. Materials, roughness and scale before colour

Roughness is what light actually reveals, so it is set first: the floor, the
feature wall, the glass, in that order of attention. Colour comes after. Every
material carries wear: plaster patches, concrete staining at the base, grout that
is not perfectly even, board-to-board variation in wood, dulled metal. Ambient
occlusion and a subtle dirt layer buy more realism than more polygons.

## 5. Inhabited detail

Books, towels, plants, rugs, crockery, curtains, a chair pulled out. Small objects
at true scale are what make a room read as somewhere a person lives rather than a
showroom. Detail is placed where the chosen cameras see it, not spread evenly.

## 6. The last five percent

Rounded edges on the geometry that catches light, micro-roughness on every
surface, restrained depth of field, and a little haze with distance.

## 7. One scene, several lights

Day, morning and night are the same geometry and materials under different light,
switched at runtime without a reload. Night is few warm lights against real
darkness, never an evenly dimmed day.

## The discipline

Prep only what the camera sees. A corner no chosen shot shows does not get
polished. That is how a property gets finished rather than half-finished
everywhere, and it is the difference between a demo and a product.

## Where this ends up (not built yet)

The standard above is the sales tool a Dubai developer ships, and the difference
is that the model is the product rather than an illustration of it:

- Every unit in the building is live. A buyer picks a flat and the facade lights
  that unit, with its price, size, bedrooms and parking, and can reach the sales
  team from it in two steps.
- You step inside that unit, not a generic show flat: its own rooms, gallery and
  spec.
- Day to night, every side, in a browser, with no app and no appointment.
- An assistant inside the model that answers questions about a unit while the
  buyer is standing in it.

Nothing here is built yet. It is recorded so that tonight's work does not close
a door on it: units need to be addressable, the model needs to know which flat is
which, and the camera system has to be able to stand inside any of them.

## The unit layer (recorded, not built)

A buyer in the first thirty seconds judges four things, in this order:

1. Is this flat real and available?
2. What does it cost, all in?
3. Is there a specific flat I can get at that price?
4. What will I look out on?

A page that answers those four beats a beautiful walkthrough that cannot.

A unit record needs: a named owner for price and availability and how often it is
refreshed; a single itemised total, not a headline price; carpet and balcony area
shown separately; that exact unit's plan and its facing; and a sales or site-visit
action that carries the unit ID. If availability cannot be maintained, the page
says it is a brochure rather than implying live inventory. Implying live
availability we do not have is the one thing that gets a developer into trouble.

The unit layer is one model serving both the sales page and the walkthrough: the
floor picker shows each floor's flats with status, clicking one opens that flat's
record with size, balcony, facing and price, and the same click walks the buyer
into that flat's own interior rather than a generic show flat. Day and night only
where it tells the buyer something about that flat. Assistant last. No cinematic
extras, no passport collection, no paid reservations.

## The address is the spine (added 2 Jan 2027)

Every property, floor, unit, room and plot gets a stable address that opens the
right view, the right highlight and the right details, and a 2D plan when the 3D
cannot load. This comes before everything else, because a walkthrough whose links
do not open the right place is a picture, not a product: the thing a salesperson
actually needs is one link that opens flat 8B's master bedroom for a buyer.

The reference sites get this partly wrong. Their floor and place links work; a
cold link into a room lands at the flat entrance, because the router reads the
hash before the scene exists and never re-reads it. Ours reads the hash at boot,
after the world is built, so a room link resolves on a cold load. Keep it that
way: the router runs last, and it accepts a path as well as a hash.

The scheme, one shape for every record:

| record | address |
|---|---|
| property | `/sai-residency/` |
| floor | `#floor-8` |
| unit | `#floor-8/unit-b` |
| room in a unit | `#floor-8/unit-b/master` |
| place on the grounds | `#place/pool` |
| panel | `#lift`, `#places`, `#help` |
| plot | `/ananda-nilayam/#plot-134` |
| block | `/ananda-nilayam/#block-3` |

Rules that make it hold:

- The address names the record, never the camera. A camera is a consequence of
  the record, so re-composing a shot never breaks a link.
- Every record has an address before it has a picture. Plots and units are
  addressed the same way from the day they are entered, so the sales page, the
  plan and the walkthrough all open the same thing.
- An address that cannot render falls back to the 2D plan with the record
  selected, and says the 3D did not load. A dead link is worse than a plan.
- The address is stable across content changes: adding a flat or a plot never
  renumbers an existing one.

## Geometry and status are separate files (added 2 Jan 2027)

The Vigyan Nagar tour keeps the plot geometry fixed and draws availability as an
overlay whose counts are computed from it. Copy that split:

- `content/<project>/layout.json` and `layout-geo.json` are geometry. They change
  only when the drawing changes.
- `content/<project>/status.json` is sold, held, open, and when it was last
  confirmed. It changes without touching geometry, and it carries the date and
  the named owner of that confirmation.

A count shown on a page is then derived from the overlay and is never independent
proof of stock. No number is presented as verified unless it comes from the
owner, and a page that cannot maintain the overlay says it is a brochure.

## Build order, and where to stop (added 2 Jan 2027)

1. Addresses, plans and cards.
2. One shared viewer: one engine, one plan renderer, one link router, one tour
   player, with per-property geometry, room and plot definitions, status, route
   stops and lighting presets. A separate bundle per property is a deployment
   choice, not a reason to fork the source.
3. A short guided route, then the interior quality pass.

Stop there unless buyer testing asks for more. Not built: drivable cars, VR,
custom geometry formats, or a fork per property.

## Close range: what the eye catches (added 2 Jan 2027)

The aerial view is forgiving and ground level is not. Distance hides flat colour,
and every place a buyer can stand is close range, so a material that survives the
aerial view can still be wrong where a person stands.

- **A translucent surface is only as good as what is behind it.** The pool read
  as milk because the basin under it was a pale blue-white, not because the
  surface was wrong. Fix the thing behind the glass before tuning the glass. The
  same rule governs the window: a pale wall behind a tinted pane reads as fog.
- **Texture scale is the tell.** Take the real dimension from the plan or the
  model and write metres-per-tile into the material. Measure what the photo
  actually covers by counting stones or boards across it; the deck was repeating
  one tile every 2.7 m because nobody did. A paver that is 220 mm and one that is
  100 mm are different buildings.
- **Pattern beats scale once the scale is right.** A random cobble field is not a
  bond. If the plan says a running bond, the texture needs courses.
- **A wall and its coping in one tone read as one object.** Split the finish and
  put a shadow line under the nosing.
- **A planter is soil, rim and planting, not a green box.** Same for any prop
  that only exists as a colour.
