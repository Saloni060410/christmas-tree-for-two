import { useLayoutEffect, useMemo, useRef } from 'react'
import { Sparkles } from '@react-three/drei'
import { Color, InstancedMesh, Object3D } from 'three'

const BULBS = ['#ffd98a', '#ff8f7a', '#9fd8ff', '#c8f0a0']

/** Fairy lights draped along the back wall. One instanced mesh, one draw call. */
function Garland() {
  const ref = useRef<InstancedMesh>(null)
  const count = 34
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new Object3D()
    const tmp = new Color()
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1)
      const x = -11 + t * 22
      const y = 8.6 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.9
      dummy.position.set(x, y, -7.2)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, tmp.set(BULBS[i % BULBS.length]))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.09, 10, 10]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

function Window({ x }: { x: number }) {
  return (
    <group position={[x, 4.6, -7.4]}>
      <mesh><planeGeometry args={[2.6, 3.8]} /><meshBasicMaterial color="#27405a" /></mesh>
      <mesh position={[0, 0, 0.02]}><planeGeometry args={[0.1, 3.8]} /><meshStandardMaterial color="#d9c2a0" /></mesh>
      <mesh position={[0, 0, 0.02]}><planeGeometry args={[2.6, 0.1]} /><meshStandardMaterial color="#d9c2a0" /></mesh>
      <mesh position={[-1.55, 0, 0.1]}><boxGeometry args={[0.5, 4.2, 0.2]} /><meshStandardMaterial color="#3d6b3f" roughness={1} /></mesh>
      <mesh position={[1.55, 0, 0.1]}><boxGeometry args={[0.5, 4.2, 0.2]} /><meshStandardMaterial color="#3d6b3f" roughness={1} /></mesh>
    </group>
  )
}

/** Placeholder room: warm walls, wood floor, moonlit windows. */
export function Room() {
  const wall = useMemo(() => ({ color: '#c99a73', roughness: 1 }), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[40, 30]} />
        <meshStandardMaterial color="#8a5a3b" roughness={0.8} />
      </mesh>
      <mesh position={[0, 5.5, -7.5]}><planeGeometry args={[40, 12]} /><meshStandardMaterial {...wall} /></mesh>
      <mesh position={[-12, 5.5, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[30, 12]} /><meshStandardMaterial {...wall} /></mesh>
      <mesh position={[12, 5.5, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[30, 12]} /><meshStandardMaterial {...wall} /></mesh>
      <mesh position={[0, 0.35, -7.45]}><boxGeometry args={[40, 0.7, 0.1]} /><meshStandardMaterial color="#efe3d0" roughness={0.9} /></mesh>
      <Window x={-5.2} />
      <Window x={5.2} />
      <Garland />
      <Sparkles count={70} scale={[9, 7, 9]} position={[0, 3.5, 0]} size={3} speed={0.25} opacity={0.7} color="#fff1c9" />
    </group>
  )
}
