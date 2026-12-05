import { useEffect } from 'react'
import { useTree } from '../state/store'

export function Toast() {
  const toast = useTree((s) => s.toast)

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => useTree.setState({ toast: null }), 4500)
    return () => window.clearTimeout(t)
  }, [toast])

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && <p key={toast.id} className="toast">{toast.text}</p>}
    </div>
  )
}
