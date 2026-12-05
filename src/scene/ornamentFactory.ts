import {
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { LETTER_KIND } from '../lib/catalog'

/** Distance from the slot point down to the ornament's centre, so it hangs from the tree. */
export const HANG = 0.24

export interface BuiltOrnament {
  group: Group
  /** Material whose emissive drives the wish glow. */
  glowMaterial: MeshStandardMaterial
  dispose(): void
}

const GOLD = '#e9b44c'

function extrude(shape: Shape, depth: number, geometry: BufferGeometry[]): ExtrudeGeometry {
  const g = new ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: depth * 0.45, bevelSize: depth * 0.4, bevelSegments: 3,
  })
  g.center()
  geometry.push(g)
  return g
}

function starShape(outer: number, inner: number): Shape {
  const s = new Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  s.closePath()
  return s
}

function heartShape(): Shape {
  const s = new Shape()
  s.moveTo(5, 5)
  s.bezierCurveTo(5, 5, 4, 0, 0, 0)
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7)
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19)
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7)
  s.bezierCurveTo(16, 7, 16, 0, 10, 0)
  s.bezierCurveTo(7, 0, 5, 5, 5, 5)
  return s
}

function sockShape(): Shape {
  const s = new Shape()
  s.moveTo(-0.08, 0.2)
  s.lineTo(0.08, 0.2)
  s.lineTo(0.08, -0.04)
  s.quadraticCurveTo(0.12, -0.1, 0.22, -0.1)
  s.quadraticCurveTo(0.27, -0.1, 0.27, -0.16)
  s.quadraticCurveTo(0.27, -0.22, 0.2, -0.22)
  s.lineTo(-0.02, -0.22)
  s.quadraticCurveTo(-0.08, -0.22, -0.08, -0.14)
  s.closePath()
  return s
}

