import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { BoxGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D, TorusGeometry } from 'three'
import type { FootId } from '../lib/catalog'
import { MODEL_URL } from './models'

/** Foliage reaches the floor out to about 2.4 units and sits above 1.1 units out to 2.8, so everything
 *  at the foot of the tree stands beyond that ring. Angles are measured from +Z towards +X, like the slots,
 *  and 0.5 is the side the camera looks from. */
const FRONT = 0.5
const polar = (angle: number, r: number): [number, number, number] => [Math.sin(angle) * r, 0, Math.cos(angle) * r]

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Clones a named node out of a loaded model. Geometry and materials stay shared. */
function useNode(url: string, name?: string): Object3D {
  const { scene } = useGLTF(url)
  return useMemo(() => {
    const src = name ? scene.getObjectByName(name) : scene
    return (src ?? scene).clone(true)
  }, [scene, name])
}

function Piece({ url, name, angle, r, scale = 1, turn = 0 }: {
  url: string
  name?: string
  angle: number
  r: number
  scale?: number
  /** Extra spin about the vertical axis, on top of facing outwards. */
  turn?: number
}) {
  const node = useNode(url, name)
  return (
    <group position={polar(angle, r)} rotation={[0, angle + turn, 0]} scale={scale}>
      <primitive object={node} />
    </group>
  )
}

/** A heap of presents around the tree, with the big pile at the front. */
function Gifts() {
  const u = MODEL_URL.gifts
  return (
    <>
      <Piece url={u} name="gifts_pile" angle={FRONT} r={3.5} scale={1.15} turn={-0.2} />
      <Piece url={u} name="gift_a" angle={FRONT + 0.78} r={3.1} scale={1.0} turn={0.5} />
      <Piece url={u} name="gift_c" angle={FRONT - 0.8} r={3.15} scale={1.05} turn={-0.4} />
      <Piece url={u} name="gift_b" angle={FRONT + 1.5} r={3.0} scale={0.9} turn={0.9} />
      <Piece url={u} name="gift_d" angle={FRONT - 1.55} r={3.0} scale={0.85} turn={-0.7} />
      <Piece url={u} name="gift_d" angle={FRONT + 2.3} r={3.0} scale={1.0} turn={0.3} />
      <Piece url={u} name="gift_a" angle={FRONT - 2.35} r={3.05} scale={0.8} turn={-0.2} />
      <Piece url={u} name="gifts_pile" angle={FRONT + Math.PI} r={3.4} scale={1.0} turn={0.6} />
      <Piece url={u} name="gift_c" angle={FRONT + 3.1} r={2.85} scale={0.75} turn={0.2} />
    </>
  )
}

const TRAIN_SCALE = 1.4
/** The model's own rails run on a circle of this radius, centred on the model's origin. */
const TRACK_R = 1.82 * TRAIN_SCALE
const GAUGE = 0.3 * TRAIN_SCALE
const SLEEPERS = 40

function Track() {
  const rails = useMemo(() => new TorusGeometry(1, 0.024 * TRAIN_SCALE, 6, 160), [])
  const sleeper = useMemo(() => new BoxGeometry(0.1 * TRAIN_SCALE, 0.03 * TRAIN_SCALE, 0.78 * TRAIN_SCALE), [])
  const steel = useMemo(() => new MeshStandardMaterial({ color: '#8d8f94', roughness: 0.4, metalness: 0.7 }), [])
  const wood = useMemo(() => new MeshStandardMaterial({ color: '#6b4a32', roughness: 0.85 }), [])
  const ties = useRef<InstancedMesh>(null)

  useEffect(() => {
    const mesh = ties.current
    if (!mesh) return
    const m = new Matrix4()
    const o = new Object3D()
    for (let i = 0; i < SLEEPERS; i++) {
      const a = (i / SLEEPERS) * Math.PI * 2
      o.position.set(Math.cos(a) * TRACK_R, 0.015 * TRAIN_SCALE, Math.sin(a) * TRACK_R)
      o.rotation.set(0, -a, 0)
      o.updateMatrix()
      mesh.setMatrixAt(i, m.copy(o.matrix))
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  useEffect(
    () => () => {
      rails.dispose()
      sleeper.dispose()
      steel.dispose()
      wood.dispose()
    },
    [rails, sleeper, steel, wood],
  )

  return (
    <group>
      {[-GAUGE, GAUGE].map((d) => (
        <mesh key={d} geometry={rails} material={steel} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06 * TRAIN_SCALE, 0]} scale={[TRACK_R + d, TRACK_R + d, 1]} />
      ))}
      <instancedMesh ref={ties} args={[sleeper, wood, SLEEPERS]} />
    </group>
  )
}

/** The toy train from Sketchfab, running round the tree on a track. */
function Train() {
  const node = useNode(MODEL_URL.train)
  const loco = useRef<Group>(null)
  const still = useMemo(reducedMotion, [])
  useFrame((_, dt) => {
    // Clockwise seen from above, the way the engine faces.
    if (loco.current && !still) loco.current.rotation.y -= dt * 0.45
  })
  return (
    <>
      <Track />
      <group ref={loco} scale={TRAIN_SCALE}>
        <primitive object={node} />
      </group>
    </>
  )
}

function Cottage() {
  const u = MODEL_URL.cottage
  return (
    <>
      <Piece url={u} angle={FRONT + 0.7} r={3.6} scale={1.15} turn={-0.35} />
      <Piece url={u} angle={FRONT - 2.3} r={3.5} scale={0.85} turn={0.4} />
    </>
  )
}

function Snowmen() {
  const u = MODEL_URL.snowman
  return (
    <>
      <Piece url={u} angle={FRONT - 0.5} r={3.3} scale={1.45} turn={0.25} />
      <Piece url={u} angle={FRONT + 0.5} r={3.1} scale={0.9} turn={-0.3} />
      <Piece url={u} angle={FRONT + 2.5} r={3.3} scale={1.1} turn={0.4} />
    </>
  )
}

/** Whatever stands on the rug at the foot of the tree. Each option loads its model only when picked. */
export function FootDecor({ kind }: { kind: FootId }) {
  return (
    <Suspense fallback={null}>
      {kind === 'gifts' && <Gifts />}
      {kind === 'train' && <Train />}
      {kind === 'cottage' && <Cottage />}
      {kind === 'snowmen' && <Snowmen />}
    </Suspense>
  )
}
