import { NodeIO } from '/workspace/nodetools/node_modules/@gltf-transform/core/dist/index.js';
import fs from 'node:fs';
import path from 'node:path';
const [ , , inp, outp, texdir ] = process.argv;
const files = fs.readdirSync(texdir).filter(f => f.endsWith('.jpg'));
const io = new NodeIO();
const doc = await io.read(inp);
const cache = {};
const tex = (p) => cache[p] || (cache[p] = doc.createTexture(path.basename(p)).setImage(fs.readFileSync(p)).setMimeType('image/jpeg'));
function find(matName, kind) {
  const n = matName.toLowerCase();
  const parts = ['body','head','hair','eye','lashes'].filter(p => n.includes(p));
  const pool = files.filter(f => f.endsWith(kind + '.jpg'));
  let hit = pool.find(f => parts.some(p => f.toLowerCase().includes(p)));
  if (!hit) hit = pool.find(f => f.toLowerCase().includes('body')) || pool[0];
  return hit ? path.join(texdir, hit) : null;
}
for (const mat of doc.getRoot().listMaterials()) {
  const n = mat.getName() || 'mat';
  const c = find(n, 'color'), nm = find(n, 'normal');
  if (c) mat.setBaseColorTexture(tex(c));
  if (nm) mat.setNormalTexture(tex(nm));
  mat.setMetallicFactor(0);
  mat.setRoughnessFactor(/hair|opacity/i.test(n) ? 0.5 : 0.68);
  if (/opacity|hair|lashes/i.test(n)) mat.setAlphaMode('BLEND');
  console.log(n, '->', c && path.basename(c), nm && path.basename(nm));
}
await io.write(outp, doc);
console.log('wrote', outp);
