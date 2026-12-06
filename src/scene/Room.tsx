import { useGLTF, Sparkles } from '@react-three/drei'
import { MODEL_URL } from './models'

/** Where the rug sits inside room.glb. Measured in Blender, so the tree stands on it. */
const RUG_CENTRE: [number, number, number] = [3.0, -2.95, 1.3]

/** A pastel living room diorama. It is offset so the middle of the rug is the world origin, which is
 *  where the tree stands. */
export function Room() {
  const { scene } = useGLTF(MODEL_URL.room)
  return (
    <group>
      <primitive object={scene} position={[-RUG_CENTRE[0], -RUG_CENTRE[1], -RUG_CENTRE[2]]} />
      <Sparkles count={60} scale={[8, 7, 8]} position={[0, 3.5, 0]} size={3} speed={0.25} opacity={0.7} color="#fff1c9" />
    </group>
  )
}
