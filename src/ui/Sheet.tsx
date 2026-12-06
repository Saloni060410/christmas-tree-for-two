import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useMediaQuery } from '../state/hooks'

interface Props {
  title: string
  side: 'left' | 'right'
  onClose?: () => void
  /** On a phone, a short sheet that leaves the tree visible and touchable, for choices that show on the tree. */
  peek?: boolean
  children: ReactNode
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select, [tabindex]:not([tabindex="-1"])'

/** Side panel on desktop. On phones it becomes a modal bottom sheet with a focus trap,
 *  Esc to close, scroll lock and a tappable backdrop. */
export function Sheet({ title, side, onClose, peek, children }: Props) {
  const phone = useMediaQuery('(max-width: 760px)')
  const modal = phone && !peek
  const ref = useRef<HTMLElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const before = document.activeElement as HTMLElement | null
    el.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
    if (modal) document.body.style.overflow = 'hidden'

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeRef.current) {
        closeRef.current()
        return
      }
      if (e.key !== 'Tab' || !modal) return
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      before?.focus?.({ preventScroll: true })
    }
  }, [modal])

  return (
    <>
      {modal && <div className="backdrop" onClick={onClose} aria-hidden="true" />}
      <aside
        ref={ref}
        className={`sheet sheet-${side} glass${peek ? ' sheet-peek' : ''}`}
        role={modal ? 'dialog' : 'complementary'}
        aria-modal={modal || undefined}
        aria-labelledby={titleId}
      >
        <header className="sheet-head">
          <h2 id={titleId}>{title}</h2>
          {onClose && (
            <button type="button" className="icon-btn" onClick={onClose} aria-label={`Close ${title}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </header>
        <div className="sheet-body">{children}</div>
      </aside>
    </>
  )
}
