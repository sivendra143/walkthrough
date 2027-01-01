#!/bin/bash
cd /workspace/wt
ID=${1:-sai-residency}; OUT=assets/img/$ID; mkdir -p $OUT
S() { # name width height shot
  local d=/tmp/cprof-$1; rm -rf $d
  timeout 90 google-chrome --headless=new --no-sandbox --disable-dev-shm-usage --user-data-dir=$d --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --window-size=$2,$3 --virtual-time-budget=${VTB:-11000} --screenshot=/tmp/shot-$1.png "http://localhost:8899/3d/index.html?shot=$4" >/dev/null 2>&1
  echo "$1 $(stat -c%s /tmp/shot-$1.png 2>/dev/null)"
}
for grp in "hero 1600 900 hero" "hero-tall 780 1040 hero-tall" "day 1600 900 day" "eve 1600 900 eve"; do
  set -- $grp; S $1 $2 $3 $4
done
