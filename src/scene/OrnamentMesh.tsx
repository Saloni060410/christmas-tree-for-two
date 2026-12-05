import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, Color, type Group, type SpriteMaterial } from 'three'
import type { Ornament } from '../lib/types'
import { SLOTS } from '../lib/slots'
import { getHaloTexture } from './halo'
import { HANG, buildOrnament } from './ornamentFactory'

/** Ornaments are modelled at roughly 0.4 units. This makes them read well on a 5.5 unit tree. */
const SCALE = 1.9

const luminance = (hex: string | null) => {
  const c = new Color(hex ?? '#c1272d')
  return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722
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
  const built = useMemo(() => buildOrnament(kind, color), [kind, color])
  useEffect(() => () => built.dispose(), [built])

  const swing = useRef<Group>(null)
  const halo = useRef<SpriteMaterial>(null)
  const [hover, setHover] = useState(false)
  const phase = useMemo(() => slot * 1.7, [slot])
  // Pale colours already sit near white, so they need less emissive to avoid blowing out.
  const haloColor = useMemo(() => new Color(color ?? '#c1272d').lerp(new Color('#ffd98a'), 0.45), [color])
  const brightness = useMemo(() => 1.25 - luminance(color) * 0.9, [color])

  const yaw = Math.atan2(point.normal[0], point.normal[2])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = built.glowMaterial
    const target = glow ? (1.0 + Math.sin(t * 2 + phase) * 0.3) * brightness : 0
    m.emissiveIntensity += (target - m.emissiveIntensity) * 0.1
    if (!glow) m.color.set(color ?? '#c1272d').multiplyScalar(0.72)
    if (halo.current) halo.current.opacity = 0.5 + Math.sin(t * 2 + phase) * 0.15
    if (swing.current) {
      swing.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.05
      const s = swing.current.scale.x
      const goal = (hover || selected ? 1.2 : 1) * (pending ? 0.9 : 1)
      swing.current.scale.setScalar(s + (goal - s) * 0.18)
    }
  })

  const handle = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onPick(ornament)
  }

  return (
    <group position={point.position} rotation={[0, yaw, 0]}>
      <group ref={swing}>
        <group scale={SCALE}>
          <primitive object={built.group} />
          {glow && (
            <sprite position={[0, -HANG, -0.05]} scale={[1.3, 1.3, 1]}>
              <spriteMaterial ref={halo} map={getHaloTexture()} color={haloColor} blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
            </sprite>
          )}
          {/* Generous invisible hit area so small ornaments are easy to tap. */}
          <mesh
            position={[0, -0.24, 0]}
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
            <sphereGeometry args={[0.3, 8, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
