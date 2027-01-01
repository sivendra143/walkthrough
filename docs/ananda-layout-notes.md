# Ananda Nilayam layout sheet: what the drawing actually gives us

Source: `ananda-p2-db5a8594.jpg`, the Cherry Group layout sheet for Ananda Nilayam,
31 acres, VMRDA layout, LP No. 60/2023/1167/VMRDA/DPMS, AP RERA PO2270274493.
Sheet raster: 1870 x 1210 px.

## Measured, not assumed

- Road width: the black 40 ft road bands measure 34 to 36 px across, both the
  existing spine road and the proposed spurs. 12.192 m / 35 px = **0.348 m per px**.
- Depth check: plots printed "60'" deep measure about 52 px, i.e. 18.1 m against a
  printed 18.29 m. Within a pixel. **The vertical scale is consistent with the roads.**
- Width check: plot 130 is printed "29'-9"" wide (9.07 m) and is drawn about 50 px
  wide, i.e. 17.4 m. That is **1.9 times its printed width**.
- The same stretch appears across the sheet: plot rectangles are drawn wide enough
  to hold the number and the dimension text.

## Conclusion

The sheet is **not to a uniform scale**. Its vertical scale matches the printed
dimensions and its horizontal scale does not. So:

1. Plot geometry must come from the printed dimensions, not from measured pixels.
2. The sheet is still authoritative for **topology**: which block sits where, how
   many plots a block holds, which road each block fronts, where the amenity plots,
   the utility plot and the open space sit.
3. Any pixel-derived polygon would overstate every frontage by roughly a factor of two.

## What is legible

- Plot numbers are legible at 3x zoom across the sheet: e.g. 124 to 136 in the
  north-central blocks, 201 to 210 east of them, 241 to 250 in the north-east.
- Printed dimensions are legible per plot: widths of 29'-9", 30', 40'-7", 44'-3",
  and depths of 60', with 30' x 40' appearing in the smaller bands.
- Colour segmentation finds **268 yellow plot rectangles** against 274 numbered
  plots. The difference is plots whose number or dimension text breaks the fill,
  plus edge plots clipped by the sheet border. Every one of those gets marked
  unassigned until it is read, not guessed.
- Amenity plots are a separate fill (pink) and did not come out of the yellow mask:
  Amenity-1 to Amenity-5 sit at the north-west corner, with the utility plot beside
  the central spine road. They need their own pass.

## Next step

Read the printed dimension for every plot block by block, then lay the blocks out
on the road grid at true scale. Report the block table and the unassigned list
before any of it is wired to the 3D view.

## Block table (read from the sheet, 3x crops)

Twenty blocks, 268 saleable plots, numbered 7 to 274 with no gaps. Numbers 1-6 are
not plot numbers: the six non-sale items are Amenity-1 to Amenity-5 and one utility
plot. So 274 = 268 saleable + 6 non-sale, which is the figure in the brochure.

| block | plots | printed widths | depth | fronts |
|---|---|---|---|---|
| 0 | 119-141 (23) | 29'-9", 30', one at 44'-3" | 60' | south, both sides |
| 1 | 234-251 (18) | 40' | 65' | south |
| 2 | 252-267 (16) | 40' | 65' | south |
| 3 | 196-215 (20) | 30', first row 44'-3" and 40'-7" | 60' | south |
| 4 | 268-274 (7) | 30' | 60' | west |
| 5 | 14-20 (7) | 37'-10", 60'-10", 40' | 70' | south (Mortgage Plots) |
| 6 | 70-81 (12) | 30', 75 at 44'-3" | 60' | south |
| 7 | 48-55 (8) | 30', 52 at 38'-7", 53 at 41'-11" | 60' | south |
| 8 | 37-40 (4) | 40', 50' | 60' | south (Mortgage Plots) |
| 9 | 59-62 (4) | 40', 43' | 60' | south; utility strip on the north edge |
| 10 | 7-13, 21-27 (14) | 40' | 70' | north (Mortgage Plots) |
| 11 | 28-36, 41-45 (14) | 30' | 60' | north (Mortgage Plots) |
| 12 | 46, 47, 56, 57 (4) | 40' | 60' | north |
| 13 | 58, 63 (2) | 40', 23'-11" | 60' | north |
| 14 | 64-69, 82-87 (12) + 88-91 (4) | 30'; 88-91 at 67'-3" and 90' | 60'; 88-91 at 95' | north, east |
| 15 | 108-118, 142-152 (22) | 30' | 60' | all four sides |
| 16 | 185-195, 216-226 (22) | 30' | 60' | all four sides |
| 17 | 227-233 (7) | 30', 40' | 60' | north, west; open space east |
| 18 | 92-107, 153-168 (32) | 30' | 60' | north |
| 19 | 169-184 (16) | 30' | 60' | north, west |

Frontage was measured, not assumed: for each block the sheet pixels just outside each
edge were sampled for the 40 ft road fill. Blocks 0-9 front south because they sit
north of the existing spine road; blocks 10-19 front north because they sit south of it.

Block 11 in the drawing has fourteen plots, but the number 32 was broken by the
dimension text in the segmentation. Reading the crop, 32 sits between 33 and 31, which
closes the run to 7-274 with no gaps.

The machine-readable table is `content/ananda/layout.json`.
