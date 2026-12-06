import { useState } from 'react'
import { useRevealed } from '../state/hooks'
import { useTree } from '../state/store'
import { Shelf } from './Shelf'
import { Sheet } from './Sheet'
import { WishListBody } from './WishList'

type Tab = 'shelf' | 'wishes'

/** Right-hand panel on wide screens: the ornament shelf, plus the wishes once they are open. */
export function Dock() {
  const revealed = useRevealed()
  const wishCount = useTree((s) => Object.keys(s.notes).length)
  const [picked, setPicked] = useState<Tab | null>(null)
  const tab: Tab = revealed ? (picked ?? 'wishes') : 'shelf'

  return (
    <Sheet title={tab === 'shelf' ? 'Ornament shelf' : 'All the wishes'} side="right">
      {revealed && (
        <div className="tabs" role="tablist" aria-label="Right panel">
          <button type="button" role="tab" aria-selected={tab === 'wishes'} onClick={() => setPicked('wishes')}>
            Wishes ({wishCount})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'shelf'} onClick={() => setPicked('shelf')}>
            Ornaments
          </button>
        </div>
      )}
      {tab === 'shelf' ? <Shelf /> : <WishListBody />}
    </Sheet>
  )
}
