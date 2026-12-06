import { Suspense, lazy, useEffect, useState } from 'react'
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
  const wishCount = useTree((s) => Object.keys(s.notes).length)
  const select = useTree((s) => s.select)
  const revealed = useRevealed()
  const mobile = useMediaQuery('(max-width: 760px)')
  const [listOpen, setListOpen] = useState(false)

  useEffect(() => {
    if (selection) setListOpen(false)
  }, [selection])

  const showList = revealed && mobile && listOpen

  return (
    <>
      <Suspense fallback={<Loading text="Hanging the lights…" />}>
        <Scene />
      </Suspense>
      {!introDone ? (
        <Intro />
      ) : (
        <>
          <Hud
            wishCount={wishCount}
            showListButton={revealed && mobile}
            onOpenList={() => {
              select(null)
              setListOpen(true)
            }}
          />
          {selection?.type === 'slot' && <Picker key={selection.slot} slot={selection.slot} />}
          {selection?.type === 'ornament' && <Detail key={selection.id} id={selection.id} />}
          {!mobile && <Dock />}
          {showList && <WishList onClose={() => setListOpen(false)} />}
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
