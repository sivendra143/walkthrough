#!/bin/bash
GT=/workspace/nodetools/node_modules/.bin/gltf-transform
mkdir -p out/abo out/polyhaven
for f in raw/abo/*.glb; do
  b=$(basename "$f" .glb); [ "$b" = "_test" ] && continue
  o="out/abo/$b.glb"; [ -f "$o" ] && continue
  $GT optimize "$f" "$o" --compress draco --texture-compress webp --texture-size 1024 --simplify-ratio 0.6 --simplify-error 0.002 >/dev/null 2>&1 && echo "abo $b ok $(du -h $o | cut -f1)" || echo "abo $b FAIL"
done
for d in raw/polyhaven/*/; do
  n=$(basename "$d"); [ "$n" = "hdri" ] && continue
  src=$(ls "$d"*.gltf 2>/dev/null | head -1); [ -z "$src" ] && continue
  o="out/polyhaven/$n.glb"; [ -f "$o" ] && continue
  $GT optimize "$src" "$o" --compress draco --texture-compress webp --texture-size 1024 >/dev/null 2>&1 && echo "ph $n ok $(du -h $o | cut -f1)" || echo "ph $n FAIL"
done
