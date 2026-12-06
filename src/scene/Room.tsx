import { useEffect, useMemo } from 'react'
import { Sparkles, useGLTF } from '@react-three/drei'
import { CanvasTexture, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three'
import { MODEL_URL } from './models'

/** Where the rug sits inside room.glb. Measured in Blender, so the tree stands on it. */
const RUG_CENTRE: [number, number, number] = [3.0, -2.95, 1.3]

/** Edges of the original room in world units, once the rug centre is the origin. */
const EDGE = {
  left: -7.85, // inner face of the left wall
  back: -6.6, // inner face of the back wall
  right: 4, // where the back wall and floor end on the open side
  front: 5.2, // where the left wall and floor end towards the camera
  floor: -0.34, // measured in Blender: the platform tiles, with the rug lying on top
  wallTop: 8.95,
  far: 70, // extensions run this far so their ends are never in view
  ceiling: 16,
}

/** Height of the dark top edge on the model's walls, which the plain wall above is lowered to cover. */
const LIP = 0.9

/** The model's own wall is painted with a vertical gradient: cooler and darker at the skirting,
 *  lighter near the top. These are the real texture values, sampled from room.raw.glb, by world height. */
const WALL_STOPS: [number, [number, number, number]][] = [
  [-0.55, [161, 157, 168]],
  [2.95, [172, 168, 179]],
  [5.95, [180, 175, 185]],
  [8.45, [185, 179, 186]],
]
/** World heights the wall gradient texture spans. Outside it the colour is held. */
const WALL_Y0 = -1
const WALL_Y1 = 10
const WALL_TILE_X = 8

/** The model's floor is a pinkish grey (180, 161, 156 in its texture). The slabs here are a little lighter
 *  because the room light falls off with distance and the open side of the room is further from it. */
const FLOOR_BASE: [number, number, number] = [206, 184, 178]
/** One floor texture repeat covers this many world units each way: 2 slabs across, 4 rows deep. */
const FLOOR_TILE = 6.6

/** Small seeded random generator, so the painted texture is the same on every load. */
function rng(seed: number) {
  let t = seed
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function makeTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

function wallColour(y: number): [number, number, number] {
  if (y <= WALL_STOPS[0][0]) return WALL_STOPS[0][1]
  for (let i = 1; i < WALL_STOPS.length; i++) {
    const [y1, c1] = WALL_STOPS[i]
    if (y <= y1) {
      const [y0, c0] = WALL_STOPS[i - 1]
      const k = (y - y0) / (y1 - y0)
      return [0, 1, 2].map((j) => c0[j] + (c1[j] - c0[j]) * k) as [number, number, number]
    }
  }
  return WALL_STOPS[WALL_STOPS.length - 1][1]
}

/** Soft blotches of slightly different tone, like the hand-painted textures of the room model. */
function mottle(g: CanvasRenderingContext2D, w: number, h: number, rand: () => number, spread: number, count: number, radius: number) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w
    const y = rand() * h
    const d = (rand() - 0.5) * spread
    const r = radius * (0.5 + rand())
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    const c = d > 0 ? '255, 255, 255' : '0, 0, 0'
    grad.addColorStop(0, `rgba(${c}, ${Math.abs(d) / 255})`)
    grad.addColorStop(1, `rgba(${c}, 0)`)
    g.fillStyle = grad
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

/** Wall paint: the model's own height gradient, held flat above and below it, with a faint mottle. */
function useWallTexture() {
  const tex = useMemo(() => {
    const w = 256
    const h = 1024
    return makeTexture(w, h, (g) => {
      for (let row = 0; row < h; row++) {
        const y = WALL_Y0 + (1 - row / (h - 1)) * (WALL_Y1 - WALL_Y0)
        const [r, gr, b] = wallColour(y)
        g.fillStyle = `rgb(${Math.round(r)}, ${Math.round(gr)}, ${Math.round(b)})`
        g.fillRect(0, row, w, 1)
      }
      mottle(g, w, h, rng(7), 10, 60, 60)
    })
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/** Floor in staggered slabs: chunky, softly rounded, each a touch different, with dark gaps between. */
function useFloorTexture() {
  const tex = useMemo(() => {
    const size = 1024
    const brickW = size / 2
    const brickH = size / 4
    const gap = 13
    const rand = rng(11)
    return makeTexture(size, size, (g) => {
      g.fillStyle = 'rgb(122, 102, 100)'
      g.fillRect(0, 0, size, size)
      for (let row = 0; row < 4; row++) {
        const shift = (row % 2) * (brickW / 2)
        for (let k = -1; k <= 2; k++) {
          const x = k * brickW + shift + gap / 2
          const y = row * brickH + gap / 2
          const w = brickW - gap
          const h = brickH - gap
          const d = (rand() - 0.5) * 16
          g.save()
          g.beginPath()
          g.roundRect(x, y, w, h, 30)
          g.clip()
          g.fillStyle = `rgb(${FLOOR_BASE.map((c) => Math.round(c + d)).join(',')})`
          g.fillRect(x, y, w, h)
          mottle(g, size, size, rand, 14, 4, 90)
          // Soft bevel: lighter along the top edge, darker along the bottom edge.
          const bevel = g.createLinearGradient(x, y, x, y + h)
          bevel.addColorStop(0, 'rgba(255, 240, 235, 0.14)')
          bevel.addColorStop(0.22, 'rgba(255, 240, 235, 0)')
          bevel.addColorStop(0.78, 'rgba(60, 40, 40, 0)')
          bevel.addColorStop(1, 'rgba(60, 40, 40, 0.16)')
          g.fillStyle = bevel
          g.fillRect(x, y, w, h)
          g.restore()
        }
      }
    })
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

type UvOf = (lx: number, ly: number) => [number, number]

/** A flat plane. Its texture coordinates come from `uvOf`, given the plane's own x and y, so patterns
 *  are fixed in world space and keep their size however large the plane is. */
function Plane({ pos, rot, size, mat, uvOf }: { pos: [number, number, number]; rot?: [number, number, number]; size: [number, number]; mat: MeshStandardMaterial; uvOf: UvOf }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(size[0], size[1])
    const p = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = uvOf(p.getX(i), p.getY(i))
      uv.setXY(i, u, v)
    }
    return g
  }, [size, uvOf])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh position={pos} rotation={rot} material={mat} geometry={geometry} />
}

interface Surface {
  id: string
  kind: 'wall' | 'floor'
  pos: [number, number, number]
  rot?: [number, number, number]
  size: [number, number]
  uvOf: UvOf
}

/** The plain walls and floor added around the model, which is only a corner of a room. They overlap the
 *  model by a hair so no gap shows, and the upper walls reach down over its dark top edge. */
const SURFACES: Surface[] = (() => {
  const { right, front, left, back, far, wallTop, ceiling, floor } = EDGE
  const tall = ceiling - floor
  const upper = ceiling - wallTop + LIP
  const upperY = wallTop - LIP + upper / 2
  const vOf = (y: number) => (y - WALL_Y0) / (WALL_Y1 - WALL_Y0)
  const onBack = (cx: number, cy: number): UvOf => (lx, ly) => [(cx + lx) / WALL_TILE_X, vOf(cy + ly)]
  const onLeft = (cz: number, cy: number): UvOf => (lx, ly) => [(cz - lx) / WALL_TILE_X, vOf(cy + ly)]
  const onFloor = (cx: number, cz: number): UvOf => (lx, ly) => [(cx + lx) / FLOOR_TILE, (cz - ly) / -FLOOR_TILE]
  const turn: [number, number, number] = [0, Math.PI / 2, 0]
  const flat: [number, number, number] = [-Math.PI / 2, 0, 0]

  const backRight = { x: (right - 0.06 + far) / 2, y: floor + tall / 2, z: back + 0.04 }
  const backUpper = { x: (left + right) / 2, y: upperY, z: back + 0.04 }
  const leftFront = { x: left + 0.04, y: floor + tall / 2, z: (front - 0.06 + far) / 2 }
  const leftUpper = { x: left + 0.04, y: upperY, z: (back + front) / 2 }
  const floorRight = { x: (right + far) / 2, y: floor, z: (back + far) / 2 }
  const floorFront = { x: (left + right) / 2, y: floor, z: (front + far) / 2 }

  return [
    { id: 'back-right', kind: 'wall', pos: [backRight.x, backRight.y, backRight.z], size: [far - right + 0.06, tall], uvOf: onBack(backRight.x, backRight.y) },
    { id: 'back-upper', kind: 'wall', pos: [backUpper.x, backUpper.y, backUpper.z], size: [right - left, upper], uvOf: onBack(backUpper.x, backUpper.y) },
    { id: 'left-front', kind: 'wall', pos: [leftFront.x, leftFront.y, leftFront.z], rot: turn, size: [far - front + 0.06, tall], uvOf: onLeft(leftFront.z, leftFront.y) },
    { id: 'left-upper', kind: 'wall', pos: [leftUpper.x, leftUpper.y, leftUpper.z], rot: turn, size: [front - back, upper], uvOf: onLeft(leftUpper.z, leftUpper.y) },
    { id: 'floor-right', kind: 'floor', pos: [floorRight.x, floorRight.y, floorRight.z], rot: flat, size: [far - right, far - back], uvOf: onFloor(floorRight.x, floorRight.z) },
    { id: 'floor-front', kind: 'floor', pos: [floorFront.x, floorFront.y, floorFront.z], rot: flat, size: [right - left, far - front], uvOf: onFloor(floorFront.x, floorFront.z) },
  ]
})()

function Window({ x, y }: { x: number; y: number }) {
  const frame = '#e9e1d6'
  return (
    <group position={[x, y, EDGE.back + 0.1]}>
      <mesh><planeGeometry args={[3.2, 4.4]} /><meshBasicMaterial color="#1f3350" /></mesh>
      <mesh position={[0, 0, 0.01]}><planeGeometry args={[0.12, 4.4]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[0, 0, 0.01]}><planeGeometry args={[3.2, 0.12]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[0, 2.28, 0.03]}><boxGeometry args={[3.5, 0.16, 0.12]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[0, -2.28, 0.03]}><boxGeometry args={[3.5, 0.2, 0.2]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[-1.64, 0, 0.03]}><boxGeometry args={[0.16, 4.4, 0.12]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[1.64, 0, 0.03]}><boxGeometry args={[0.16, 4.4, 0.12]} /><meshStandardMaterial color={frame} /></mesh>
    </group>
  )
}

/** A pastel living room diorama. The model is a small corner of a room, so plain walls and floor are
 *  added beyond its edges. It is offset so the middle of the rug is the world origin, where the tree
 *  stands. */
export function Room() {
  const { scene } = useGLTF(MODEL_URL.room)
  const wallTex = useWallTexture()
  const floorTex = useFloorTexture()
  const { wall, floor } = useMemo(
    () => ({
      wall: new MeshStandardMaterial({ map: wallTex, roughness: 0.55, metalness: 0 }),
      floor: new MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0 }),
    }),
    [wallTex, floorTex],
  )
  useEffect(
    () => () => {
      wall.dispose()
      floor.dispose()
    },
    [wall, floor],
  )

  return (
    <group>
      <primitive object={scene} position={[-RUG_CENTRE[0], -RUG_CENTRE[1], -RUG_CENTRE[2]]} />
      {SURFACES.map((f) => (
        <Plane key={f.id} pos={f.pos} rot={f.rot} size={f.size} mat={f.kind === 'wall' ? wall : floor} uvOf={f.uvOf} />
      ))}

      <Window x={8.5} y={4.2} />
      <Sparkles count={60} scale={[8, 7, 8]} position={[0, 3.5, 0]} size={3} speed={0.25} opacity={0.7} color="#fff1c9" />
    </group>
  )
}
