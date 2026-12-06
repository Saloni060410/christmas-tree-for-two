import { useState, type ReactNode } from 'react'
import { DEFAULT_COLOR, KINDS, LETTER_KIND, LETTER_MAX, PALETTE, WISH_MAX, isTintable } from '../lib/catalog'
import { useTree } from '../state/store'
import { KindIcon } from './KindIcon'
import { Sheet } from './Sheet'

export function KindGrid({ value, onChange, letterTaken, allowLetter }: {
  value: string
  onChange: (k: string) => void
  letterTaken?: boolean
  allowLetter: boolean
}) {
  const items: { id: string; label: string; disabled?: boolean }[] = KINDS.map((k) => ({ id: k.id, label: k.label }))
  if (allowLetter) items.push({ id: LETTER_KIND, label: letterTaken ? 'Letter (sent)' : 'Letter', disabled: letterTaken })
  return (
    <div className="kind-grid" role="group" aria-label="Ornament type">
      {items.map((k) => (
        <button
          key={k.id}
          type="button"
          className="kind"
          aria-pressed={value === k.id}
          disabled={k.disabled}
          onClick={() => onChange(k.id)}
        >
          <KindIcon kind={k.id} />
          <span>{k.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Swatches({ value, onChange }: { value: string | null; onChange: (c: string) => void }) {
  return (
    <div className="swatches" role="group" aria-label="Colour">
      {PALETTE.map((c) => (
        <button
          key={c}
          type="button"
          className="swatch"
          style={{ background: c }}
          aria-label={`Colour ${c}`}
          aria-pressed={value?.toLowerCase() === c}
          onClick={() => onChange(c)}
        />
      ))}
    </div>
  )
}

export function NoteField({ label, hint, max, value, onChange, children }: {
  label: string
  hint: string
  max: number
  value: string
  onChange: (v: string) => void
  children?: ReactNode
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={max > 500 ? 8 : 4}
        maxLength={max}
        value={value}
        placeholder={hint}
        onChange={(e) => onChange(e.target.value)}
      />
      <small className="counter">{value.length} / {max}{children}</small>
    </label>
  )
}

export function Picker({ slot }: { slot: number }) {
  const ornaments = useTree((s) => s.ornaments)
  const userId = useTree((s) => s.userId)
  const role = useTree((s) => s.role)
  const place = useTree((s) => s.place)
  const select = useTree((s) => s.select)
  const [kind, setKind] = useState<string>(KINDS[0].id)
  const [color, setColor] = useState<string>(DEFAULT_COLOR)
  const [body, setBody] = useState('')

  const letterTaken = ornaments.some((o) => o.owner_id === userId && o.kind === LETTER_KIND)
  const isLetter = kind === LETTER_KIND
  const other = role === 'S' ? 'G' : 'S'
  const text = body.trim()

  return (
    <Sheet title="Hang an ornament" side="left" onClose={() => select(null)}>
      <KindGrid value={kind} onChange={setKind} letterTaken={letterTaken} allowLetter />
      {isTintable(kind) && <Swatches value={color} onChange={setColor} />}
      <NoteField
        label={isLetter ? `Your letter to ${other}` : 'A wish (optional)'}
        hint={isLetter ? `Write it here. ${other} can read it on 25 December.` : 'With a wish the ornament glows. Leave it empty for a plain decoration.'}
        max={isLetter ? LETTER_MAX : WISH_MAX}
        value={body}
        onChange={setBody}
      />
      <p className="note-seal">Sealed until 25 December. Only you can read it until then.</p>
      <button
        type="button"
        className="btn btn-primary"
        disabled={isLetter && text.length === 0}
        onClick={() => void place(slot, kind, isTintable(kind) ? color : null, text)}
      >
        Hang it here
      </button>
    </Sheet>
  )
}
