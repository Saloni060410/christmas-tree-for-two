import { useMemo } from 'react'
import { otherRole, personName } from '../lib/catalog'
import { useTree } from '../state/store'
import { KindIcon } from './KindIcon'
import { Sheet } from './Sheet'

interface Props {
  onClose?: () => void
}

/** The wishes, grouped by who hung them. One tap focuses that ornament on the tree. */
export function WishListBody({ onPick }: { onPick?: () => void }) {
  const ornaments = useTree((s) => s.ornaments)
  const notes = useTree((s) => s.notes)
  const role = useTree((s) => s.role)
  const select = useTree((s) => s.select)

  const groups = useMemo(() => {
    const withText = ornaments.filter((o) => notes[o.id]).sort((a, b) => a.slot - b.slot)
    const me = role ?? 'S'
    const other = otherRole(me)
    return [
      { by: other, items: withText.filter((o) => o.placed_by === other) },
      { by: me, items: withText.filter((o) => o.placed_by === me) },
    ]
  }, [ornaments, notes, role])

  return (
    <>
      {groups.map((g) => (
        <section key={g.by} className="wish-group">
          <h3>{g.by === role ? `From you (${personName(g.by)})` : `From ${personName(g.by)}`} · {g.items.length}</h3>
          {g.items.length === 0 && <p className="note-seal">Nothing here yet.</p>}
          <ul>
            {g.items.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  className="wish-item"
                  onClick={() => {
                    select({ type: 'ornament', id: o.id })
                    onPick?.()
                  }}
                >
                  <span className="wish-icon" style={{ color: o.color ?? undefined }}><KindIcon kind={o.kind} /></span>
                  <span className="wish-text">{notes[o.id]}</span>
                  <span className="badge" aria-label={`From ${personName(o.placed_by)}`}>{personName(o.placed_by)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

/** Phone version: the same list in a bottom sheet. */
export function WishList({ onClose }: Props) {
  return (
    <Sheet title="All the wishes" side="right" onClose={onClose}>
      <WishListBody onPick={onClose} />
    </Sheet>
  )
}
