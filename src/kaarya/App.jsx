import { useCallback, useEffect, useState } from 'react'
import { api, refreshAll } from './api.js'
import { A, go, useRoute } from './router.jsx'
import { Avatar, KaaryaLogo, Loading } from './ui.jsx'
import { Forgot, Invite, Login, Reset } from './pages/Auth.jsx'
import Board from './pages/Board.jsx'
import Stories from './pages/Stories.jsx'
import NewStory from './pages/NewStory.jsx'
import Story from './pages/Story.jsx'
import Calendar from './pages/Calendar.jsx'
import Performance from './pages/Performance.jsx'
import Admin from './pages/Admin.jsx'
import Profile from './pages/Profile.jsx'
import Settings from './pages/Settings.jsx'
import Overview from './pages/Overview.jsx'
import Milestones from './pages/Milestones.jsx'
import Reviews from './pages/Reviews.jsx'
import Projects from './pages/Projects.jsx'
import { canManageProjects } from './rules.js'

const PUBLIC = ['/login', '/forgot', '/reset', '/invite']

export default function App() {
  const { path, query } = useRoute()
  const [shell, setShell] = useState(undefined) // undefined = loading, null = signed out
  const loadShell = useCallback(async () => {
    try { setShell(await api('/shell')) } catch { setShell(null) }
  }, [])
  // Reload on every page change so counts (reviews, notifications) stay fresh.
  useEffect(() => { loadShell() }, [loadShell, path])
  useEffect(() => {
    const out = () => { setShell(null); if (!PUBLIC.some((p) => window.location.hash.startsWith('#' + p))) go('/login') }
    const refresh = () => loadShell()
    const signedIn = () => { setShell(undefined); loadShell() }
    window.addEventListener('kaarya:signedin', signedIn)
    window.addEventListener('kaarya:signedout', out)
    window.addEventListener('kaarya:refresh', refresh)
    const t = setInterval(() => document.visibilityState === 'visible' && loadShell(), 15000)
    return () => { window.removeEventListener('kaarya:signedout', out); window.removeEventListener('kaarya:refresh', refresh); window.removeEventListener('kaarya:signedin', signedIn); clearInterval(t) }
  }, [loadShell])

  const seg = path.split('/').filter(Boolean)
  if (seg[0] === 'login') return <Login query={query} onSignedIn={loadShell} />
  if (seg[0] === 'forgot') return <Forgot />
  if (seg[0] === 'reset') return <Reset token={seg[1] || ''} />
  if (seg[0] === 'invite') return <Invite token={seg[1] || ''} />
  if (shell === undefined) return <Loading />
  if (shell === null) { go(`/login?next=${encodeURIComponent(path)}`); return <Loading /> }

  const me = shell.me
  let page
  switch (seg[0]) {
    case 'stories': page = seg[1] === 'new' ? <NewStory me={me} /> : seg[1] ? <Story me={me} storyKey={seg[1]} query={query} /> : <Stories me={me} />; break
    case 'overview': page = <Overview me={me} />; break
    case 'milestones': page = <Milestones me={me} />; break
    case 'reviews': page = <Reviews />; break
    case 'projects': page = <Projects me={me} />; break
    case 'calendar': page = <Calendar me={me} query={query} />; break
    case 'performance': page = <Performance me={me} query={query} />; break
    case 'admin': page = <Admin me={me} query={query} />; break
    case 'profile': page = <Profile query={query} />; break
    case 'settings': page = <Settings vapidKey={shell.vapidKey} />; break
    default: page = <Board me={me} query={query} />
  }
  return <Shell shell={shell} path={path}>{page}</Shell>
}

