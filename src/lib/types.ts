export type Role = 'S' | 'G'

export interface Ornament {
  id: string
  slot: number
  owner_id: string
  placed_by: Role
  kind: string
  color: string | null
  has_wish: boolean
  /** True while an optimistic insert is waiting for the server. Never stored. */
  pending?: boolean
}

export interface Note {
  ornament_id: string
  owner_id: string
  body: string
}

export interface TreeState {
  /** Server time in ms since epoch. */
  nowMs: number
  revealAtMs: number
  role: Role | null
}

export interface OrnamentPatch {
  kind?: string
  color?: string | null
  slot?: number
}

/** What the tree wears and what stands at its foot. Both are shared, and either of you can change them. */
export interface TreeStyle {
  lights: string
  foot: string
}

export class UserFacingError extends Error {}
