import { create } from 'zustand'
import { getApi } from '../lib/api'
import { DEFAULT_COLOR, KINDS } from '../lib/catalog'
import { UserFacingError, type Ornament, type Role, type TreeStyle } from '../lib/types'

export type Selection = { type: 'slot'; slot: number } | { type: 'ornament'; id: string } | null
export type Panel = 'shelf' | 'wishes' | null
/** What the shelf is showing. The spots on the tree only appear on the ornaments tab. */
export type ShelfTab = 'ornaments' | 'lights' | 'foot'
export type Phase = 'boot' | 'signed-out' | 'loading' | 'ready' | 'error'

interface Store {
  phase: Phase
  error: string | null
  userId: string | null
  role: Role | null
  ornaments: Ornament[]
  notes: Record<string, string>
  revealAtMs: number
  clockOffsetMs: number
  selection: Selection
  toast: { id: number; text: string } | null
  introDone: boolean
  /** The ornament chosen on the shelf, waiting for a slot. */
  draft: { kind: string; color: string }
  /** Right-hand panel. While it shows the shelf, the empty spots on the tree are visible. */
  panel: Panel
  shelfTab: ShelfTab
  /** Lights and foot decoration, shared by both of you. */
  style: TreeStyle

  boot(): Promise<void>
  signOut(): Promise<void>
  refreshOrnaments(): Promise<void>
  refreshNotes(): Promise<void>
  refreshStyle(): Promise<void>
  select(sel: Selection): void
  setPanel(panel: Panel): void
  setShelfTab(tab: ShelfTab): void
  setStyle(patch: Partial<TreeStyle>): Promise<void>
  setDraft(patch: Partial<{ kind: string; color: string }>): void
  say(text: string): void
  finishIntro(): void
  place(slot: number, kind: string, color: string | null, body: string): Promise<void>
  recolor(id: string, kind: string, color: string | null): Promise<void>
  remove(id: string): Promise<void>
  saveNote(id: string, body: string): Promise<boolean>
  deleteNote(id: string): Promise<boolean>
}

const message = (e: unknown) => (e instanceof UserFacingError ? e.message : 'Something went wrong. Try again.')
let stopLive: (() => void) | null = null
let toastSeq = 0

