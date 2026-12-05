import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { CameraControls } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import type CameraControlsImpl from 'camera-controls'
import { SLOTS } from '../lib/slots'
import { useTree } from '../state/store'
import { OrnamentMesh } from './OrnamentMesh'
import { Room } from './Room'
import { SlotMarker } from './SlotMarker'
import { Tree } from './Tree'

const HOME = { pos: [0, 3.6, 12.5], target: [0, 3.0, 0] } as const

function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null)
  const selection = useTree((s) => s.selection)
  const ornaments = useTree((s) => s.ornaments)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    c.setLookAt(...HOME.pos, ...HOME.target, false)
  }, [])

  useEffect(() => {
    const c = ref.current
    if (!c) return
    let slot: number | null = null
    if (selection?.type === 'slot') slot = selection.slot
    if (selection?.type === 'ornament') slot = ornaments.find((o) => o.id === selection.id)?.slot ?? null
    if (slot === null) return
    const [x, y, z] = SLOTS[slot].position
    const az = Math.atan2(x, z)
    const dist = 9.5
    c.setLookAt(Math.sin(az) * dist, y + 0.6, Math.cos(az) * dist, x * 0.6, y, z * 0.6, true)
  }, [selection, ornaments])

  return (
    <CameraControls
      ref={ref}
      minDistance={5}
      maxDistance={16}
      minPolarAngle={0.9}
      maxPolarAngle={1.7}
      smoothTime={0.35}
      truckSpeed={0}
      dollySpeed={0.6}
    />
  )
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
      camera={{ fov: 35, near: 0.1, far: 80, position: [...HOME.pos] }}
      gl={{ powerPreference: 'high-performance' }}
      onPointerMissed={() => select(null)}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setLost(true))}
    >
      <color attach="background" args={['#1d2b2a']} />
      <fog attach="fog" args={['#1d2b2a', 22, 40]} />
      <hemisphereLight args={['#ffe2b8', '#4a2f1d', 0.9]} />
      <directionalLight position={[5, 9, 7]} intensity={1.1} color="#ffd9a8" />
      <pointLight position={[0, 3, 2.5]} intensity={14} distance={9} color="#ffb768" />
      <Room />
      <Tree />
      <Ornaments />
      <CameraRig />
      <EffectComposer multisampling={coarse ? 0 : 4}>
        <Bloom mipmapBlur luminanceThreshold={0.9} intensity={0.8} radius={0.7} />
        <Vignette offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  )
}
