import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'
import { TIERS } from '../lib/slots'

const GIFTS: { pos: [number, number]; size: [number, number, number]; box: string; ribbon: string; rot: number }[] = [
  { pos: [2.5, 0.6], size: [0.9, 0.7, 0.9], box: '#b3262c', ribbon: '#f4ecdc', rot: 0.3 },
  { pos: [-2.4, 1.0], size: [0.8, 0.9, 0.8], box: '#2f6b3f', ribbon: '#e9b44c', rot: -0.4 },
  { pos: [1.2, 2.5], size: [0.7, 0.5, 0.7], box: '#3b6ea8', ribbon: '#f4ecdc', rot: 0.8 },
  { pos: [-1.0, 2.6], size: [1.0, 0.6, 0.8], box: '#e9b44c', ribbon: '#b3262c', rot: -0.2 },
  { pos: [3.0, -0.6], size: [0.6, 0.6, 0.6], box: '#e58aa0', ribbon: '#fbf3e6', rot: 0.5 },
]

function Gift({ size: [w, h, d], box, ribbon }: { size: [number, number, number]; box: string; ribbon: string }) {
  return (
    <group position={[0, h / 2, 0]}>
      <mesh><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={box} roughness={0.55} /></mesh>
      <mesh><boxGeometry args={[w + 0.02, h + 0.02, 0.14]} /><meshStandardMaterial color={ribbon} roughness={0.5} /></mesh>
      <mesh><boxGeometry args={[0.14, h + 0.02, d + 0.02]} /><meshStandardMaterial color={ribbon} roughness={0.5} /></mesh>
      <mesh position={[0, h / 2 + 0.07, 0]}><torusGeometry args={[0.1, 0.035, 8, 16]} /><meshStandardMaterial color={ribbon} roughness={0.5} /></mesh>
    </group>
  )
}

function TopStar() {
  const geometry = useMemo(() => {
    const s = new Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.42 : 0.2
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    s.closePath()
    const g = new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 })
    g.center()
    return g
  }, [])
  return (
    <mesh geometry={geometry} position={[0, 5.75, 0]}>
      <meshStandardMaterial color="#ffd36e" emissive="#ffb938" emissiveIntensity={1.8} roughness={0.35} />
    </mesh>
  )
}

/** Placeholder tree built from tiers. Slot positions in lib/slots.ts follow these tiers. */
export function Tree() {
  return (
    <group>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.28, 0.36, 0.9, 16]} />
        <meshStandardMaterial color="#6b4326" roughness={0.9} />
      </mesh>
      {TIERS.map((t, i) => (
        <mesh key={i} position={[0, t.baseY + t.height / 2, 0]}>
          <coneGeometry args={[t.radius, t.height, 44, 1]} />
          <meshStandardMaterial color={i % 2 ? '#2f7a43' : '#3a8a4e'} emissive="#0f3a1c" emissiveIntensity={0.7} roughness={0.85} />
        </mesh>
      ))}
      <TopStar />
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.7, 48]} />
        <meshStandardMaterial color="#f2ebe0" roughness={1} />
      </mesh>
      {GIFTS.map((g, i) => (
        <group key={i} position={[g.pos[0], 0.02, g.pos[1]]} rotation={[0, g.rot, 0]}>
          <Gift size={g.size} box={g.box} ribbon={g.ribbon} />
        </group>
      ))}
    </group>
  )
}
