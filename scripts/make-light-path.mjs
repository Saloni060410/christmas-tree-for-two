// Lays a string of lights in a spiral over the tree and writes src/lib/lightPath.generated.json.
//   node scripts/make-light-path.mjs
// For every step up the spiral a ray is fired at the trunk from outside, and the string is placed where
// it first meets the foliage. So the lights rest on the branches whatever the shape of the tree.
import { writeFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'

const TURNS = 6
const Y_START = 1.7
const Y_END = 6.9
const STEPS = 420 // points along the spiral
const SPACING = 0.34 // distance between bulbs along the string
const LIFT = 0.05 // sits just proud of the foliage
const START_RADIUS = 4.5 // rays start this far from the trunk

await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(new URL('../public/models/tree.glb', import.meta.url).pathname)

// Triangles of the tree body in tree units. The topper is left out.
const tris = []
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh()
  if (!mesh || node.getName().toLowerCase().includes('star')) continue
  const m = node.getWorldMatrix()
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION')
    const idx = prim.getIndices()
    const at = (i) => {
      const a = pos.getElement(i, [])
      return [
        m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12],
        m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13],
        m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14],
      ]
    }
    const n = idx ? idx.getCount() : pos.getCount()
    for (let t = 0; t < n; t += 3) {
      const i = (k) => (idx ? idx.getScalar(t + k) : t + k)
      tris.push([at(i(0)), at(i(1)), at(i(2))])
    }
  }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// Moller-Trumbore. Returns the distance along the ray, or null.
function hit(o, d, [p0, p1, p2]) {
  const e1 = sub(p1, p0)
  const e2 = sub(p2, p0)
  const h = cross(d, e2)
  const a = dot(e1, h)
  if (Math.abs(a) < 1e-9) return null
  const f = 1 / a
  const s = sub(o, p0)
  const u = f * dot(s, h)
  if (u < 0 || u > 1) return null
  const q = cross(s, e1)
  const v = f * dot(d, q)
  if (v < 0 || u + v > 1) return null
  const t = f * dot(e2, q)
  return t > 1e-6 ? t : null
}

// Radius of the foliage at a height and angle, measured from the trunk axis.
function radiusAt(y, theta) {
  const dir = [-Math.cos(theta), 0, -Math.sin(theta)]
  const origin = [START_RADIUS * Math.cos(theta), y, START_RADIUS * Math.sin(theta)]
  let best = Infinity
  for (const tri of tris) {
    const lo = Math.min(tri[0][1], tri[1][1], tri[2][1])
    const hi = Math.max(tri[0][1], tri[1][1], tri[2][1])
    if (y < lo - 1e-6 || y > hi + 1e-6) continue // the ray is flat, so skip triangles at other heights
    const t = hit(origin, dir, tri)
    if (t !== null && t < best) best = t
  }
  return best === Infinity ? 0.25 : START_RADIUS - best
}

const path = []
for (let i = 0; i <= STEPS; i++) {
  const k = i / STEPS
  const y = Y_START + (Y_END - Y_START) * k
  const theta = k * TURNS * Math.PI * 2
  const r = radiusAt(y, theta) + LIFT
  path.push([r * Math.cos(theta), y, r * Math.sin(theta)])
}

// Smooth the radius a little so the string does not jitter between branch tiers.
const smooth = path.map((p, i) => {
  const a = path[Math.max(0, i - 2)]
  const b = path[Math.min(path.length - 1, i + 2)]
  return [(a[0] + p[0] * 2 + b[0]) / 4, p[1], (a[2] + p[2] * 2 + b[2]) / 4]
})

// Bulbs at an even distance along the string.
const bulbs = []
let carry = 0
for (let i = 1; i < smooth.length; i++) {
  const a = smooth[i - 1]
  const b = smooth[i]
  const seg = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  let at = SPACING - carry
  while (at <= seg) {
    const k = at / seg
    bulbs.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k])
    at += SPACING
  }
  carry = seg - (at - SPACING)
}

const round = (p) => p.map((v) => Math.round(v * 1000) / 1000)
writeFileSync(
  new URL('../src/lib/lightPath.generated.json', import.meta.url).pathname,
  JSON.stringify({ path: smooth.filter((_, i) => i % 3 === 0).map(round), bulbs: bulbs.map(round) }),
)
console.log(`triangles ${tris.length}, string ${smooth.length} points, ${bulbs.length} bulbs`)
