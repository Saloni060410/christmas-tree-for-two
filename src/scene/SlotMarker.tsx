import { useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import type { Sprite } from 'three'
import { getRingTexture } from './halo'

interface Props {
  position: [number, number, number]
  selected: boolean
  onPick: () => void
}

/** A yellow double circle marking where an ornament can hang. Only shown while the shelf is open. */
export function SlotMarker({ position, selected, onPick }: Props) {
  const ring = useRef<Sprite>(null)
  const [hover, setHover] = useState(false)

  useFrame(() => {
    if (!ring.current) return
    const goal = (selected ? 0.62 : hover ? 0.56 : 0.46)
    const s = ring.current.scale.x
    ring.current.scale.setScalar(s + (goal - s) * 0.2)
  })

  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onPick()
  }

  return (
    <group position={position}>
      <sprite ref={ring} scale={[0.46, 0.46, 1]}>
        <spriteMaterial map={getRingTexture()} transparent opacity={selected ? 1 : 0.9} toneMapped={false} />
      </sprite>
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
