import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { MathUtils, type Group } from 'three'
import { SLOTS } from '../lib/slots'
import { useTree } from '../state/store'
import { OrnamentMesh } from './OrnamentMesh'
import { Room } from './Room'
import { SlotMarker } from './SlotMarker'
import { Tree } from './Tree'

/** The tree model is 8 units tall. At 0.85 it fits on the rug and under the room's top edge. */
const TREE_SCALE = 0.85
const HOME = { y: 4.6, z: 16.5, lookY: 3.0 }
const NEAR = { z: 10.5 }

/** Slot angle seen from above, measured from +Z towards +X. */
const slotAngle = (slot: number) => Math.atan2(SLOTS[slot].position[0], SLOTS[slot].position[2])

function selectedSlot(): number | null {
  const { selection, ornaments } = useTree.getState()
  if (selection?.type === 'slot') return selection.slot
  if (selection?.type === 'ornament') return ornaments.find((o) => o.id === selection.id)?.slot ?? null
  return null
}

/** Drag sideways to spin the tree. Picking a slot or an ornament turns it to face you. */
function Turntable({ children }: { children: React.ReactNode }) {
  const group = useRef<Group>(null)
  const goal = useRef(0)
  const gl = useThree((s) => s.gl)
  const selection = useTree((s) => s.selection)
  const ornaments = useTree((s) => s.ornaments)

  useEffect(() => {
    const el = gl.domElement
    let last: number | null = null
    const down = (e: PointerEvent) => {
      last = e.clientX
    }
    const move = (e: PointerEvent) => {
      if (last === null) return
      goal.current += (e.clientX - last) * 0.009
      last = e.clientX
    }
    const up = () => {
      last = null
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl])

  useEffect(() => {
    const slot = selectedSlot()
    if (slot === null) return
    // Take the nearest equivalent angle so the tree never spins the long way round.
    const want = -slotAngle(slot)
    const turns = Math.round((goal.current - want) / (Math.PI * 2))
    goal.current = want + turns * Math.PI * 2
  }, [selection, ornaments])

  useFrame((_, dt) => {
    if (!group.current) return
    const k = 1 - Math.exp(-dt * 7)
    group.current.rotation.y += (goal.current - group.current.rotation.y) * k
  })

  return <group ref={group}>{children}</group>
}

/** Fixed camera that eases in towards the selected slot's height. */
function CameraRig() {
  useFrame(({ camera }, dt) => {
    const slot = selectedSlot()
    const y = slot === null ? HOME.y : SLOTS[slot].position[1] * TREE_SCALE + 0.9
    const lookY = slot === null ? HOME.lookY : SLOTS[slot].position[1] * TREE_SCALE
    const z = slot === null ? HOME.z : NEAR.z
    const k = 1 - Math.exp(-dt * 4)
    camera.position.y = MathUtils.lerp(camera.position.y, y, k)
    camera.position.z = MathUtils.lerp(camera.position.z, z, k)
    const cur = (camera.userData.lookY as number | undefined) ?? HOME.lookY
    const next = MathUtils.lerp(cur, lookY, k)
    camera.userData.lookY = next
    camera.lookAt(0, next, 0)
  })
  return null
}

function Ornaments() {
  const ornaments = useTree((s) => s.ornaments)
  const selection = useTree((s) => s.selection)
  const select = useTree((s) => s.select)
  const taken = useMemo(() => new Set(ornaments.map((o) => o.slot)), [ornaments])

  return (
    <>
      {ornaments.map((o) => (
        <OrnamentMesh
          key={o.id}
          ornament={o}
          selected={selection?.type === 'ornament' && selection.id === o.id}
          onPick={(x) => select({ type: 'ornament', id: x.id })}
        />
      ))}
      {SLOTS.map((p, i) =>
        taken.has(i) ? null : (
          <SlotMarker
            key={i}
            position={p.position}
            selected={selection?.type === 'slot' && selection.slot === i}
            onPick={() => select({ type: 'slot', slot: i })}
          />
        ),
      )}
    </>
  )
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export function Scene() {
  const select = useTree((s) => s.select)
  const [lost, setLost] = useState(false)
  const supported = useMemo(hasWebGL, [])
  const coarse = useMemo(() => window.matchMedia('(pointer: coarse)').matches, [])

  if (!supported || lost) {
    return (
      <div className="scene-fallback" role="alert">
        <h2>The 3D tree needs WebGL</h2>
        <p>{lost ? 'The graphics context was lost.' : 'This browser cannot show 3D.'} Reload the page, or open it in Chrome or Safari.</p>
      </div>
    )
  }

  return (
    <Canvas
      className="scene"
      dpr={[1, 1.5]}
      camera={{ fov: 35, near: 0.1, far: 120, position: [0, HOME.y, HOME.z] }}
      gl={{ powerPreference: 'high-performance' }}
      onPointerMissed={() => select(null)}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setLost(true))}
    >
      <color attach="background" args={['#1d2b2a']} />
      <fog attach="fog" args={['#1d2b2a', 22, 40]} />
      <hemisphereLight args={['#ffe2b8', '#4a2f1d', 0.9]} />
      <directionalLight position={[5, 9, 7]} intensity={1.1} color="#ffd9a8" />
      <pointLight position={[0, 3, 2.5]} intensity={14} distance={9} color="#ffb768" />
      <Suspense fallback={null}>
        <Room />
        <Turntable>
          <group scale={TREE_SCALE}>
            <Tree />
            <Ornaments />
          </group>
        </Turntable>
      </Suspense>
      <CameraRig />
      <EffectComposer multisampling={coarse ? 0 : 4}>
        <Bloom mipmapBlur luminanceThreshold={0.9} intensity={0.8} radius={0.7} />
        <Vignette offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  )
}
