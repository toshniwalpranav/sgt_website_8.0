import { useState } from 'react'
import { api, useData, useForm, formJson } from '../api.js'
import { A, go } from '../router.jsx'
import { FormMsg, KaaryaLogo, PasswordFields, Submit } from '../ui.jsx'

const STEPS = [['01 · PLAN', 'Managers set stories and assign the team', '#93C5FD'], ['02 · APPROVE', 'Every task is reviewed and signed off', '#FCD34D'], ['03 · DELIVER', 'Track progress and team performance', '#4ADE80']]
const big = 'h-12 w-full rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-[#1A3278] disabled:opacity-60'

/** Split sign-in layout, the same design as the website's Kaarya page. */
export function AuthShell({ children }) {
  return (
    <div className="relative flex min-h-screen flex-wrap bg-white">
      <section className="relative flex min-h-[420px] flex-[1_1_520px] flex-col gap-10 overflow-hidden bg-navy px-6 pb-12 pt-[72px] text-white sm:px-14 sm:pt-12">
        <span aria-hidden="true" className="pointer-events-none absolute -right-[120px] -top-[120px] h-[420px] w-[420px] rounded-full border border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-[260px] w-[260px] rounded-full border border-white/10" />
        <a href="/#/" className="relative flex items-center gap-3 self-start rounded-[10px]" title="Shree Gajanan Technologies home page">
          <KaaryaLogo size={44} />
          <span className="flex flex-col leading-tight">
            <span className="text-2xl font-extrabold tracking-tight">Kaarya</span>
            <span className="text-[13px]">by <b className="font-semibold text-[#FF4D57]">Shree Gajanan</b> Technologies Pvt Ltd</span>
          </span>
        </a>
        <div className="relative mt-auto flex flex-col gap-4">
          <h1 className="text-[44px] font-extrabold leading-[1.05] tracking-tight sm:text-[52px]">Plan.<br /><span className="text-[#93C5FD]">Approve.</span><br /><span className="text-[#4ADE80]">Deliver.</span></h1>
          <p className="max-w-[440px] text-base leading-relaxed text-white/85">One place for your team&apos;s stories, sprints and approvals, from the first task to the final sign-off.</p>
        </div>
        <div className="relative flex flex-wrap gap-3">
          {STEPS.map(([t, d, c]) => (
            <div key={t} className="flex min-w-[180px] flex-1 flex-col gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-3">
              <span className="text-xs font-bold tracking-wider" style={{ color: c }}>{t}</span><span className="text-[13px] leading-snug text-white/90">{d}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="relative flex flex-[1_1_440px] items-center justify-center px-6 py-12 text-gray-900 max-[960px]:static">
        <a href="/#/" className="absolute right-4 top-4 inline-flex h-9 items-center gap-2 rounded-[10px] border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-700 hover:bg-gray-50 sm:right-6 sm:top-6 sm:h-10 sm:px-4 sm:text-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></svg>
          Home
        </a>
        <div className="flex w-full max-w-[380px] flex-col gap-5">
          {children}
          <p className="text-center text-xs text-gray-500">© {new Date().getFullYear()} Shree Gajanan Technologies Pvt Ltd</p>
        </div>
      </section>
    </div>
  )
}

export function AuthHead({ title, sub }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <KaaryaLogo size={44} bg="#1E3A8A" ring="#fff" />
      <h2 className="mt-2 text-[30px] font-bold tracking-tight">{title}</h2>
      <p className="text-[15px] text-gray-600">{sub}</p>
    </div>
  )
}

const ERRORS = {
  'no-account': 'No Kaarya account for that Google email. Ask your admin to add you.',
  inactive: 'Your access has been removed. Contact your admin.',
  google: 'Google sign-in did not finish. Try again, or use your email and password.',
}

export function Login({ query, onSignedIn }) {
  const { data: cfg } = useData('/config', { poll: false })
  const [email, setEmail] = useState(query.email || '')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const note = query.welcome ? 'Your account is ready. Sign in with your new password.' : query.reset ? 'Password changed. Sign in with your new password.' : query.everywhere ? 'You were signed out on all devices.' : ''
  const submit = async (e) => {
    e.preventDefault()
    setPending(true); setError('')
    try {
      await api('/auth/login', { method: 'POST', json: { email, password: new FormData(e.currentTarget).get('password') } })
      await onSignedIn()
      go(query.next && query.next.startsWith('/') ? query.next : '/board')
    } catch (err) { setError(err.message) } finally { setPending(false) }
  }
  return (
    <AuthShell>
      <AuthHead title="Welcome back" sub="Sign in to your Kaarya workspace" />
      {note && <p role="status" className="rounded-[10px] bg-green-50 px-3 py-2.5 text-sm font-medium text-green-800">{note}</p>}
      {query.error && <p role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{ERRORS[query.error] ?? 'Sign-in failed. Try again.'}</p>}
      {cfg?.google && (
        <>
          <a href="/api/kaarya/auth/google" className="flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] border border-gray-300 bg-white text-[15px] font-semibold text-gray-800 hover:bg-gray-50">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
            Continue with Google
          </a>
          <div className="flex items-center gap-3 text-[13px] text-gray-500"><span className="h-px flex-1 bg-gray-200" />or sign in with email<span className="h-px flex-1 bg-gray-200" /></div>
        </>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <label className="label">Work email<input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className="input h-12" /></label>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-semibold text-gray-700">Password</label>
            <A href="/forgot" className="text-[13px] font-medium text-blue-700 underline">Forgot password?</A>
          </div>
          <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Your password" className="input h-12" />
        </div>
        {error && <p role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{error}</p>}
        <Submit pending={pending} className={big} pendingText="Signing in…">Sign in</Submit>
      </form>
      <p className="text-center text-sm text-gray-600">New to the team? Ask your admin for an invite.</p>
    </AuthShell>
  )
}

export function Forgot() {
  const f = useForm((fd) => api('/auth/forgot', { method: 'POST', json: formJson(fd) }))
  return (
    <AuthShell>
      <AuthHead title="Forgot password?" sub="We'll email you a link to choose a new one" />
      <form onSubmit={f.onSubmit} className="flex flex-col gap-4">
        <label className="label">Work email<input name="email" type="email" autoComplete="username" required placeholder="name@company.com" className="input h-12" /></label>
        <FormMsg state={f.state} />
        <Submit pending={f.pending} className={big} pendingText="Sending…">Send reset link</Submit>
      </form>
      <p className="text-center text-sm text-gray-600"><A href="/login" className="font-semibold text-blue-700 underline">Back to sign in</A></p>
    </AuthShell>
  )
}

export function Reset({ token }) {
  const { data } = useData(`/auth/reset/${encodeURIComponent(token)}`, { poll: false })
  const f = useForm(async (fd) => {
    const r = await api('/auth/reset', { method: 'POST', json: { ...formJson(fd), token } })
    go(`/login?reset=1&email=${encodeURIComponent(r.email)}`)
  })
  return (
    <AuthShell>
      {!data ? <p className="text-center text-sm text-gray-500">Checking your link…</p> : data.valid ? (
        <>
          <AuthHead title="Choose a new password" sub="You'll be signed out on your other devices" />
          <form onSubmit={f.onSubmit} className="flex flex-col gap-4"><PasswordFields big /><FormMsg state={f.state} /><Submit pending={f.pending} className={big}>Save new password</Submit></form>
        </>
      ) : (
        <>
          <AuthHead title="Link expired" sub="This reset link has expired or was already used" />
          <A href="/forgot" className="flex h-12 items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white">Get a new link</A>
        </>
      )}
    </AuthShell>
  )
}

export function Invite({ token }) {
  const { data: inv } = useData(`/auth/invite/${encodeURIComponent(token)}`, { poll: false })
  const { data: cfg } = useData('/config', { poll: false })
  const f = useForm(async (fd) => {
    const r = await api('/auth/invite', { method: 'POST', json: { ...formJson(fd), token } })
    go(`/login?welcome=1&email=${encodeURIComponent(r.email)}`)
  })
  return (
    <AuthShell>
      {!inv ? <p className="text-center text-sm text-gray-500">Checking your invite…</p> : !inv.expired ? (
        <>
          <AuthHead title={`Welcome, ${inv.name.split(' ')[0]}`} sub={`Set a password for ${inv.email}`} />
          <p className="rounded-[10px] bg-blue-50 px-3 py-2.5 text-center text-sm text-blue-900">You&apos;re joining as <b>{inv.designation}</b>{inv.responsibility ? ` · ${inv.responsibility}` : ''}</p>
          <form onSubmit={f.onSubmit} className="flex flex-col gap-4"><PasswordFields big newLabel="Choose a password" /><FormMsg state={f.state} /><Submit pending={f.pending} className={big} pendingText="Creating your account…">Create my account</Submit></form>
          {cfg?.google && <p className="text-center text-sm text-gray-600">Or <A className="font-semibold text-blue-700 underline" href="/login">continue with Google</A> using {inv.email}.</p>}
        </>
      ) : (
        <>
          <AuthHead title="Invite expired" sub="This invite has expired or was already used" />
          <p className="text-center text-sm text-gray-600">Ask your admin to resend it, or <A href="/login" className="font-semibold text-blue-700 underline">sign in</A> if you already set a password.</p>
        </>
      )}
    </AuthShell>
  )
}
