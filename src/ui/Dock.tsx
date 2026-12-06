import { useRevealed } from '../state/hooks'
import { useTree } from '../state/store'
import { Shelf } from './Shelf'
import { Sheet } from './Sheet'
import { WishListBody } from './WishList'

/** Panel over the right side of the room: the ornament shelf, plus the wishes once they are open.
 *  Closing it hides the spots on the tree. */
export function Dock() {
  const revealed = useRevealed()
  const wishCount = useTree((s) => Object.keys(s.notes).length)
  const panel = useTree((s) => s.panel)
  const setPanel = useTree((s) => s.setPanel)
  const tab = panel === 'wishes' && revealed ? 'wishes' : 'shelf'

  return (
    <Sheet title={tab === 'shelf' ? 'Ornament shelf' : 'All the wishes'} side="right" onClose={() => setPanel(null)}>
      {revealed && (
        <div className="tabs" role="tablist" aria-label="Right panel">
          <button type="button" role="tab" aria-selected={tab === 'wishes'} onClick={() => setPanel('wishes')}>
            Wishes ({wishCount})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'shelf'} onClick={() => setPanel('shelf')}>
            Ornaments
          </button>
        </div>
      )}
      {tab === 'shelf' ? <Shelf /> : <WishListBody />}
    </Sheet>
  )
}
