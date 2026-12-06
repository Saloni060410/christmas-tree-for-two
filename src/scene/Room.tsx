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

function makeTexture(draw: (g: CanvasRenderingContext2D, size: number) => void): CanvasTexture {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Soft blotches of slightly different tone, like the hand-painted textures of the room model. */
function mottle(g: CanvasRenderingContext2D, size: number, rand: () => number, tone: [number, number, number], spread: number, count: number, radius: number) {
  for (let i = 0; i < count; i++) {
    const x = rand() * size
    const y = rand() * size
    const d = (rand() - 0.5) * spread
    const r = radius * (0.5 + rand())
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    const c = `${tone[0] + d}, ${tone[1] + d}, ${tone[2] + d}`
    grad.addColorStop(0, `rgba(${c}, 0.5)`)
    grad.addColorStop(1, `rgba(${c}, 0)`)
    g.fillStyle = grad
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

/** Plain wall in the room's taupe, with a faint painted mottle. Colour measured against the model. */
function useWallTexture() {
  const tex = useMemo(
    () =>
      makeTexture((g, size) => {
        const tone: [number, number, number] = [170, 165, 172]
        g.fillStyle = `rgb(${tone.join(',')})`
        g.fillRect(0, 0, size, size)
        mottle(g, size, rng(7), tone, 16, 70, 90)
      }),
    [],
  )
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/** Floor slabs like the model's: warm tiles, each a little different, with a pale rim and a thin gap. */
function useFloorTexture() {
  const tex = useMemo(
    () =>
      makeTexture((g, size) => {
        const half = size / 2
        const base: [number, number, number][] = [
          [188, 164, 150],
          [176, 152, 140],
          [194, 170, 157],
          [182, 158, 145],
        ]
        const rand = rng(11)
        for (let i = 0; i < 4; i++) {
          const x = (i % 2) * half
          const y = Math.floor(i / 2) * half
          const tone = base[i]
          g.fillStyle = `rgb(${tone.join(',')})`
          g.fillRect(x, y, half, half)
          g.save()
          g.beginPath()
          g.rect(x, y, half, half)
          g.clip()
          mottle(g, size, rand, tone, 22, 14, 70)
          g.restore()
          // Pale rim along the top and left of each slab, darker along the bottom and right.
          g.lineWidth = 6
          g.strokeStyle = 'rgba(255, 238, 225, 0.22)'
          g.beginPath()
          g.moveTo(x + 5, y + half - 5)
          g.lineTo(x + 5, y + 5)
          g.lineTo(x + half - 5, y + 5)
          g.stroke()
          g.strokeStyle = 'rgba(70, 45, 35, 0.18)'
          g.beginPath()
          g.moveTo(x + 5, y + half - 5)
          g.lineTo(x + half - 5, y + half - 5)
          g.lineTo(x + half - 5, y + 5)
          g.stroke()
        }
        g.strokeStyle = 'rgba(55, 38, 32, 0.4)'
        g.lineWidth = 6
        g.strokeRect(0, 0, size, size)
        g.beginPath()
        g.moveTo(half, 0)
        g.lineTo(half, size)
        g.moveTo(0, half)
        g.lineTo(size, half)
        g.stroke()
      }),
    [],
  )
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

/** A flat plane whose texture repeats every `tile` world units, so patterns keep their size. */
function Plane({ pos, rot, size, mat, tile }: { pos: [number, number, number]; rot?: [number, number, number]; size: [number, number]; mat: MeshStandardMaterial; tile: [number, number] }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(size[0], size[1])
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * size[0]) / tile[0], (uv.getY(i) * size[1]) / tile[1])
    return g
  }, [size, tile])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh position={pos} rotation={rot} material={mat} geometry={geometry} />
}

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
      wall: new MeshStandardMaterial({ map: wallTex, roughness: 0.95 }),
      floor: new MeshStandardMaterial({ map: floorTex, roughness: 0.85 }),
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

  const { right, front, left, back, far, wallTop, ceiling } = EDGE
  const wallH = ceiling - EDGE.floor
  const upH = ceiling - wallTop
  const WALL_TILE: [number, number] = [6, 6]
  const FLOOR_TILE: [number, number] = [4.4, 5.2] // one repeat holds 2 x 2 slabs

  return (
    <group>
      <primitive object={scene} position={[-RUG_CENTRE[0], -RUG_CENTRE[1], -RUG_CENTRE[2]]} />

      <>
      {/* Back wall: beyond the right end, and above the original. */}
      <Plane pos={[(right - 0.06 + far) / 2, EDGE.floor + wallH / 2, back + 0.04]} size={[far - right + 0.06, wallH]} mat={wall} tile={WALL_TILE} />
      <Plane pos={[(left + right) / 2, wallTop - LIP + (upH + LIP) / 2, back + 0.04]} size={[right - left, upH + LIP]} mat={wall} tile={WALL_TILE} />
      {/* Left wall: beyond the front end, and above the original. */}
      <Plane pos={[left + 0.04, EDGE.floor + wallH / 2, (front - 0.06 + far) / 2]} rot={[0, Math.PI / 2, 0]} size={[far - front + 0.06, wallH]} mat={wall} tile={WALL_TILE} />
      <Plane pos={[left + 0.04, wallTop - LIP + (upH + LIP) / 2, (back + front) / 2]} rot={[0, Math.PI / 2, 0]} size={[front - back, upH + LIP]} mat={wall} tile={WALL_TILE} />
      {/* Floor: to the right of the original and in front of it. */}
      <Plane pos={[(right + far) / 2, EDGE.floor, (back + far) / 2]} rot={[-Math.PI / 2, 0, 0]} size={[far - right, far - back]} mat={floor} tile={FLOOR_TILE} />
      <Plane pos={[(left + right) / 2, EDGE.floor, (front + far) / 2]} rot={[-Math.PI / 2, 0, 0]} size={[right - left, far - front]} mat={floor} tile={FLOOR_TILE} />

      </>
      <Window x={8.5} y={4.2} />
      <Sparkles count={60} scale={[8, 7, 8]} position={[0, 3.5, 0]} size={3} speed={0.25} opacity={0.7} color="#fff1c9" />
    </group>
  )
}
