// builds plots for a township content file from a block spec
import fs from 'node:fs';
const [,, id] = process.argv;
const spec = JSON.parse(fs.readFileSync(`content/${id}.json`, 'utf8'));
const L = spec.layout;
const plots = [];
let n = 0;
const blocks = L.blocks;
for (const bl of blocks) {
  const [x0, z0, x1, z1] = bl.r;
  const pw = bl.plot[0], pd = bl.plot[1], gap = 1, rowGap = 1, roadAfter = bl.roadAfter || 2, roadW = bl.roadW || 7;
  let row = 0, z = z0, idx = 0;
  while (z + pd <= z1 + .01) {
    let col = 0;
    for (let x = x0; x + pw <= x1 + .01; x += pw + gap) {
      idx++;
      const area = (pw * pd) * 1.196; // m2 -> sq yd
      plots.push({n: `${bl.id}-${idx}`, b: bl.id, a: +area.toFixed(1), r: [x, z, x + pw, z + pd],
        face: (idx % 2 ? 'East' : 'West'), rd: bl.rd || 40, st: (idx % 7 === 0 ? 'sold' : 'open'),
        s: [['Front', +(pw).toFixed(1)], ['Back', +(pw).toFixed(1)], ['Left', +(pd).toFixed(1)], ['Right', +(pd).toFixed(1)]]});
      col++;
    }
    row++; z += pd + rowGap;
    if (row % roadAfter === 0) z += roadW;
    n += col;
  }
}
spec.plots = plots;
fs.writeFileSync(`content/${id}.json`, JSON.stringify(spec, null, 1));
console.log(id, plots.length, 'plots');
