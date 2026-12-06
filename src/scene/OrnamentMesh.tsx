import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { AdditiveBlending, Box3, Color, Mesh, MeshStandardMaterial, Vector3, type Group, type Object3D, type SpriteMaterial } from 'three'
import { kindModel } from '../lib/catalog'
import { SLOTS } from '../lib/slots'
import type { Ornament } from '../lib/types'
import { getHaloTexture } from './halo'
import { MODEL_URL } from './models'

/** Ornaments are modelled about 0.7 tree units tall. A little larger reads better from the camera. */
const SCALE = 1.15

const luminance = (hex: string | null) => {
  const c = new Color(hex ?? '#c1272d')
  return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722
}

interface Built {
  root: Object3D
  materials: MeshStandardMaterial[]
  /** Centre of the ornament below its hook, used for the halo and the hit area. */
  centre: [number, number, number]
  radius: number
}

/** Copies one ornament out of the shared model. Materials are cloned so each ornament can be tinted
 *  and made to glow on its own. Geometry stays shared with the cache. */
function useBuilt(kind: string, color: string | null): Built {
  const { nodes } = useGLTF(MODEL_URL.ornaments)
  const { node, tint } = kindModel(kind)
  const built = useMemo<Built>(() => {
    const root = (nodes[node] ?? nodes.bauble).clone(true)
    const materials: MeshStandardMaterial[] = []
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const m = (o.material as MeshStandardMaterial).clone()
      if (tint && m.name === 'Tint') m.color.set(color ?? '#c1272d')
      // Glow reuses the surface colour, so a glowing ornament keeps its own look.
      if (m.map) {
        m.emissive.set('#ffffff')
        m.emissiveMap = m.map
      } else {
        m.emissive.copy(m.color)
      }
      m.emissiveIntensity = 0
      o.material = m
      materials.push(m)
    })
    const box = new Box3().setFromObject(root)
    const size = box.getSize(new Vector3())
    const mid = box.getCenter(new Vector3())
    return { root, materials, centre: [mid.x, mid.y, mid.z], radius: Math.max(size.x, size.y) / 2 }
  }, [nodes, node, tint, color])
  useEffect(() => () => built.materials.forEach((m) => m.dispose()), [built])
  return built
}

interface Props {
  ornament: Ornament
  selected: boolean
  onPick: (o: Ornament) => void
}

/** Wish ornaments glow and pulse. Plain ornaments stay matte and slightly dimmer. */
export function OrnamentMesh({ ornament, selected, onPick }: Props) {
  const { kind, color, has_wish: glow, pending, slot } = ornament
  const point = SLOTS[slot]
  const built = useBuilt(kind, color)

  const swing = useRef<Group>(null)
  const halo = useRef<SpriteMaterial>(null)
  const [hover, setHover] = useState(false)
  const phase = useMemo(() => slot * 1.7, [slot])
  const { tint } = kindModel(kind)
  // Pale colours already sit near white, so they need less emissive to avoid blowing out.
  const brightness = useMemo(() => (tint ? 1.1 - luminance(color) * 0.7 : 0.8), [tint, color])
  const haloColor = useMemo(() => new Color(tint ? (color ?? '#c1272d') : '#ffb36b').lerp(new Color('#ffd98a'), 0.5), [tint, color])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const target = glow ? (0.75 + Math.sin(t * 2 + phase) * 0.25) * brightness : 0
    for (const m of built.materials) {
      m.emissiveIntensity += (target - m.emissiveIntensity) * 0.1
    }
    if (halo.current) halo.current.opacity = 0.5 + Math.sin(t * 2 + phase) * 0.15
    if (swing.current) {
      swing.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.05
      const s = swing.current.scale.x
      const goal = (hover || selected ? 1.15 : 1) * (pending ? 0.9 : 1)
      swing.current.scale.setScalar(s + (goal - s) * 0.18)
    }
  })

  const handle = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onPick(ornament)
  }

  const [cx, cy, cz] = built.centre
  return (
    <group position={point.position} rotation={[0, point.yaw, 0]}>
      <group ref={swing}>
        <group scale={SCALE}>
          <primitive object={built.root} />
          {glow && (
            <sprite position={[cx, cy, cz - 0.08]} scale={[built.radius * 4, built.radius * 4, 1]}>
              <spriteMaterial ref={halo} map={getHaloTexture()} color={haloColor} blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
            </sprite>
          )}
          {/* Generous invisible hit area so small ornaments are easy to tap. */}
          <mesh
            position={[cx, cy, cz]}
            onClick={handle}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHover(true)
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              setHover(false)
              document.body.style.cursor = ''
            }}
          >
            <sphereGeometry args={[built.radius + 0.12, 8, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** Preview of the ornament chosen on the shelf, shown at the selected empty slot. */
export function GhostOrnament({ slot, kind, color }: { slot: number; kind: string; color: string | null }) {
  const built = useBuilt(kind, color)
  const swing = useRef<Group>(null)
  const point = SLOTS[slot]

  useEffect(() => {
    for (const m of built.materials) {
      m.transparent = true
      m.opacity = 0.7
      m.depthWrite = false
      m.emissiveMap = null
      m.emissive.set('#ffd98a')
      m.emissiveIntensity = 0.3
      m.needsUpdate = true
    }
  }, [built])

  useFrame(({ clock }) => {
    if (swing.current) swing.current.rotation.z = Math.sin(clock.elapsedTime * 1.4) * 0.06
  })

  return (
    <group position={point.position} rotation={[0, point.yaw, 0]}>
      <group ref={swing}>
        <group scale={SCALE}>
          <primitive object={built.root} />
        </group>
      </group>
    </group>
  )
}