export const useTree = create<Store>((set, get) => {
  const fail = (e: unknown) => get().say(message(e))

  async function load(userId: string) {
    const api = await getApi()
    set({ userId, phase: 'loading', error: null })
    try {
      const [state, ornaments, notes, style] = await Promise.all([api.loadState(), api.loadOrnaments(), api.loadNotes(), api.loadStyle()])
      if (!state.role) throw new UserFacingError('This tree is private.')
      set({
        role: state.role,
        revealAtMs: state.revealAtMs,
        clockOffsetMs: state.nowMs - Date.now(),
        ornaments,
        notes: Object.fromEntries(notes.map((n) => [n.ornament_id, n.body])),
        style,
        phase: 'ready',
      })
      stopLive?.()
      stopLive = api.subscribe(() => {
        void get().refreshOrnaments()
        void get().refreshStyle()
      })
    } catch (e) {
      set({ phase: 'error', error: message(e) })
    }
  }

  return {
    phase: 'boot',
    error: null,
    userId: null,
    role: null,
    ornaments: [],
    notes: {},
    revealAtMs: Number.POSITIVE_INFINITY,
    clockOffsetMs: 0,
    selection: null,
    toast: null,
    introDone: false,
    draft: { kind: KINDS[0].id, color: DEFAULT_COLOR },
    panel: null,
    shelfTab: 'ornaments',
    style: { lights: 'off', foot: 'off' },

    async boot() {
      try {
        const api = await getApi()
        api.onAuthChange((uid) => {
          if (uid && get().userId !== uid) void load(uid)
          if (!uid) {
            stopLive?.()
            set({ phase: 'signed-out', userId: null, role: null, ornaments: [], notes: {}, style: { lights: 'off', foot: 'off' }, selection: null, introDone: false })
          }
        })
        const uid = await api.getUserId()
        if (uid && get().userId !== uid) await load(uid)
        else if (!uid) set({ phase: 'signed-out' })
      } catch (e) {
        set({ phase: 'error', error: message(e) })
      }
    },

    async signOut() {
      await (await getApi()).signOut()
    },

    async refreshOrnaments() {
      try {
        const fresh = await (await getApi()).loadOrnaments()
        const pending = get().ornaments.filter((o) => o.pending && !fresh.some((f) => f.slot === o.slot))
        set({ ornaments: [...fresh, ...pending] })
      } catch (e) {
        fail(e)
      }
    },

    async refreshNotes() {
      try {
        const notes = await (await getApi()).loadNotes()
        set({ notes: Object.fromEntries(notes.map((n) => [n.ornament_id, n.body])) })
      } catch (e) {
        fail(e)
      }
    },

    async refreshStyle() {
      try {
        set({ style: await (await getApi()).loadStyle() })
      } catch (e) {
        fail(e)
      }
    },

    select: (selection) => set({ selection }),
    setPanel: (panel) =>
      set((s) => ({
        panel,
        // Spots are only offered while the shelf is open, so a half-made choice goes with it.
        selection: panel !== 'shelf' && s.selection?.type === 'slot' ? null : s.selection,
      })),
    setShelfTab: (shelfTab) =>
      set((s) => ({ shelfTab, selection: shelfTab !== 'ornaments' && s.selection?.type === 'slot' ? null : s.selection })),
    async setStyle(patch) {
      const before = get().style
      set({ style: { ...before, ...patch } })
      try {
        await (await getApi()).saveStyle(patch)
      } catch (e) {
        set({ style: before })
        fail(e)
      }
    },
    setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
    finishIntro: () => set({ introDone: true }),
    say: (text) => set({ toast: { id: ++toastSeq, text } }),

    async place(slot, kind, color, body) {
      const { userId, role } = get()
      if (!userId || !role) return
      const temp: Ornament = {
        id: `pending-${slot}`, slot, owner_id: userId, placed_by: role, kind, color, has_wish: body.length > 0, pending: true,
      }
      set((s) => ({ ornaments: [...s.ornaments, temp], selection: { type: 'ornament', id: temp.id } }))
      try {
        const api = await getApi()
        const real = await api.placeOrnament(slot, kind, color)
        let hasWish = false
        if (body) {
          try {
            await api.saveNote(real.id, body)
            hasWish = true
          } catch (e) {
            fail(e)
          }
        }
        set((s) => ({
          ornaments: s.ornaments.map((o) => (o.id === temp.id ? { ...real, has_wish: hasWish } : o)),
          notes: hasWish ? { ...s.notes, [real.id]: body } : s.notes,
          selection: s.selection?.type === 'ornament' && s.selection.id === temp.id ? { type: 'ornament', id: real.id } : s.selection,
        }))
      } catch (e) {
        set((s) => ({ ornaments: s.ornaments.filter((o) => o.id !== temp.id), selection: null }))
        fail(e)
        void get().refreshOrnaments()
      }
    },

    async recolor(id, kind, color) {
      const before = get().ornaments
      set({ ornaments: before.map((o) => (o.id === id ? { ...o, kind, color } : o)) })
      try {
        await (await getApi()).updateOrnament(id, { kind, color })
      } catch (e) {
        set({ ornaments: before })
        fail(e)
      }
    },

    async remove(id) {
      const { ornaments, notes } = get()
      const { [id]: _gone, ...rest } = notes
      set({ ornaments: ornaments.filter((o) => o.id !== id), notes: rest, selection: null })
      try {
        await (await getApi()).removeOrnament(id)
      } catch (e) {
        set({ ornaments, notes })
        fail(e)
      }
    },

    async saveNote(id, body) {
      const { ornaments, notes } = get()
      set({
        notes: { ...notes, [id]: body },
        ornaments: ornaments.map((o) => (o.id === id ? { ...o, has_wish: true } : o)),
      })
      try {
        await (await getApi()).saveNote(id, body)
        return true
      } catch (e) {
        set({ ornaments, notes })
        fail(e)
        return false
      }
    },

    async deleteNote(id) {
      const { ornaments, notes } = get()
      const { [id]: _gone, ...rest } = notes
      set({ notes: rest, ornaments: ornaments.map((o) => (o.id === id ? { ...o, has_wish: false } : o)) })
      try {
        await (await getApi()).removeNote(id)
        return true
      } catch (e) {
        set({ ornaments, notes })
        fail(e)
        return false
      }
    },
  }
})
