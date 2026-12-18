import { useData } from '../api.js'
import { A } from '../router.jsx'
import { fmtDate } from '../format.js'
import { Avatar, Loading, NoProject, PageHead } from '../ui.jsx'

export const MS_STYLE = {
  Achieved: 'bg-green-50 text-green-800', 'Achieved late': 'bg-green-50 text-green-800', 'On track': 'bg-blue-50 text-blue-800',
  'At risk': 'bg-amber-50 text-amber-900', Missed: 'bg-red-50 text-red-800',
}

/** Small committed-vs-completed bars, one pair per sprint. */
export function VelocityBars({ data, height = 56, color = '#2563EB' }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.committed, d.completed]))
  return (
    <div className="flex items-end gap-2" role="img" aria-label={data.map((d) => `${d.name}: ${d.completed} of ${d.committed} points`).join(', ')}>
      {data.map((d) => (
        <div key={d.name} className="flex flex-col items-center gap-1">
          <div className="flex items-end gap-0.5" style={{ height }}>
            <span title={`${d.name}: committed ${d.committed}`} className="w-2.5 rounded-t bg-gray-200" style={{ height: Math.max(2, (d.committed / max) * height) }} />
            <span title={`${d.name}: completed ${d.completed}`} className="w-2.5 rounded-t" style={{ height: Math.max(2, (d.completed / max) * height), background: color }} />
          </div>
          <span className="max-w-[56px] truncate text-[10px] text-gray-500">{d.name}</span>
        </div>
      ))}
    </div>
  )
}

export default function Overview({ me }) {
  const { data } = useData('/overview')
  if (!data) return <Loading />
  if (!data.project) return <NoProject canAdmin={me.canAdmin} />
  const { project, teams, milestones, kpis, people } = data
  const next = milestones.filter((m) => !m.status.startsWith('Achieved'))
  return (
    <>
      <PageHead eyebrow={project.description || 'Project overview'} title={project.name}>
        {me.canCreate && <A href="/stories/new" className="btn-primary">+ New story</A>}
      </PageHead>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Running sprints', kpis.activeSprints, `${teams.length} ${teams.length === 1 ? 'team' : 'teams'} in this project`],
          ['Stories in progress', kpis.openStories, `${kpis.delivered} delivered so far`],
          ['Waiting for review', kpis.waitingReview, 'Tasks in In Review'],
          ['Milestones', `${kpis.milestonesAchieved} / ${kpis.milestones}`, kpis.milestonesAtRisk ? `${kpis.milestonesAtRisk} at risk or missed` : 'All on track'],
        ].map(([l, v, sub]) => (
          <div key={l} className="card flex flex-col gap-1 p-4"><span className="text-[13px] text-gray-600">{l}</span><span className="text-2xl font-bold">{v}</span><span className={`text-xs ${l === 'Milestones' && kpis.milestonesAtRisk ? 'font-semibold text-amber-700' : 'text-gray-500'}`}>{sub}</span></div>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-0 flex-[2_1_620px] flex-col gap-3">
          <h2 className="text-lg font-semibold">Teams</h2>
          {teams.map((t) => (
            <div key={t.id} className="card flex flex-wrap gap-5 p-5" style={{ borderLeft: `4px solid ${t.color}` }}>
              <div className="flex min-w-[220px] flex-1 flex-col gap-3">
                <div>
                  <p className="text-base font-semibold">{t.name}</p>
                  <p className="text-xs text-gray-500">Lead: {t.lead?.name ?? 'not set'} · {t.members.length} {t.members.length === 1 ? 'member' : 'members'}</p>
                </div>
                <span className="flex pl-1.5">{t.members.slice(0, 8).map((id, i) => <Avatar key={id} name={people[id]?.name} image={people[id]?.image} id={id} size={28} ring={i > 0} />)}</span>
                {t.sprint ? (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm"><b className="font-semibold">{t.sprint.name}</b> <span className="text-gray-500">· {t.sprint.daysLeft} {t.sprint.daysLeft === 1 ? 'day' : 'days'} left</span></p>
                    {t.sprint.goal && <p className="text-xs text-gray-600">Goal: {t.sprint.goal}</p>}
                    <span className="block h-2 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full" style={{ width: `${t.sprint.pct}%`, background: t.color }} /></span>
                    <p className="text-xs text-gray-600">{t.sprint.tasksDone} of {t.sprint.tasksTotal} tasks done · {t.sprint.pct}% · {t.sprint.inReview} in review · {t.sprint.committed} story points</p>
                  </div>
                ) : <p className="text-sm text-gray-500">No sprint running.</p>}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-gray-600">Velocity <span className="font-normal text-gray-500">(planned vs done)</span></p>
                {t.velocity.length ? <VelocityBars data={t.velocity} color={t.color} /> : <p className="text-xs text-gray-500">No finished sprints yet.</p>}
                {t.avgVelocity != null && <p className="text-xs text-gray-600">Average {Math.round(t.avgVelocity)} points per sprint</p>}
              </div>
            </div>
          ))}
          {teams.length === 0 && <p className="card p-6 text-sm text-gray-600">No teams yet. {me.canAdmin ? 'Create one in the Admin portal.' : 'Ask your admin to create one.'}</p>}
        </section>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 lg:max-w-[420px]">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Milestones</h2><A href="/milestones" className="text-sm font-semibold text-blue-700">All milestones</A></div>
          {(next.length ? next : milestones).slice(0, 5).map((m) => (
            <A key={m.id} href="/milestones" className="card flex flex-col gap-2 p-4 hover:border-blue-300">
              <span className="flex items-start gap-2">
                <span className="min-w-0 flex-1 font-semibold">{m.name}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${MS_STYLE[m.status]}`}>{m.status}</span>
              </span>
              <span className="text-xs text-gray-600">Due {fmtDate(m.dueDate)}{m.daysLeft >= 0 && !m.status.startsWith('Achieved') ? ` · ${m.daysLeft} ${m.daysLeft === 1 ? 'day' : 'days'} left` : ''} · {m.done} of {m.total} deliverables</span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${m.pct}%` }} /></span>
            </A>
          ))}
          {milestones.length === 0 && <p className="card p-4 text-sm text-gray-600">No milestones yet.</p>}
        </aside>
      </div>
    </>
  )
}
