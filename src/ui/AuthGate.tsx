import { useState, type FormEvent } from 'react'
import { getApi } from '../lib/api'
import { UserFacingError } from '../lib/types'

export function AuthGate() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const api = await getApi()
      if (mode === 'in') await api.signIn(email.trim(), password)
      else await api.signUp(email.trim(), password)
    } catch (err) {
      setError(err instanceof UserFacingError ? err.message : 'Could not sign in. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="center-stage">
      <form className="glass card auth" onSubmit={submit} aria-busy={busy}>
        <h1>Our Christmas Tree</h1>
        <p className="lede">Just for the two of us. Sign in to decorate.</p>

        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null) }}>
          {mode === 'in' ? 'First time here? Create your account' : 'I already have an account'}
        </button>
      </form>
    </main>
  )
}
