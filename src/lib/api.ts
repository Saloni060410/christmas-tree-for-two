import type { Note, Ornament, OrnamentPatch, TreeState, TreeStyle } from './types'

export interface TreeApi {
  getUserId(): Promise<string | null>
  onAuthChange(cb: (userId: string | null) => void): () => void
  signIn(email: string, password: string): Promise<void>
  signUp(email: string, password: string): Promise<void>
  signOut(): Promise<void>

  loadState(): Promise<TreeState>
  loadOrnaments(): Promise<Ornament[]>
  /** Your own notes always. The other person's only after the reveal (enforced by the database). */
  loadNotes(): Promise<Note[]>
  placeOrnament(slot: number, kind: string, color: string | null): Promise<Ornament>
  updateOrnament(id: string, patch: OrnamentPatch): Promise<void>
  removeOrnament(id: string): Promise<void>
  saveNote(ornamentId: string, body: string): Promise<void>
  removeNote(ornamentId: string): Promise<void>
  loadStyle(): Promise<TreeStyle>
  saveStyle(patch: Partial<TreeStyle>): Promise<void>
  /** Calls back when an ornament or the tree style changes, from either of you. */
  subscribe(onChange: () => void): () => void
}

let cached: Promise<TreeApi> | null = null

/** Picks the real backend, or the in-memory demo when running `npm run dev` with ?demo. */
export function getApi(): Promise<TreeApi> {
  if (!cached) {
    const wantsDemo = import.meta.env.DEV && new URLSearchParams(location.search).has('demo')
    cached = wantsDemo
      ? import('./demoApi').then((m) => m.createDemoApi())
      : import('./supabaseApi').then((m) => m.createSupabaseApi())
  }
  return cached
}
