// The 50 fixed ornament places. They are computed from the tree tiers so they always sit on the
// foliage. If the tree model is replaced, update TIERS to match its tiers.

export interface Tier {
  baseY: number
  height: number
  radius: number
  count: number
}

export const TIERS: Tier[] = [
  { baseY: 0.75, height: 1.7, radius: 2.15, count: 11 },
  { baseY: 1.55, height: 1.6, radius: 1.85, count: 10 },
  { baseY: 2.3, height: 1.5, radius: 1.58, count: 9 },
  { baseY: 3.0, height: 1.4, radius: 1.3, count: 8 },
  { baseY: 3.65, height: 1.3, radius: 1.02, count: 7 },
  { baseY: 4.25, height: 1.25, radius: 0.75, count: 5 },
]

export interface SlotPoint {
  position: [number, number, number]
  /** Outward direction, used to turn the ornament away from the trunk. */
  normal: [number, number, number]
}

/** Ornaments hang from the tier rims, where nothing sits underneath them. Rings alternate between
 *  two heights so they zigzag instead of forming straight lines. */
function buildSlots(): SlotPoint[] {
  const out: SlotPoint[] = []
  TIERS.forEach((t, ti) => {
    for (let j = 0; j < t.count; j++) {
      const theta = (j / t.count) * Math.PI * 2 + ti * 0.9
      const high = j % 2 === 1
      const f = high ? 0.22 : 0.07
      const outward = high ? 0.38 : 0.16
      const r = t.radius * (1 - f) + outward
      const [cx, cz] = [Math.cos(theta), Math.sin(theta)]
      const len = Math.hypot(cx, 0.35, cz)
      out.push({
        position: [r * cx, t.baseY + f * t.height + 0.05, r * cz],
        normal: [cx / len, 0.35 / len, cz / len],
      })
    }
  })
  return out
}

export const SLOTS: SlotPoint[] = buildSlots()
