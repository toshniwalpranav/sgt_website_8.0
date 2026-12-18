import { useState } from 'react'
import { api, formJson, refreshAll, useData, useForm } from '../api.js'
import { A } from '../router.jsx'
import { fmtDate, pts } from '../format.js'
import { Avatar, FormMsg, Loading, NoProject, PageHead, Submit } from '../ui.jsx'

export default function Stories({ me }) {
  const { data } = useData('/stories')
  const [err, setErr] = useState('')
  if (!data) return <Loading />
  if (!data.project) return <NoProject canAdmin={me.canAdmin} />
  const { project, sprints, stories, people, teams = [], teamId = 0, milestones = [] } = data
  const teamName = Object.fromEntries(teams.map((t) => [t.id, t]))
  const msName = Object.fromEntries(milestones.map((m) => [m.id, m.name]))
  const open = sprints.filter((s) => s.state !== 'completed')
  const actives = open.filter((s) => s.state === 'active')
  const active = actives[0]
  const planned = open.filter((s) => s.state === 'planned')
  const done = sprints.filter((s) => s.state === 'completed').reverse()
  const dates = (a, b) => (a || b ? `${fmtDate(a)} – ${fmtDate(b)}` : '')
  const act = async (fn) => { setErr(''); try { await fn(); refreshAll() } catch (e) { setErr(e.message) } }

  const Row = ({ s }) => {
    const total = s.tasks.reduce((a, t) => a + t.points, 0)
    const closed = s.tasks.filter((t) => t.status === 'done')
    const pct = total ? Math.round((closed.reduce((a, t) => a + t.points, 0) / total) * 100) : 0
    return (
      <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-100 px-4 py-3 last:border-b-0">
        <A href={`/stories/${s.key}`} className="flex min-w-[240px] flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-blue-700">{s.key} <span className="font-medium text-gray-500">· {s.priority}</span>
            {!teamId && teamName[s.teamId] && <span className="rounded-full px-2 py-0.5 font-medium text-white" style={{ background: teamName[s.teamId].color }}>{teamName[s.teamId].name}</span>}
            {s.milestoneId && msName[s.milestoneId] && <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-900">◆ {msName[s.milestoneId]}</span>}</span>
          <span className="text-[15px] font-semibold hover:text-blue-700">{s.title}</span>
        </A>
        <span className="w-36 text-xs text-gray-600">
          <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} /></span>
          {s.tasks.length ? `${closed.length} of ${s.tasks.length} tasks done` : 'No tasks yet'}
        </span>
        <span className="w-14 text-sm text-gray-700">{s.points != null ? pts(s.points) : '—'}</span>
        <span className="flex w-24 pl-1.5">{s.assignees.map((a, i) => <Avatar key={a} name={people[a]?.name} image={people[a]?.image} id={a} size={26} ring={i > 0} />)}</span>
        {me.canCreate && (
          <select value={s.sprintId ?? ''} onChange={(e) => act(() => api(`/stories/${s.id}/sprint`, { method: 'POST', json: { sprintId: e.target.value } }))} aria-label={`Sprint for ${s.key}`} className="input h-9 w-40 text-sm">
            <option value="">Backlog</option>
            {open.filter((sp) => sp.teamId === s.teamId).map((sp) => <option key={sp.id} value={sp.id}>{sp.name}{sp.state === 'active' ? ' (running)' : ''}</option>)}
          </select>
        )}
      </li>
    )
  }

  const Section = ({ title, sub, items, actions }) => (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
        <div>
          <h2 className="font-semibold">{title} <span className="font-normal text-gray-500">· {items.length} {items.length === 1 ? 'story' : 'stories'}</span></h2>
          {sub && <p className="text-sm text-gray-600">{sub}</p>}
        </div>
        {actions}
      </div>
      {items.length ? <ul>{items.map((s) => <Row key={s.id} s={s} />)}</ul> : <p className="px-4 py-6 text-center text-sm text-gray-500">No stories here.</p>}
    </section>
  )

  return (
    <>
      <PageHead eyebrow={`${project.name} · ${teamId ? teamName[teamId]?.name : 'All teams'}`} title="Backlog and sprints">{me.canCreate && <A href="/stories/new" className="btn-primary">+ New story</A>}</PageHead>
      {err && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</p>}
      <div className="flex flex-col gap-5">
        {actives.map((active) => (
          <Section key={active.id} title={`${active.name} · running${!teamId && teamName[active.teamId] ? ` · ${teamName[active.teamId].name}` : ''}`} sub={[active.goal, dates(active.startDate, active.endDate)].filter(Boolean).join(' · ')} items={stories.filter((s) => s.sprintId === active.id)}
            actions={me.canCreate && <CompleteSprint sprint={active} planned={planned.filter((p) => p.teamId === active.teamId)} act={act} />} />
        ))}
        {planned.map((sp) => {
          const running = actives.find((a) => a.teamId === sp.teamId)
          return (
            <Section key={sp.id} title={`${sp.name} · planned${!teamId && teamName[sp.teamId] ? ` · ${teamName[sp.teamId].name}` : ''}`} sub={[sp.goal, dates(sp.startDate, sp.endDate)].filter(Boolean).join(' · ')} items={stories.filter((s) => s.sprintId === sp.id)}
              actions={me.canCreate && (running ? <span className="text-xs text-gray-500">Complete {running.name} before starting this one.</span>
                : <button onClick={() => act(() => api(`/sprints/${sp.id}/start`, { method: 'POST' }))} className="btn-primary h-9">Start sprint</button>)} />
          )
        })}
        <Section title="Backlog" sub="Stories not in a sprint yet" items={stories.filter((s) => !s.sprintId)} />
        {me.canCreate && teams.length > 0 && <SprintForm projectId={project.id} teams={teams} teamId={teamId} />}
        {done.length > 0 && (
          <section className="card p-4">
            <h2 className="font-semibold">Completed sprints</h2>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-gray-600">{done.map((sp) => <li key={sp.id}>{sp.name}{dates(sp.startDate, sp.endDate) ? ` · ${dates(sp.startDate, sp.endDate)}` : ''} · {stories.filter((s) => s.sprintId === sp.id).length} stories</li>)}</ul>
          </section>
        )}
      </div>
    </>
  )
}

function CompleteSprint({ sprint, planned, act }) {
  const [moveTo, setMoveTo] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-sm text-gray-600">Unfinished stories go to
        <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className="input h-9 w-40 text-sm">
          <option value="">Backlog</option>{planned.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <button onClick={() => act(() => api(`/sprints/${sprint.id}/complete`, { method: 'POST', json: { moveTo } }))} className="btn h-9">Complete sprint</button>
    </div>
  )
}

function SprintForm({ projectId, teams, teamId }) {
  const f = useForm((fd) => api('/sprints', { method: 'POST', json: { ...formJson(fd), projectId } }), { reset: true })
  return (
    <form onSubmit={f.onSubmit} className="card flex flex-col gap-3 p-4">
      <h2 className="font-semibold">Plan a new sprint</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="label">Team<select name="teamId" defaultValue={teamId || teams[0]?.id} className="input">{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label className="label">Name<input name="name" placeholder="Sprint 15" className="input" /></label>
        <label className="label">Goal<input name="goal" placeholder="What should be done" className="input" /></label>
        <label className="label">Start date<input name="startDate" type="date" className="input" /></label>
        <label className="label">End date<input name="endDate" type="date" className="input" /></label>
      </div>
      <FormMsg state={f.state} />
      <div><Submit pending={f.pending}>Create sprint</Submit></div>
    </form>
  )
}
