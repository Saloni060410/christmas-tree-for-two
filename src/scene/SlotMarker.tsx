import { useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import type { Mesh } from 'three'

interface Props {
  position: [number, number, number]
  selected: boolean
  onPick: () => void
}

/** A small glowing dot where an ornament can go. */
export function SlotMarker({ position, selected, onPick }: Props) {
  const dot = useRef<Mesh>(null)
  const [hover, setHover] = useState(false)

  useFrame(({ clock }) => {
    if (!dot.current) return
    const base = selected ? 1.9 : hover ? 1.6 : 1
    const s = base + Math.sin(clock.elapsedTime * 2.2 + position[1] * 3) * 0.12
    dot.current.scale.setScalar(s)
  })

  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onPick()
  }

  return (
    <group position={position}>
      <mesh ref={dot}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <meshBasicMaterial color={selected ? '#ffd98a' : '#fff6e0'} toneMapped={false} transparent opacity={selected ? 1 : 0.65} />
      </mesh>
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
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
