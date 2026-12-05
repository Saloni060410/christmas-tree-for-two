import { useMemo } from 'react'
import { SLOT_COUNT } from '../lib/catalog'
import { useNow, useRevealed } from '../state/hooks'
import { useMusic } from '../state/music'
import { useTree } from '../state/store'

function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${sec}s`
}

function Countdown() {
  const revealAtMs = useTree((s) => s.revealAtMs)
  const offset = useTree((s) => s.clockOffsetMs)
  const revealed = useRevealed()
  const now = useNow(1000, !revealed)
  if (revealed) return <span className="pill pill-open">Wishes are open</span>
  return <span className="pill">Wishes open in {countdown(revealAtMs - (now + offset))}</span>
}

function SpeakerIcon({ off }: { off: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z" />
      {off ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" />}
    </svg>
  )
}

interface Props {
  wishCount: number
  onOpenList: () => void
  showListButton: boolean
}

export function Hud({ wishCount, onOpenList, showListButton }: Props) {
  const role = useTree((s) => s.role)
  const ornaments = useTree((s) => s.ornaments)
  const signOut = useTree((s) => s.signOut)
  const { muted, missing, toggle } = useMusic()
  const mine = useMemo(() => ornaments.filter((o) => o.placed_by === role).length, [ornaments, role])

  return (
    <header className="hud">
      <div className="hud-left glass">
        <h1 className="hud-title">Our Christmas Tree</h1>
        <p className="hud-meta">
          <span className="badge" aria-label={`You are ${role}`}>{role}</span>
          {ornaments.length} of {SLOT_COUNT} hung · {mine} by you
        </p>
        <Countdown />
      </div>
      <div className="hud-right glass">
        {showListButton && (
          <button type="button" className="btn btn-small" onClick={onOpenList}>
            Wishes ({wishCount})
          </button>
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={toggle}
          aria-pressed={!muted}
          aria-label={missing ? 'Music file not found' : muted ? 'Turn music on' : 'Turn music off'}
          title={missing ? 'Add public/audio/song.mp3' : undefined}
          disabled={missing}
        >
          <SpeakerIcon off={muted || missing} />
        </button>
        <button type="button" className="btn btn-small btn-quiet" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </header>
  )
}
