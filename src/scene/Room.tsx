import { useEffect, useMemo } from 'react'
import { Sparkles, useGLTF } from '@react-three/drei'
import { CanvasTexture, Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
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
const WALL = '#bcb3b0'

/** Floorboard tiles that match the room's own: pale slabs with thin dark gaps. */
function useFloorTexture() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    // Four tiles per repeat, each a touch lighter or darker, like the slabs in the model.
    const shade = [0, -10, 6, -4]
    for (let i = 0; i < 4; i++) {
      const v = shade[i]
      g.fillStyle = `rgb(${187 + v}, ${167 + v}, ${155 + v})`
      g.fillRect((i % 2) * 128, Math.floor(i / 2) * 128, 128, 128)
    }
    g.strokeStyle = 'rgba(60, 42, 36, 0.28)'
    g.lineWidth = 4
    g.strokeRect(0, 0, 256, 256)
    g.beginPath()
    g.moveTo(128, 0)
    g.lineTo(128, 256)
    g.moveTo(0, 128)
    g.lineTo(256, 128)
    g.stroke()
    const t = new CanvasTexture(c)
    t.wrapS = t.wrapT = RepeatWrapping
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

function Plane({ pos, rot, size, mat }: { pos: [number, number, number]; rot?: [number, number, number]; size: [number, number]; mat: MeshStandardMaterial }) {
  return (
    <mesh position={pos} rotation={rot} material={mat}>
      <planeGeometry args={size} />
    </mesh>
  )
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
  const floorTex = useFloorTexture()
  const { wall, floor } = useMemo(() => {
    const wall = new MeshStandardMaterial({ color: new Color(WALL), roughness: 0.95 })
    const floor = new MeshStandardMaterial({ map: floorTex, roughness: 0.85 })
    return { wall, floor }
  }, [floorTex])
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
  // Floor tiles are about 2.2 x 3 units; one texture repeat holds 2 x 2 of them.
  floorTex.repeat.set(far / 4.4, far / 6)

  return (
    <group>
      <primitive object={scene} position={[-RUG_CENTRE[0], -RUG_CENTRE[1], -RUG_CENTRE[2]]} />

      <>
      {/* Back wall: beyond the right end, and above the original. */}
      <Plane pos={[(right - 0.06 + far) / 2, EDGE.floor + wallH / 2, back + 0.04]} size={[far - right + 0.06, wallH]} mat={wall} />
      <Plane pos={[(left + right) / 2, wallTop - LIP + (upH + LIP) / 2, back + 0.04]} size={[right - left, upH + LIP]} mat={wall} />
      {/* Left wall: beyond the front end, and above the original. */}
      <Plane pos={[left + 0.04, EDGE.floor + wallH / 2, (front - 0.06 + far) / 2]} rot={[0, Math.PI / 2, 0]} size={[far - front + 0.06, wallH]} mat={wall} />
      <Plane pos={[left + 0.04, wallTop - LIP + (upH + LIP) / 2, (back + front) / 2]} rot={[0, Math.PI / 2, 0]} size={[front - back, upH + LIP]} mat={wall} />
      {/* Floor: to the right of the original and in front of it. */}
      <Plane pos={[(right + far) / 2, EDGE.floor, (back + far) / 2]} rot={[-Math.PI / 2, 0, 0]} size={[far - right, far - back]} mat={floor} />
      <Plane pos={[(left + right) / 2, EDGE.floor, (front + far) / 2]} rot={[-Math.PI / 2, 0, 0]} size={[right - left, far - front]} mat={floor} />

      </>
      <Window x={8.5} y={4.2} />
      <Sparkles count={60} scale={[8, 7, 8]} position={[0, 3.5, 0]} size={3} speed={0.25} opacity={0.7} color="#fff1c9" />
    </group>
  )
}
