import { useState } from 'react'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-800.css'
import { COMPANY } from './data'

/* Kaarya sign-in page (#/kaarya).
   The real sign-in happens on the Kaarya app. Set its address as kaaryaUrl in src/data.js.
   The password typed here is never sent or stored by this website: Sign in opens the Kaarya
   sign-in page with the email filled in, and the person confirms there. */

export function KaaryaLogo({ size = 44, ring = '#0F1E46', bg = '#2563EB' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" role="img" aria-label="Kaarya logo">
      <rect width="36" height="36" rx="10" fill={bg} />
      <path d="M12 9.5v17" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24.5 9.5L15.5 18l9 8.5" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="27" cy="9" r="3.6" fill="#22C55E" stroke={ring} strokeWidth="1.5" />
    </svg>
  )
}

const STEPS = [
  ['01 · PLAN', 'Managers set stories and assign the team'],
  ['02 · APPROVE', 'Every task is reviewed and signed off'],
  ['03 · DELIVER', 'Track progress and team performance'],
]

const appUrl = () => (COMPANY.kaaryaUrl || '').replace(/\/+$/, '')

export default function Kaarya() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [note, setNote] = useState('')

  const [busy, setBusy] = useState(false)
  const open = path => {
    const base = appUrl()
    if (!base) { setNote('Kaarya sign-in is opening soon. Please check back shortly.'); return }
    window.location.href = base + path
  }
  // Kaarya runs on this same site (/kaarya), so this form signs in directly and then opens the board.
  const signIn = async e => {
    e.preventDefault()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setNote('Enter your work email.'); return }
    if (!password) { setNote('Enter your password.'); return }
    if (!appUrl()) { setNote('Kaarya sign-in is opening soon. Please check back shortly.'); return }
    setBusy(true); setNote('')
    try {
      const r = await fetch('/api/kaarya/auth/login', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'x-kaarya': '1' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) { setNote(data.error || 'Sign-in failed. Please try again.'); return }
      setPassword('')
      open('/#/board')
    } catch {
      setNote('Could not reach Kaarya. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="ky">
      <div className="ky-shell">
        <div className="ky-brand">
          <span className="ky-ring a" aria-hidden="true" /><span className="ky-ring b" aria-hidden="true" />
          <a className="ky-mark" href="#/" title="Back to the Shree Gajanan Technologies home page">
            <KaaryaLogo size={44} />
            <span className="ky-mark-t">
              <span className="ky-name">Kaarya</span>
              <span className="ky-by">by <b>Shree Gajanan</b> Technologies Pvt Ltd</span>
            </span>
          </a>
          <div className="ky-pitch">
            <h1 className="ky-title">Plan.<br /><span className="b">Approve.</span><br /><span className="g">Deliver.</span></h1>
            <p>One place for your team's stories, sprints and approvals, from the first task to the final sign-off.</p>
          </div>
          <div className="ky-steps">
            {STEPS.map(([n, d]) => (
              <div key={n} className="ky-step"><span className="ky-step-n">{n}</span><span>{d}</span></div>
            ))}
          </div>
        </div>

        <div className="ky-side">
          <a className="ky-home" href="#/">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>
            Home
          </a>
          <form className="ky-form" onSubmit={signIn} noValidate>
            <div className="ky-head">
              <KaaryaLogo size={44} bg="#1E3A8A" ring="#fff" />
              <h2>Welcome back</h2>
              <p>Sign in to your Kaarya workspace</p>
            </div>
            <button type="button" className="ky-google" onClick={() => { window.location.href = '/api/kaarya/auth/google' }}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
              Continue with Google
            </button>
            <div className="ky-or"><span>or sign in with email</span></div>
            <label className="ky-field">
              <span>Work email</span>
              <input type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={e => { setEmail(e.target.value); setNote('') }} />
            </label>
            <label className="ky-field">
              <span className="ky-pw"><span>Password</span><a href="#/kaarya" onClick={e => { e.preventDefault(); open('/#/forgot') }}>Forgot password?</a></span>
              <input type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={e => { setPassword(e.target.value); setNote('') }} />
            </label>
            <button className="ky-go" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            {note && <p className="ky-note" role="status">{note}</p>}
            <p className="ky-invite">New to the team? Ask your admin for an invite.</p>
            <p className="ky-copy">© {new Date().getFullYear()} Shree Gajanan Technologies Pvt Ltd</p>
          </form>
        </div>
      </div>
    </section>
  )
}
