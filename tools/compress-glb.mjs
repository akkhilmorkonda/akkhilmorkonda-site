// Compresses the CAD models in public/models with meshopt (positions quantized to 16 bits, well under
// 0.01 mm on these parts). Run after cad-to-glb.py or hand-to-glb.py. The site decodes them with
// MeshoptDecoder (src/scripts/three-lib.js). Dev tool only, so its packages are not in package.json:
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   node tools/compress-glb.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { reorder, quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';

const [,, dir = 'public/models', out = dir] = process.argv;
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  const src = path.join(dir, f), before = fs.statSync(src).size, doc = await io.read(src);
  if (doc.getRoot().listExtensionsUsed().some(e => e.extensionName === 'EXT_meshopt_compression')) { console.log(f, 'already compressed, skipped'); continue; }
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 16 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  fs.mkdirSync(out, { recursive: true });
  await io.write(path.join(out, f), doc);
  console.log(f, (before / 1024).toFixed(0), 'KB to', (fs.statSync(path.join(out, f)).size / 1024).toFixed(0), 'KB');
}
