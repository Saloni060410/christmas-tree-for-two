import { LETTER_KIND, isTintable, kindLabel } from '../lib/catalog'
import { useTree } from '../state/store'
import { KindGrid, Swatches } from './Picker'
import { Thumb } from './Thumb'

/** The ornament shelf. Pick a type and a colour, then tap a glowing dot on the tree to hang it. */
export function Shelf() {
  const { kind, color } = useTree((s) => s.draft)
  const setDraft = useTree((s) => s.setDraft)
  const ornaments = useTree((s) => s.ornaments)
  const userId = useTree((s) => s.userId)
  const selection = useTree((s) => s.selection)
  const hung = ornaments.length
  const letterTaken = ornaments.some((o) => o.owner_id === userId && o.kind === LETTER_KIND)
  const free = 50 - hung

  return (
    <div className="shelf">
      <div className="chosen">
        <Thumb kind={kind} color={color} />
        <p>
          <strong>{kindLabel(kind)}</strong>
          <span>
            {free === 0
              ? 'The tree is full.'
              : selection?.type === 'slot'
                ? 'Add a wish on the left, then hang it.'
                : 'Now tap a yellow circle on the tree.'}
          </span>
        </p>
      </div>
      {isTintable(kind) ? (
        <div className="shelf-colours">
          <h3>Colour</h3>
          <Swatches value={color} onChange={(c) => setDraft({ color: c })} />
        </div>
      ) : (
        <p className="note-seal">This one keeps its own colours.</p>
      )}
      <KindGrid value={kind} onChange={(k) => setDraft({ kind: k })} letterTaken={letterTaken} allowLetter color={color} />
    </div>
  )
}
