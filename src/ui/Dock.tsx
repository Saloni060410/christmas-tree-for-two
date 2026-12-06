import { useRevealed } from '../state/hooks'
import { useTree, type ShelfTab } from '../state/store'
import { Shelf } from './Shelf'
import { Sheet } from './Sheet'
import { FootPanel, LightsPanel } from './StylePanel'
import { WishListBody } from './WishList'

const TITLE: Record<ShelfTab | 'wishes', string> = {
  ornaments: 'Ornament shelf',
  lights: 'Tree lights',
  foot: 'Foot of the tree',
  wishes: 'All the wishes',
}

/** Panel over the right side of the room: ornaments, lights and foot decoration, plus the wishes once they
 *  are open. Closing it hides the spots on the tree. */
export function Dock() {
  const revealed = useRevealed()
  const wishCount = useTree((s) => Object.keys(s.notes).length)
  const panel = useTree((s) => s.panel)
  const shelfTab = useTree((s) => s.shelfTab)
  const setPanel = useTree((s) => s.setPanel)
  const setShelfTab = useTree((s) => s.setShelfTab)
  const tab: ShelfTab | 'wishes' = panel === 'wishes' && revealed ? 'wishes' : shelfTab

  const open = (next: ShelfTab | 'wishes') => {
    if (next === 'wishes') return setPanel('wishes')
    setShelfTab(next)
    setPanel('shelf')
  }
  const tabs: { id: ShelfTab | 'wishes'; label: string }[] = [
    ...(revealed ? [{ id: 'wishes' as const, label: `Wishes (${wishCount})` }] : []),
    { id: 'ornaments', label: 'Ornaments' },
    { id: 'lights', label: 'Lights' },
    { id: 'foot', label: 'Foot' },
  ]

  return (
    <Sheet title={TITLE[tab]} side="right" peek={tab === 'lights' || tab === 'foot'} onClose={() => setPanel(null)}>
      <div className="tabs" role="tablist" aria-label="Right panel" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => open(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'wishes' ? <WishListBody /> : tab === 'lights' ? <LightsPanel /> : tab === 'foot' ? <FootPanel /> : <Shelf />}
    </Sheet>
  )
}
