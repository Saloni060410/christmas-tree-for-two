import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Mesh, MeshStandardMaterial } from 'three'
import { MODEL_URL } from './models'

/** The tree from public/models/tree.glb, in tree units with the base at y = 0. The topper gets its own
 *  material so it can glow without lighting up the foliage. */
export function Tree() {
  const { scene } = useGLTF(MODEL_URL.tree)
  const root = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((o) => {
      if (!(o instanceof Mesh)) return
      const m = (o.material as MeshStandardMaterial).clone()
      if (o.name.toLowerCase().includes('star')) {
        m.emissive.set('#ffb938')
        m.emissiveIntensity = 0.9
      }
      o.material = m
    })
    return copy
  }, [scene])

  useEffect(
    () => () => {
      root.traverse((o) => {
        if (o instanceof Mesh) (o.material as MeshStandardMaterial).dispose()
      })
    },
    [root],
  )
  return <primitive object={root} />
}
