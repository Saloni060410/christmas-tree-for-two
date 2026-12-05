import { useEffect, useState } from 'react'
import { useTree } from './store'

/** Server-aligned "now", so a wrong device clock cannot open the wishes early in the UI.
 *  (The database enforces the real lock either way.) */
export function serverNow(offsetMs: number): number {
  return Date.now() + offsetMs
}

/** True once the reveal moment has passed. Flips live, without a reload. */
export function useRevealed(): boolean {
  const revealAtMs = useTree((s) => s.revealAtMs)
  const offset = useTree((s) => s.clockOffsetMs)
  const refreshNotes = useTree((s) => s.refreshNotes)
  const [revealed, setRevealed] = useState(() => serverNow(offset) >= revealAtMs)

  useEffect(() => {
    let timer: number | undefined
    const check = () => {
      const left = revealAtMs - serverNow(offset)
      if (left <= 0) {
        setRevealed((was) => {
          if (!was) void refreshNotes()
          return true
        })
        return
      }
      setRevealed(false)
      // setTimeout caps near 24.8 days, so re-check at least hourly.
      timer = window.setTimeout(check, Math.min(left + 50, 3_600_000))
    }
    check()
    return () => window.clearTimeout(timer)
  }, [revealAtMs, offset, refreshNotes])

  return revealed
}

export function useNow(intervalMs: number, active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs, active])
  return now
}

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}
