import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CatmullRomCurve3, Color, InstancedMesh, MathUtils, Matrix4, TubeGeometry, Vector3 } from 'three'
import type { LightsId } from '../lib/catalog'
import lightData from '../lib/lightPath.generated.json'

/** Bulb positions follow a spiral laid over the real foliage (scripts/make-light-path.mjs). */
const BULBS = lightData.bulbs as [number, number, number][]
const PATH = lightData.path as [number, number, number][]

/** Colours above 1 are intentional: the bloom pass only picks up what is brighter than the threshold. */
const GLOW = 2.2

const WARM = new Color('#ffb860')
const ICE = new Color('#cfe8ff')
const ROSE = new Color('#ff6f9f')
const GOLD = new Color('#ffc247')

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Paint = (i: number, t: number, out: Color) => void

const PAINTERS: Record<Exclude<LightsId, 'off'>, Paint> = {
  // Everything glows together and breathes slowly, each bulb a touch out of step.
  warm: (i, t, out) => {
    const k = 0.78 + 0.22 * Math.sin(t * 1.3 + i * 0.35)
    out.copy(WARM).multiplyScalar(GLOW * k)
  },
  // Colours travel up the spiral.
  rainbow: (i, t, out) => {
    out.setHSL(((i / BULBS.length) * 3 - t * 0.12) % 1, 0.9, 0.55).multiplyScalar(GLOW * 0.9)
  },
  // Cool white that sparkles: each bulb has its own rhythm and mostly rests dim.
  icy: (i, t, out) => {
    const s = Math.sin(t * (1.1 + (i % 7) * 0.23) + i * 1.9)
    const k = 0.25 + 0.85 * Math.pow(Math.max(0, s), 3)
    out.copy(ICE).multiplyScalar(GLOW * (0.35 + k))
  },
  // Pink and gold bulbs take turns.
  rose: (i, t, out) => {
    const pink = i % 2 === 0
    const phase = Math.sin(t * 1.6) * (pink ? 1 : -1)
    const k = MathUtils.smoothstep(phase, -0.35, 0.35)
    out.copy(pink ? ROSE : GOLD).multiplyScalar(GLOW * (0.3 + 0.8 * k))
  },
}

/** A string of lights wound round the tree. The wire is drawn once; only the bulb colours change per frame. */
export function TreeLights({ mode }: { mode: LightsId }) {
  const bulbs = useRef<InstancedMesh>(null)
  const still = useMemo(reducedMotion, [])
  const scratch = useMemo(() => new Color(), [])

  const wire = useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(PATH.map((p) => new Vector3(...p))), 240, 0.012, 5, false),
    [],
  )
  useEffect(() => () => wire.dispose(), [wire])

  const paint = mode === 'off' ? null : PAINTERS[mode]
  const shown = paint !== null

  // The bulbs only exist while a mode is on, so their positions are set each time they appear.
  useLayoutEffect(() => {
    const mesh = bulbs.current
    if (!mesh) return
    const m = new Matrix4()
    BULBS.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])))
    mesh.instanceMatrix.needsUpdate = true
  }, [shown])

  // Repaint straight away when the mode changes, so a still screen (reduced motion) is never left stale.
  useLayoutEffect(() => {
    const mesh = bulbs.current
    if (!mesh || !paint) return
    for (let i = 0; i < BULBS.length; i++) {
      paint(i, 0, scratch)
      mesh.setColorAt(i, scratch)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [paint, scratch])

  useFrame(({ clock }) => {
    const mesh = bulbs.current
    if (!mesh || !paint || still) return
    const t = clock.elapsedTime
    for (let i = 0; i < BULBS.length; i++) {
      paint(i, t, scratch)
      mesh.setColorAt(i, scratch)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  if (!paint) return null
  return (
    <group>
      <mesh geometry={wire}>
        <meshStandardMaterial color="#16301f" roughness={0.7} />
      </mesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, BULBS.length]} frustumCulled={false}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
