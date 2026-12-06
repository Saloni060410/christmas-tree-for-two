import raw from './slots.generated.json'

// The 50 fixed ornament places. They are generated from the tree model in Blender: each one sits just
// outside a branch tip so the ornament hangs free. Positions are in tree units (the tree is
// TREE_HEIGHT tall, base at y = 0, trunk on the y axis).

export interface SlotPoint {
  position: [number, number, number]
  /** Rotation about Y that turns the ornament's front away from the trunk. */
  yaw: number
}

export const TREE_HEIGHT: number = raw.treeHeight

export const SLOTS: SlotPoint[] = raw.slots.map((s) => ({
  position: s.p as [number, number, number],
  yaw: s.yaw,
}))
