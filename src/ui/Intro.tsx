import { personName } from '../lib/catalog'
import { useTree } from '../state/store'
import { useMusic } from '../state/music'

/** Opening screen. The tap also unlocks audio, which browsers block until a gesture. */
export function Intro() {
  const role = useTree((s) => s.role)
  const finish = useTree((s) => s.finishIntro)
  const start = useMusic((s) => s.start)

  return (
    <main className="center-stage intro">
      <div className="glass card">
        <p className="eyebrow">Signed in as {role ? personName(role) : ''}</p>
        <h1>Our Christmas Tree</h1>
        <p className="lede">
          Hang up to 50 ornaments. Add a wish to any of them and it glows. Everything you write stays sealed
          until 25 December.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          data-autofocus
          ref={(el) => el?.focus({ preventScroll: true })}
          onClick={() => {
            start()
            finish()
          }}
        >
          Open the tree
        </button>
      </div>
    </main>
  )
}
