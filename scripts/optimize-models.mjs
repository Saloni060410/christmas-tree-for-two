// Turns the raw Blender exports in public/models/*.raw.glb into small web-ready .glb files.
//   npm run models
// Steps: drop unused data, weld, remove heavy maps the cartoon look does not need, compress textures to
// WebP, and compress geometry with meshopt (decoded in the browser by drei's useGLTF).
import { readdirSync, statSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, weld, textureCompress, meshopt, resample } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'

const dir = new URL('../public/models/', import.meta.url).pathname
const TEXTURE_SIZE = { room: 2048, 'foot-gifts': 1024, 'foot-train': 1024, 'foot-cottage': 1024 }

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

for (const file of readdirSync(dir).filter((f) => f.endsWith('.raw.glb'))) {
  const name = file.replace('.raw.glb', '')
  const doc = await io.read(join(dir, file))

  // The room ships 4K normal and roughness maps. Flat colour plus constant roughness looks the same
  // at this distance and saves about 12 MB.
  if (name === 'room') {
    for (const m of doc.getRoot().listMaterials()) {
      m.setNormalTexture(null).setMetallicRoughnessTexture(null).setRoughnessFactor(0.85).setMetallicFactor(0)
    }
  }

  const size = TEXTURE_SIZE[name] ?? 512
  await doc.transform(
    dedup(),
    weld(),
    resample(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 88 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  )
  const out = join(dir, `${name}.glb`)
  await io.write(out, doc)
  console.log(`${name}.glb  ${(statSync(out).size / 1024).toFixed(0)} KB  (raw ${(statSync(join(dir, file)).size / 1024).toFixed(0)} KB)`)
}
