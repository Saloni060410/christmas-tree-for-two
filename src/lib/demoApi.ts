// Dev-only, in-memory stand-in so the screens can be tried without logging in.
// Open http://localhost:5173/?demo  (add &reveal to see the 25 Dec state, &sample for a few example ornaments).
// It is never imported by production builds: getApi() guards it with import.meta.env.DEV.
import type { TreeApi } from './api'
import { UserFacingError, type Note, type Ornament, type Role, type TreeStyle } from './types'

const ME = 'demo-me'
const THEM = 'demo-them'

export function createDemoApi(): TreeApi {
  const revealed = new URLSearchParams(location.search).has('reveal')
  const revealAtMs = revealed ? Date.now() - 1000 : Date.parse('2026-12-25T00:00:00+05:30')
  const role: Role = 'S'

  let seq = 0
  const mk = (slot: number, owner: string, by: Role, kind: string, color: string, wish?: string): Ornament => {
    const o: Ornament = { id: `demo-${seq++}`, slot, owner_id: owner, placed_by: by, kind, color, has_wish: !!wish }
    if (wish) notes.set(o.id, { ornament_id: o.id, owner_id: owner, body: wish })
    return o
  }
  const notes = new Map<string, Note>()
  const sample = new URLSearchParams(location.search).has('sample')
  const ornaments: Ornament[] = !sample ? [] : [
    mk(0, ME, 'S', 'ball', '#c1272d'),
    mk(4, ME, 'S', 'star', '#e9b44c', 'Dinner at that tiny ramen place, no phones.'),
    mk(13, ME, 'S', 'letter', '#f4ecdc', 'Dear Gurpreet, you make every ordinary day feel like a small holiday.'),
    mk(7, THEM, 'G', 'heart', '#e58aa0', 'A slow morning with you and nowhere to be.'),
    mk(22, THEM, 'G', 'bell', '#e9b44c'),
    mk(30, THEM, 'G', 'candy', '#c1272d', 'Learn to make your favourite pasta together.'),
    mk(41, THEM, 'G', 'santa', '#c9772b'),
    mk(18, ME, 'S', 'snowman', '#f4ecdc', 'Build a very ugly snowman with you.'),
    mk(27, THEM, 'G', 'bow', '#e58aa0'),
  ]
  const style: TreeStyle = { lights: 'off', foot: 'off' }
  const listeners = new Set<() => void>()
  const ping = () => listeners.forEach((l) => l())
  const canRead = (n: Note) => n.owner_id === ME || Date.now() >= revealAtMs

  return {
    getUserId: async () => ME,
    onAuthChange: () => () => {},
    signIn: async () => {},
    signUp: async () => {},
    signOut: async () => {},
    loadState: async () => ({ nowMs: Date.now(), revealAtMs, role }),
    loadOrnaments: async () => ornaments.map((o) => ({ ...o })),
    loadNotes: async () => [...notes.values()].filter(canRead),
    async placeOrnament(slot, kind, color) {
      await new Promise((r) => setTimeout(r, 250))
      if (ornaments.some((o) => o.slot === slot)) throw new UserFacingError('Someone already took that spot.')
      const o = mk(slot, ME, role, kind, color ?? '#c1272d')
      ornaments.push(o)
      return { ...o }
    },
    async updateOrnament(id, patch) {
      const o = ornaments.find((x) => x.id === id)
      if (o) Object.assign(o, patch)
      ping()
    },
    async removeOrnament(id) {
      const i = ornaments.findIndex((x) => x.id === id)
      if (i >= 0) ornaments.splice(i, 1)
      notes.delete(id)
      ping()
    },
    async saveNote(ornamentId, body) {
      notes.set(ornamentId, { ornament_id: ornamentId, owner_id: ME, body })
      const o = ornaments.find((x) => x.id === ornamentId)
      if (o) o.has_wish = true
    },
    async removeNote(ornamentId) {
      notes.delete(ornamentId)
      const o = ornaments.find((x) => x.id === ornamentId)
      if (o) o.has_wish = false
    },
    loadStyle: async () => ({ ...style }),
    async saveStyle(patch) {
      Object.assign(style, patch)
      ping()
    },
    subscribe(onChange) {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
  }
}
