import { useState } from 'react'
import { LETTER_KIND, LETTER_MAX, WISH_MAX, isTintable, kindLabel, otherRole, personName } from '../lib/catalog'
import { useRevealed } from '../state/hooks'
import { useTree } from '../state/store'
import { KindGrid, NoteField, Swatches } from './Picker'
import { Sheet } from './Sheet'

export function Detail({ id }: { id: string }) {
  const o = useTree((s) => s.ornaments.find((x) => x.id === id))
  const userId = useTree((s) => s.userId)
  const note = useTree((s) => s.notes[id])
  const select = useTree((s) => s.select)
  const revealed = useRevealed()
  if (!o) return null

  const mine = o.owner_id === userId
  const isLetter = o.kind === LETTER_KIND
  const close = () => select(null)
  const title = mine ? `Your ${kindLabel(o.kind).toLowerCase()}` : `${kindLabel(o.kind)} from ${personName(o.placed_by)}`

  return (
    <Sheet title={title} side="left" onClose={close}>
      {mine ? <Mine key={id} id={id} revealed={revealed} /> : <Theirs by={personName(o.placed_by)} hasWish={o.has_wish} letter={isLetter} revealed={revealed} text={note} />}
    </Sheet>
  )
}

function Theirs({ by, hasWish, letter, revealed, text }: { by: string; hasWish: boolean; letter: boolean; revealed: boolean; text?: string }) {
  if (!hasWish) return <p className="lede">A decoration from {by}. No wish on this one.</p>
  if (!revealed || !text) {
    return (
      <div className="sealed">
        <p className="lede">{letter ? `${by} wrote you a letter.` : `${by} left a wish here.`}</p>
        <p>It opens on 25 December.</p>
      </div>
    )
  }
  return (
    <article className="paper">
      <h3>{letter ? `A letter from ${by}` : `${by}'s wish`}</h3>
      <p>{text}</p>
    </article>
  )
}

function Mine({ id, revealed }: { id: string; revealed: boolean }) {
  const o = useTree((s) => s.ornaments.find((x) => x.id === id))!
  const note = useTree((s) => s.notes[id]) ?? ''
  const { recolor, saveNote, deleteNote, remove, role } = useTree.getState()
  const [draft, setDraft] = useState(note)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const isLetter = o.kind === LETTER_KIND
  const other = role ? personName(otherRole(role)) : ''
  const dirty = draft.trim() !== note
  const locked = revealed && o.has_wish

  async function save() {
    setSaving(true)
    const text = draft.trim()
    if (text) await saveNote(id, text)
    else if (note) await deleteNote(id)
    setSaving(false)
  }

  return (
    <>
      {o.pending && <p className="note-seal">Hanging it up…</p>}
      {!isLetter && !locked && (
        <details className="change-look">
          <summary>Change look</summary>
          <KindGrid value={o.kind} onChange={(k) => void recolor(id, k, o.color)} allowLetter={false} color={o.color} />
          {isTintable(o.kind) && <Swatches value={o.color} onChange={(c) => void recolor(id, o.kind, c)} />}
        </details>
      )}
      <NoteField
        label={isLetter ? `Your letter to ${other}` : 'Your wish'}
        hint={isLetter ? `Write it here. ${other} can read it on 25 December.` : 'Add a wish and this ornament will glow.'}
        max={isLetter ? LETTER_MAX : WISH_MAX}
        value={draft}
        onChange={locked ? () => {} : setDraft}
      />
      {locked ? (
        <p className="note-seal">Wishes are open and can no longer be changed.</p>
      ) : (
        <>
          <p className="note-seal">Sealed until 25 December. Only you can read it until then.</p>
          <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={!dirty || saving || (isLetter && !draft.trim())}>
            {saving ? 'Saving…' : note ? 'Save changes' : isLetter ? 'Seal letter' : 'Save wish'}
          </button>
          {!isLetter && note && (
            <button type="button" className="btn btn-quiet" onClick={() => { setDraft(''); void deleteNote(id) }}>
              Remove the wish
            </button>
          )}
          <button
            type="button"
            className="btn btn-quiet btn-danger"
            onClick={() => (confirm ? void remove(id) : setConfirm(true))}
            onBlur={() => setConfirm(false)}
          >
            {confirm ? 'Tap again to take it down' : 'Take it down'}
          </button>
        </>
      )}
    </>
  )
}
