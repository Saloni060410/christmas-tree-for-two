import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { MathUtils, Vector3, type Group } from 'three'
import { asFoot, asLights, isTintable } from '../lib/catalog'
import { SLOTS } from '../lib/slots'
import { useTree } from '../state/store'
import { FootDecor } from './FootDecor'
import { GhostOrnament, OrnamentMesh } from './OrnamentMesh'
import { Room } from './Room'
import { SlotMarker } from './SlotMarker'
import { Tree } from './Tree'
import { TreeLights } from './TreeLights'

/** The tree model is 8 units tall. At 0.85 it fits on the rug and under the room's top edge. */
const TREE_SCALE = 0.85

/** The camera looks into the room's corner from the open side, so walls and floor fill the frame. */
const VIEW = { yaw: 0.5, dist: 16.2, y: 4.6, tx: 0, ty: 3.6, tz: 0, near: 10.5 }
/** With a side panel open on a wide screen, the view slides over so the tree sits in the free space
 *  to the left of it. The distances differ so the tree is the same size in both views. */
const VIEW_PANEL = { ...VIEW, dist: 15, y: 4.4, tx: 2.2, tz: -1.2 }
/** On a phone the two rows of buttons sit over the top of the screen, so the tree sits a little lower. */
const VIEW_PHONE = { ...VIEW, dist: 18, ty: 4.6 }
const view = () => {
  if (window.innerWidth <= 760) return VIEW_PHONE
  return useTree.getState().panel !== null ? VIEW_PANEL : VIEW
}

/** Slot angle seen from above, measured from +Z towards +X. */
const slotAngle = (slot: number) => Math.atan2(SLOTS[slot].position[0], SLOTS[slot].position[2])

function selectedSlot(): number | null {
  const { selection, ornaments } = useTree.getState()
  if (selection?.type === 'slot') return selection.slot
  if (selection?.type === 'ornament') return ornaments.find((o) => o.id === selection.id)?.slot ?? null
  return null
}

/** Drag sideways to spin the tree. Picking a slot or an ornament turns it to face the camera. */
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
    // Face the slot towards the camera, taking the nearest equivalent angle so it never spins the long way.
    const want = view().yaw - slotAngle(slot)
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

/** Fixed camera that eases in towards the selected slot. */
function CameraRig() {
  const look = useRef(new Vector3(0, 3, 0))
  useFrame(({ camera }, dt) => {
    const v = view()
    const slot = selectedSlot()
    const sy = slot === null ? 0 : SLOTS[slot].position[1] * TREE_SCALE
    const pos: [number, number, number] =
      slot === null
        ? [v.tx + Math.sin(v.yaw) * v.dist, v.y, v.tz + Math.cos(v.yaw) * v.dist]
        : [Math.sin(v.yaw) * v.near, sy + 0.9, Math.cos(v.yaw) * v.near]
    const goal: [number, number, number] = slot === null ? [v.tx, v.ty, v.tz] : [0, sy, 0]
    const k = 1 - Math.exp(-dt * 4)
    camera.position.set(
      MathUtils.lerp(camera.position.x, pos[0], k),
      MathUtils.lerp(camera.position.y, pos[1], k),
      MathUtils.lerp(camera.position.z, pos[2], k),
    )
    look.current.set(
      MathUtils.lerp(look.current.x, goal[0], k),
      MathUtils.lerp(look.current.y, goal[1], k),
      MathUtils.lerp(look.current.z, goal[2], k),
    )
    camera.lookAt(look.current)
  })
  return null
}

function Ornaments() {
  const ornaments = useTree((s) => s.ornaments)
  const selection = useTree((s) => s.selection)
  const select = useTree((s) => s.select)
  const draft = useTree((s) => s.draft)
  const decorating = useTree((s) => s.panel === 'shelf' && s.shelfTab === 'ornaments')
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
      {selection?.type === 'slot' && (
        <GhostOrnament slot={selection.slot} kind={draft.kind} color={isTintable(draft.kind) ? draft.color : null} />
      )}
      {decorating &&
        SLOTS.map((p, i) =>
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

function Style() {
  const style = useTree((s) => s.style)
  return (
    <>
      <TreeLights mode={asLights(style.lights)} />
      <FootDecor kind={asFoot(style.foot)} />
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
  // Starts sharp and drops to normal resolution if the device cannot hold its frame rate.
  const [dpr, setDpr] = useState(1.5)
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
      dpr={[1, dpr]}
      camera={{ fov: 35, near: 0.1, far: 120, position: [Math.sin(VIEW.yaw) * VIEW.dist, VIEW.y, Math.cos(VIEW.yaw) * VIEW.dist] }}
      gl={{ powerPreference: 'high-performance' }}
      onPointerMissed={() => select(null)}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setLost(true))}
    >
      <PerformanceMonitor flipflops={3} onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} onFallback={() => setDpr(1)} />
      <color attach="background" args={['#1d2b2a']} />
      <fog attach="fog" args={['#1d2b2a', 22, 40]} />
      <hemisphereLight args={['#ffe2b8', '#4a2f1d', 1.1]} />
      <ambientLight intensity={0.35} color="#ffe9d0" />
      <directionalLight position={[5, 9, 7]} intensity={1.1} color="#ffd9a8" />
      <pointLight position={[0, 3, 2.5]} intensity={14} distance={9} color="#ffb768" />
      <Suspense fallback={null}>
        <Room />
        <Turntable>
          <group scale={TREE_SCALE}>
            <Tree />
            <Style />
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