function NavLink({ href, path, children }) {
  const active = path === href || path.startsWith(href + '/')
  return <A href={href} className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm ${active ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-gray-700 hover:bg-gray-100'}`}>{children}</A>
}

function Shell({ shell, path, children }) {
  const { me, projects, project, notes, unread, teams = [], teamId = 0, reviewsWaiting = 0 } = shell
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const signOut = async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); window.dispatchEvent(new Event('kaarya:signedout')); go('/login') }
  const switchTo = async (key) => { await api('/projects/switch', { method: 'POST', json: { key } }); go('/overview'); refreshAll() }
  const switchTeam = async (id) => { await api('/teams/switch', { method: 'POST', json: { id } }); refreshAll() }
  const bell = <Bell items={notes} unread={unread} />
  return (
    <div className="flex min-h-screen flex-wrap content-start">
      <nav aria-label="Main" className="flex w-full flex-col gap-1 border-b border-gray-200 bg-white p-3 md:sticky md:top-0 md:h-screen md:w-[248px] md:border-b-0 md:border-r md:p-4">
        <div className="flex items-center justify-between">
          <A href="/board" className="flex items-center gap-2.5 rounded-[10px] px-1.5 py-1">
            <KaaryaLogo size={36} bg="#1E3A8A" ring="#fff" />
            <span className="flex flex-col leading-tight"><span className="text-lg font-bold tracking-tight">Kaarya</span><span className="text-[11px] text-gray-500">Plan. Approve. Deliver.</span></span>
          </A>
          <span className="ml-auto mr-2 md:hidden">{bell}</span>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="main-menu" className="flex h-10 items-center gap-2 rounded-[10px] border border-gray-300 px-3 text-sm font-semibold text-gray-700 md:hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
            Menu
          </button>
        </div>
        <div id="main-menu" className={`${open ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col gap-1 pt-3 md:flex`}>
          {project && (
            <div className="mb-3 flex flex-col gap-2 rounded-xl border border-gray-200 px-3 py-2">
              <label className="flex flex-col">
                <span className="text-[11px] text-gray-500">Project</span>
                {projects.length > 1 ? (
                  <select value={project.key} onChange={(e) => switchTo(e.target.value)} aria-label="Switch project" className="w-full bg-transparent text-sm font-semibold outline-none">
                    {projects.map((p) => <option key={p.id} value={p.key}>{p.name}</option>)}
                  </select>
                ) : <span className="text-sm font-semibold">{project.name}</span>}
              </label>
              {teams.length > 0 && (
                <label className="flex flex-col border-t border-gray-100 pt-2">
                  <span className="text-[11px] text-gray-500">Team</span>
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: teams.find((t) => t.id === teamId)?.color || '#98A2B3' }} />
                    <select value={teamId} onChange={(e) => switchTeam(Number(e.target.value))} aria-label="Switch team" className="w-full bg-transparent text-sm font-semibold outline-none">
                      <option value={0}>All teams</option>
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </span>
                </label>
              )}
            </div>
          )}
          <NavLink href="/overview" path={path}>Overview</NavLink>
          <NavLink href="/board" path={path}>Sprint board</NavLink>
          <NavLink href="/stories" path={path}>Backlog and sprints</NavLink>
          <NavLink href="/milestones" path={path}>Milestones</NavLink>
          <NavLink href="/reviews" path={path}>My reviews{reviewsWaiting > 0 && <span className="ml-auto rounded-full bg-amber-500 px-2 text-xs font-semibold text-white">{reviewsWaiting}</span>}</NavLink>
          <NavLink href="/calendar" path={path}>Calendar</NavLink>
          <NavLink href="/profile" path={path}>My profile</NavLink>
          {me.canPerf && <NavLink href="/performance" path={path}>Team performance</NavLink>}
          {canManageProjects(me) && <NavLink href="/projects" path={path}>Projects and teams</NavLink>}
          {me.canAdmin && <NavLink href="/admin" path={path}>Admin portal</NavLink>}
          <NavLink href="/settings" path={path}>Notifications</NavLink>
          <div className="mt-auto flex items-center gap-2.5 border-t border-gray-200 pt-3">
            <A href="/profile" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] p-1 hover:bg-gray-50">
              <Avatar name={me.name} image={me.image} id={me.id} size={34} />
              <span className="flex min-w-0 flex-col leading-tight"><span className="truncate text-sm font-semibold">{me.name}</span><span className="truncate text-xs text-gray-500">{me.designation}</span></span>
            </A>
            <button onClick={signOut} aria-label="Sign out" title="Sign out" className="flex h-9 w-9 items-center justify-center rounded-[10px] text-gray-500 hover:bg-gray-100 hover:text-gray-800">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
            </button>
          </div>
        </div>
      </nav>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <header className="hidden h-16 items-center justify-end gap-3 border-b border-gray-200 bg-white px-4 md:flex md:px-6">{bell}</header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}

function Bell({ items, unread }) {
  const [open, setOpen] = useState(false)
  const readAll = async () => { await api('/notifications/read-all', { method: 'POST' }); refreshAll() }
  return (
    <div className="relative">
      <button aria-label={`Notifications, ${unread} unread`} onClick={() => setOpen(!open)} className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread > 0 && <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && <button onClick={readAll} className="text-xs font-medium text-blue-600">Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="p-4 text-sm text-gray-500">You&apos;re all caught up.</p>}
            {items.map((n) => (
              <A key={n.id} href={n.url || '/board'} onClick={() => setOpen(false)} className="flex gap-3 border-b border-gray-100 px-4 py-3 hover:bg-gray-50">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-blue-600'}`} />
                <span className="flex flex-col gap-0.5"><span className="text-sm font-medium">{n.title}</span>{n.body && <span className="text-[13px] text-gray-600">{n.body}</span>}<span className="text-xs text-gray-500">{n.ago}</span></span>
              </A>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