export function buildOrnament(kind: string, color: string | null): BuiltOrnament {
  const geos: BufferGeometry[] = []
  const mats: Material[] = []
  const base = new Color(color ?? '#c1272d')
  const body = new MeshStandardMaterial({ color: base, roughness: 0.42, metalness: 0.25, emissive: base, emissiveIntensity: 0 })
  const gold = new MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 0.7 })
  mats.push(body, gold)

  const group = new Group()
  const add = (g: BufferGeometry, m: Material, x = 0, y = 0, z = 0): Mesh => {
    geos.push(g)
    const mesh = new Mesh(g, m)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  const loop = (y: number) => add(new TorusGeometry(0.035, 0.009, 8, 16), gold, 0, y).rotateY(0.6)

  switch (kind) {
    case 'star':
      add(extrude(starShape(0.24, 0.11), 0.07, geos), body).rotation.z = 0.05
      break
    case 'heart': {
      const g = extrude(heartShape(), 0.9, geos)
      g.rotateZ(Math.PI)
      g.scale(0.0125, 0.0125, 0.0125)
      add(g, body, 0, -0.01)
      break
    }
    case 'bell': {
      const profile = [[0.001, 0.15], [0.05, 0.14], [0.1, 0.07], [0.13, -0.03], [0.17, -0.12], [0.2, -0.15], [0.17, -0.16]]
      const lathe = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 28)
      add(lathe, body)
      body.side = DoubleSide
      add(new SphereGeometry(0.04, 12, 12), gold, 0, -0.17)
      break
    }
    case 'candy': {
      const pts: Vector3[] = [new Vector3(0, -0.2, 0), new Vector3(0, -0.08, 0), new Vector3(0, 0.06, 0)]
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI - (i / 8) * Math.PI
        pts.push(new Vector3(0.085 + Math.cos(a) * 0.085, 0.09 + Math.sin(a) * 0.1 + 0.03, 0))
      }
      const tube = new TubeGeometry(new CatmullRomCurve3(pts), 60, 0.028, 10)
      const colors: number[] = []
      const ring = 11
      const stripe = new Color('#fbf3e6')
      for (let i = 0; i < tube.attributes.position.count; i++) {
        const c = Math.floor(i / ring / 4) % 2 === 0 ? base : stripe
        colors.push(c.r, c.g, c.b)
      }
      tube.setAttribute('color', new Float32BufferAttribute(colors, 3))
      const candyMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: base, emissiveIntensity: 0 })
      mats.push(candyMat)
      add(tube, candyMat, -0.08, 0, 0)
      return finish(group, candyMat, geos, mats)
    }
    case 'gingerbread': {
      const cookie = new MeshStandardMaterial({ color: base, roughness: 0.7, emissive: base, emissiveIntensity: 0 })
      const icing = new MeshStandardMaterial({ color: '#fff8ec', roughness: 0.5 })
      mats.push(cookie, icing)
      add(new SphereGeometry(0.07, 14, 14), cookie, 0, 0.13)
      add(new CapsuleGeometry(0.075, 0.13, 6, 12), cookie, 0, -0.02)
      add(new CapsuleGeometry(0.03, 0.14, 4, 8), cookie, -0.14, 0.02).rotateZ(0.9)
      add(new CapsuleGeometry(0.03, 0.14, 4, 8), cookie, 0.14, 0.02).rotateZ(-0.9)
      add(new CapsuleGeometry(0.035, 0.1, 4, 8), cookie, -0.05, -0.17)
      add(new CapsuleGeometry(0.035, 0.1, 4, 8), cookie, 0.05, -0.17)
      for (const y of [0.02, -0.05]) add(new SphereGeometry(0.016, 8, 8), icing, 0, y, 0.07)
      return finish(group, cookie, geos, mats)
    }
    case 'snowflake':
      for (let i = 0; i < 3; i++) {
        const arm = add(new CapsuleGeometry(0.014, 0.4, 4, 8), body)
        arm.rotation.z = (i * Math.PI) / 3
        for (const s of [1, -1]) {
          const twig = add(new CapsuleGeometry(0.01, 0.09, 3, 6), body)
          twig.position.set(-Math.sin(arm.rotation.z) * 0.12 * s, Math.cos(arm.rotation.z) * 0.12 * s, 0)
          twig.rotation.z = arm.rotation.z + (s > 0 ? 0.9 : -0.9)
        }
      }
      break
    case 'sock': {
      add(extrude(sockShape(), 0.1, geos), body, 0, 0)
      const cuff = new MeshStandardMaterial({ color: '#fbf3e6', roughness: 0.9 })
      mats.push(cuff)
      add(new CylinderGeometry(0.115, 0.115, 0.07, 16), cuff, 0, 0.17).scale.set(1.0, 1, 0.55)
      break
    }
    case LETTER_KIND: {
      const paper = new MeshStandardMaterial({ color: base, roughness: 0.8, emissive: base, emissiveIntensity: 0 })
      const seal = new MeshStandardMaterial({ color: '#b3262c', roughness: 0.35 })
      mats.push(paper, seal)
      add(extrude(new Shape().moveTo(-0.22, -0.14).lineTo(0.22, -0.14).lineTo(0.22, 0.14).lineTo(-0.22, 0.14).closePath(), 0.05, geos), paper)
      const flap = new Shape().moveTo(-0.22, 0.14).lineTo(0.22, 0.14).lineTo(0, -0.04).closePath()
      add(extrude(flap, 0.03, geos), paper, 0, 0.06, 0.05).scale.setScalar(0.98)
      add(new CylinderGeometry(0.04, 0.04, 0.02, 16), seal, 0, 0.0, 0.085).rotation.x = Math.PI / 2
      loop(0.2)
      return finish(group, paper, geos, mats)
    }
    default:
      add(new SphereGeometry(0.17, 28, 22), body, 0, -0.02)
      add(new CylinderGeometry(0.05, 0.05, 0.06, 14), gold, 0, 0.16)
      break
  }

  if (kind !== LETTER_KIND) loop(kind === 'star' ? 0.27 : 0.22)
  return finish(group, body, geos, mats)
}

function finish(group: Group, glowMaterial: MeshStandardMaterial, geos: BufferGeometry[], mats: Material[]): BuiltOrnament {
  group.position.y = -HANG
  const wrapper = new Group()
  wrapper.add(group)
  return {
    group: wrapper,
    glowMaterial,
    dispose() {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
