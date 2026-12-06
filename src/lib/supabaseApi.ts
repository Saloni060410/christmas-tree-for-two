import { createClient, type PostgrestError } from '@supabase/supabase-js'
import type { TreeApi } from './api'
import { UserFacingError, type Note, type Ornament, type Role, type TreeState, type TreeStyle } from './types'

const COLUMNS = 'id, slot, owner_id, placed_by, kind, color, has_wish'

function explain(error: PostgrestError | { message: string; code?: string }): UserFacingError {
  const code = 'code' in error ? error.code : undefined
  if (code === '23505') return new UserFacingError('Someone already took that spot. Pick another one.')
  if (code === '42501') return new UserFacingError('That is not allowed right now.')
  return new UserFacingError(error.message || 'Something went wrong. Try again.')
}

export function createSupabaseApi(): TreeApi {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new UserFacingError('Missing Supabase settings. Copy .env.example to .env and fill it in.')
  }
  const db = createClient(url, key)

  return {
    async getUserId() {
      const { data } = await db.auth.getSession()
      return data.session?.user.id ?? null
    },
    onAuthChange(cb) {
      const { data } = db.auth.onAuthStateChange((_event, session) => cb(session?.user.id ?? null))
      return () => data.subscription.unsubscribe()
    },
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password })
      if (error) throw new UserFacingError(error.message)
    },
    async signUp(email, password) {
      const { data, error } = await db.auth.signUp({ email, password })
      if (error) throw new UserFacingError(error.message)
      if (!data.session) {
        throw new UserFacingError('Account created. Check your email to confirm it, then sign in.')
      }
    },
    async signOut() {
      await db.auth.signOut()
    },

    async loadState(): Promise<TreeState> {
      const { data, error } = await db.rpc('get_state')
      if (error) throw explain(error)
      const s = data as { now: string; reveal_at: string; role: Role | null }
      return { nowMs: Date.parse(s.now), revealAtMs: Date.parse(s.reveal_at), role: s.role }
    },
    async loadOrnaments() {
      const { data, error } = await db.from('ornaments').select(COLUMNS).order('slot')
      if (error) throw explain(error)
      return data as Ornament[]
    },
    async loadNotes() {
      const { data, error } = await db.from('ornament_notes').select('ornament_id, owner_id, body')
      if (error) throw explain(error)
      return data as Note[]
    },
    async placeOrnament(slot, kind, color) {
      const { data, error } = await db.from('ornaments').insert({ slot, kind, color }).select(COLUMNS).single()
      if (error) throw explain(error)
      return data as Ornament
    },
    async updateOrnament(id, patch) {
      const { error } = await db.from('ornaments').update(patch).eq('id', id)
      if (error) throw explain(error)
    },
    async removeOrnament(id) {
      const { error } = await db.from('ornaments').delete().eq('id', id)
      if (error) throw explain(error)
    },
    async saveNote(ornamentId, body) {
      const { error } = await db
        .from('ornament_notes')
        .upsert({ ornament_id: ornamentId, body }, { onConflict: 'ornament_id' })
      if (error) throw explain(error)
    },
    async removeNote(ornamentId) {
      const { error } = await db.from('ornament_notes').delete().eq('ornament_id', ornamentId)
      if (error) throw explain(error)
    },
    async loadStyle() {
      const { data, error } = await db.from('tree_style').select('lights, foot').eq('id', 1).single()
      if (error) throw explain(error)
      return data as TreeStyle
    },
    async saveStyle(patch) {
      const { error } = await db.from('tree_style').update(patch).eq('id', 1)
      if (error) throw explain(error)
    },
    subscribe(onChange) {
      const channel = db
        .channel('tree-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'ornaments' }, onChange)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tree_style' }, onChange)
        .subscribe()
      return () => {
        void db.removeChannel(channel)
      }
    },
  }
}
