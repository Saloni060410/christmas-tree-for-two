import { useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, type Group } from 'three'
import { getHaloTexture } from './halo'

interface Props {
  position: [number, number, number]
  selected: boolean
  onPick: () => void
}

/** A soft glowing dot where an ornament can go. */
export function SlotMarker({ position, selected, onPick }: Props) {
  const dot = useRef<Group>(null)
  const [hover, setHover] = useState(false)

  useFrame(({ clock }) => {
    if (!dot.current) return
    const base = selected ? 1.5 : hover ? 1.35 : 1
    const s = base + Math.sin(clock.elapsedTime * 2.2 + position[1] * 3) * 0.12
    dot.current.scale.setScalar(s)
  })

  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onPick()
  }

  return (
    <group position={position}>
      <group ref={dot}>
        <mesh>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshBasicMaterial color={selected ? '#ffd98a' : '#fff6e0'} toneMapped={false} />
        </mesh>
        <sprite scale={[0.55, 0.55, 1]}>
          <spriteMaterial map={getHaloTexture()} color={selected ? '#ffc24d' : '#ffe9b8'} blending={AdditiveBlending} transparent opacity={selected ? 0.9 : 0.55} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
      <mesh
        onClick={pick}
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
        <sphereGeometry args={[0.28, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
