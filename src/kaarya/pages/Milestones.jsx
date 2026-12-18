import { useState } from 'react'
import { api, formJson, refreshAll, useData, useForm } from '../api.js'
import { A } from '../router.jsx'
import { fmtDate, pts } from '../format.js'
import { Avatar, FormMsg, Loading, NoProject, PageHead, Submit } from '../ui.jsx'
import { MS_STYLE } from './Overview.jsx'

export default function Milestones({ me }) {
  const { data } = useData('/milestones')
  const [err, setErr] = useState('')
  if (!data) return <Loading />
  if (!data.project) return <NoProject canAdmin={me.canAdmin} />
  const { project, milestones, teams, people, unlinked } = data
  const team = Object.fromEntries(teams.map((t) => [t.id, t]))
  const act = async (fn) => { setErr(''); try { await fn(); refreshAll() } catch (e) { setErr(e.message) } }
  const achieved = milestones.filter((m) => m.status.startsWith('Achieved')).length
  return (
    <>
      <PageHead eyebrow={project.name} title="Milestones" />
      <p className="-mt-3 mb-5 text-sm text-gray-600">A milestone is achieved when all its deliverables (stories) are done. {achieved} of {milestones.length} achieved.</p>
      {err && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</p>}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_620px] flex-col gap-4">
          {milestones.map((m) => (
            <section key={m.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-base font-semibold">{m.name}<span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${MS_STYLE[m.status]}`}>{m.status}</span></p>
                  {m.description && <p className="mt-0.5 text-sm text-gray-600">{m.description}</p>}
                  <p className="mt-1 text-xs text-gray-500">Due {fmtDate(m.dueDate)}{m.achievedAt ? ` · achieved ${fmtDate(m.achievedAt)}` : m.daysLeft >= 0 ? ` · ${m.daysLeft} ${m.daysLeft === 1 ? 'day' : 'days'} left` : ` · ${-m.daysLeft} days overdue`} · owner {m.owner}</p>
                </div>
                <div className="w-40 text-right">
                  <p className="text-2xl font-bold">{m.pct}%</p>
                  <p className="text-xs text-gray-500">{m.done} of {m.total} deliverables done</p>
                </div>
              </div>
              <ul>
                {m.deliverables.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-5 py-2.5 last:border-b-0">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${d.done ? 'bg-green-500 text-white' : 'border border-gray-300 text-transparent'}`}>✓</span>
                    <A href={`/stories/${d.key}`} className="min-w-[200px] flex-1 text-sm"><span className="font-semibold text-blue-700">{d.key}</span> · {d.title}</A>
                    {team[d.teamId] && <span className="rounded-full px-2 py-0.5 text-xs font-medium text-white" style={{ background: team[d.teamId].color }}>{team[d.teamId].name}</span>}
                    <span className="flex pl-1.5">{d.assignees.map((a, i) => <Avatar key={a} name={people[a]?.name} image={people[a]?.image} id={a} size={22} ring={i > 0} />)}</span>
                    <span className="w-28 text-xs text-gray-600"><span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${d.pct}%` }} /></span>{d.pct}% · {pts(d.points)}</span>
                    {me.canCreate && <button onClick={() => act(() => api(`/milestones/${m.id}/link`, { method: 'POST', json: { storyId: d.id, unlink: true } }))} className="text-xs font-semibold text-gray-500 hover:text-red-700">Remove</button>}
                  </li>
                ))}
                {m.deliverables.length === 0 && <li className="px-5 py-4 text-sm text-gray-500">No deliverables yet. Link stories to this milestone.</li>}
              </ul>
              {me.canCreate && (
                <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 bg-gray-50 px-5 py-3">
                  {unlinked.length > 0 && (
                    <select value="" onChange={(e) => e.target.value && act(() => api(`/milestones/${m.id}/link`, { method: 'POST', json: { storyId: e.target.value } }))} aria-label={`Add a deliverable to ${m.name}`} className="input h-9 w-72 text-sm">
                      <option value="">+ Add a story as deliverable…</option>
                      {unlinked.map((s) => <option key={s.id} value={s.id}>{s.key} · {s.title}</option>)}
                    </select>
                  )}
                  <button onClick={() => act(() => api(`/milestones/${m.id}/achieve`, { method: 'POST' }))} className="btn h-9">{m.achievedAt ? 'Mark as not achieved' : 'Mark as achieved'}</button>
                  <button onClick={() => act(() => api(`/milestones/${m.id}`, { method: 'DELETE' }))} className="ml-auto text-xs font-semibold text-gray-500 hover:text-red-700">Delete milestone</button>
                </div>
              )}
            </section>
          ))}
          {milestones.length === 0 && <p className="card p-6 text-sm text-gray-600">No milestones yet.</p>}
        </div>
        {me.canCreate && <MilestoneForm owners={data.owners} me={me} />}
      </div>
    </>
  )
}

function MilestoneForm({ owners, me }) {
  const f = useForm((fd) => api('/milestones', { method: 'POST', json: formJson(fd) }), { reset: true })
  return (
    <form onSubmit={f.onSubmit} className="card flex min-w-0 flex-[1_1_300px] flex-col gap-3 p-5 lg:max-w-[380px]">
      <h2 className="font-semibold">New milestone</h2>
      <label className="label">Name<input name="name" required placeholder="e.g. Client portal launch" className="input" /></label>
      <label className="label">What it delivers<textarea name="description" rows={3} className="input" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Due date<input name="dueDate" type="date" required className="input" /></label>
        <label className="label">Owner<select name="ownerId" defaultValue={me.id} className="input">{owners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      </div>
      <FormMsg state={f.state} />
      <div><Submit pending={f.pending}>Create milestone</Submit></div>
    </form>
  )
}
