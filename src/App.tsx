import { Suspense, lazy, useEffect } from 'react'
import { useMediaQuery, useRevealed } from './state/hooks'
import { useTree } from './state/store'
import { AuthGate } from './ui/AuthGate'
import { Detail } from './ui/Detail'
import { Dock } from './ui/Dock'
import { Hud } from './ui/Hud'
import { Intro } from './ui/Intro'
import { Picker } from './ui/Picker'
import { Toast } from './ui/Toast'
import { WishList } from './ui/WishList'

// Three.js is large, so it only loads once someone is signed in.
const Scene = lazy(() => import('./scene/Scene').then((m) => ({ default: m.Scene })))

function Loading({ text }: { text: string }) {
  return (
    <main className="center-stage" aria-busy="true">
      <p className="loading">{text}</p>
    </main>
  )
}

function Tree() {
  const introDone = useTree((s) => s.introDone)
  const selection = useTree((s) => s.selection)
  const panel = useTree((s) => s.panel)
  const shelfTab = useTree((s) => s.shelfTab)
  const setPanel = useTree((s) => s.setPanel)
  const revealed = useRevealed()
  const mobile = useMediaQuery('(max-width: 760px)')

  // Wide screens open the right panel once the intro is done. Phones keep the room clear.
  useEffect(() => {
    if (introDone) setPanel(mobile ? null : revealed ? 'wishes' : 'shelf')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone])

  // On phones the wish list is a bottom sheet, so it makes way for whatever is tapped next.
  useEffect(() => {
    if (mobile && selection && useTree.getState().panel === 'wishes') setPanel(null)
  }, [mobile, selection, setPanel])

  return (
    <>
      <Suspense fallback={<Loading text="Hanging the lights…" />}>
        <Scene />
      </Suspense>
      {!introDone ? (
        <Intro />
      ) : (
        <>
          <Hud />
          {selection?.type === 'slot' && <Picker key={selection.slot} slot={selection.slot} />}
          {selection?.type === 'ornament' && <Detail key={selection.id} id={selection.id} />}
          {panel && (!mobile || (panel === 'shelf' && shelfTab !== 'ornaments')) && <Dock />}
          {mobile && panel === 'wishes' && <WishList onClose={() => setPanel(null)} />}
        </>
      )}
      <Toast />
    </>
  )
}

export function App() {
  const phase = useTree((s) => s.phase)
  const error = useTree((s) => s.error)
  const boot = useTree((s) => s.boot)

  useEffect(() => {
    void boot()
  }, [boot])

  if (phase === 'boot' || phase === 'loading') return <Loading text="Hanging the lights…" />
  if (phase === 'signed-out') return <AuthGate />
  if (phase === 'error') {
    return (
      <main className="center-stage">
        <div className="glass card" role="alert">
          <h1>This tree is private</h1>
          <p className="lede">{error}</p>
          <button type="button" className="btn btn-primary" onClick={() => void useTree.getState().signOut().then(() => location.reload())}>
            Sign out and try again
          </button>
        </div>
      </main>
    )
  }
  return <Tree />
}
