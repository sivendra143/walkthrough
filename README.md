# 3D property walkthroughs

Landing page plus a walkable 3D tour for each property. One engine, content per property.

    <property>/index.html        landing page (generated)
    <property>/3d/index.html     the 3D walkthrough
    engine/                      three.js app: tower, flat, township, controls, tour, plan
    content/<property>.json      everything that changes per property
    assets/                      styles, brand, photos rendered from the model
    tools/build.mjs              content -> static pages
    tools/gen-township.mjs       layout spec -> plot records
    tools/shots.sh               renders the photos from the model

Run locally: `python3 -m http.server 8899`, then open `/sai-residency/`.

A fourth property is a content file plus `node tools/build.mjs`. Photos are rendered from the
same model with `?shot=<name>` in the 3D app, so nothing is stock or borrowed.

Room sizes are measured from the model and labelled approximate. No carpet area is shown
unless a sanctioned figure is supplied for the property.
