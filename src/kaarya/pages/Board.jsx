import { useEffect, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { api, refreshAll, useData } from '../api.js'
import { A, go } from '../router.jsx'
import { STATUS, STATUS_NAME, canEditTask, canReview, decisionAfterMove, isApprover, moveError } from '../rules.js'
import { fmtDate, pts } from '../format.js'
import { Avatar, Loading, NoProject, PageHead } from '../ui.jsx'

const PRIO = { Highest: 'text-red-700', High: 'text-amber-700', Medium: 'text-gray-600', Low: 'text-gray-500' }
const DOT = { inprogress: '#2E90FA', review: '#F79009', done: '#17B26A' }

export default function Board({ me, query }) {
  const q = me.canCreate ? (query.person ? `?person=${query.person}` : '') : query.mine ? '?mine=1' : ''
  const { data } = useData(`/board${q}`)
  if (!data) return <Loading />
  if (!data.project) return <NoProject canAdmin={me.canAdmin} />
  const { project, sprint } = data
  if (!sprint) {
    return (
      <>
        <PageHead eyebrow={`${project.name} · ${data.team?.name ?? 'All teams'}`} title="Sprint board" />
        <div className="card mx-auto max-w-xl p-8 text-center">
          <h2 className="text-lg font-semibold">No sprint is running</h2>
          <p className="mt-1 text-sm text-gray-600">{me.canCreate ? `Create a sprint${data.team ? ` for ${data.team.name}` : ''}, move stories into it and start it from Backlog and sprints.` : 'The board fills up when a manager starts a sprint.'}</p>
          <A href="/stories" className="btn-primary mt-4">Go to Backlog and sprints</A>
        </div>
      </>
    )
  }
  const focus = data.focus
  return (
    <>
      <PageHead eyebrow={`${project.name} · ${data.team?.name ?? 'All teams'} · ${sprint.name}${sprint.endDate ? ` · ends ${fmtDate(sprint.endDate)}` : ''}`} title="Sprint board">
        {me.canCreate ? (
          <label className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-gray-600">Show work of
            <select value={focus || ''} onChange={(e) => go(e.target.value ? `/board?person=${e.target.value}` : '/board')} className="input h-10 w-48">
              <option value="">Everyone</option>
              {data.assignable.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        ) : (
          <button type="button" aria-pressed={!!focus} onClick={() => go(focus ? '/board' : '/board?mine=1')} className={`btn ${focus ? 'border-blue-600 bg-blue-50 text-blue-700' : ''}`}>
            <span className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${focus ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-400'}`}>{focus ? '✓' : ''}</span>Only my work
          </button>
        )}
        {me.canCreate && <A href="/stories/new" className="btn-primary">+ New story</A>}
      </PageHead>
      {sprint.goal && <p className="-mt-3 mb-4 text-sm text-gray-600"><b className="font-semibold text-gray-800">Goal:</b> {sprint.goal}</p>}
      <p className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
        {me.canCreate
          ? isApprover(me) ? 'Tasks in In Review wait for your approval: use the decision menu on the card. Only approved tasks can be moved to Closed.' : 'Main stories stay fixed. Only approved tasks can be moved to Closed.'
          : 'Main stories stay fixed. Drag your tasks to In Review when ready; after a Manager, MD or Main Admin approves, drag them to Closed.'}
      </p>
      <BoardGrid me={me} focus={focus} people={data.people} stories={data.stories} showTeam={!data.team}
        emptyText={focus ? (focus === me.id ? 'You have no stories in this sprint.' : 'This person has no stories in this sprint.') : 'No stories in this sprint yet.'} />
    </>
  )
}

function BoardGrid({ me, focus, people, stories, emptyText, showTeam }) {
  const [items, setItems] = useState(stories)
  const [toast, setToast] = useState('')
  useEffect(() => setItems(stories), [stories])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))
  const patch = (id, fn) => setItems((prev) => prev.map((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)) })))

  async function onDragEnd(e) {
    const id = Number(e.active.id)
    const [storyId, to] = String(e.over?.id ?? '').split(':')
    if (!to) return
    const story = items.find((s) => s.tasks.some((t) => t.id === id))
    const t = story?.tasks.find((x) => x.id === id)
    if (!story || !t || t.status === to) return
    if (Number(storyId) !== story.id) return setToast(`A task stays with its own story. Move it within the ${story.key} row.`)
    const err = moveError(me, t, to, people[t.ownerId]?.name)
    if (err) return setToast(err)
    setToast('')
    patch(id, (x) => ({ ...x, status: to, decision: decisionAfterMove(x, to) }))
    try { await api(`/tasks/${id}/move`, { method: 'POST', json: { to } }); refreshAll() } catch (er) { setToast(er.message); patch(id, () => t) }
  }

  async function decide(t, d, note) {
    patch(t.id, (x) => (d === 'approve' ? { ...x, decision: 'approved', decidedBy: me.id } : { ...x, status: 'inprogress', decision: 'changes', decidedBy: me.id, decisionNote: note ?? null }))
    try { await api(`/tasks/${t.id}/decide`, { method: 'POST', json: { decision: d, note } }); refreshAll() } catch (er) { setToast(er.message) }
  }

  const counts = STATUS.map((c) => items.reduce((a, s) => a + s.tasks.filter((t) => t.status === c && (!focus || t.ownerId === focus)).length, 0))
  return (
    <div className="flex flex-col gap-3">
      {toast && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>{toast}</span><button onClick={() => setToast('')} className="font-semibold text-amber-900 underline">Dismiss</button>
        </div>
      )}
      {items.length === 0 ? (
        <div className="card p-10 text-center"><p className="font-semibold">{emptyText}</p><p className="mt-1 text-sm text-gray-600">Stories appear here once a manager assigns them to this sprint.</p></div>
      ) : (
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="card overflow-x-auto">
            <div className="min-w-[1040px]">
              <div className="grid grid-cols-[300px_repeat(3,minmax(240px,1fr))] border-b border-gray-200 bg-gray-50 text-[13px] font-semibold text-gray-700">
                <div className="px-4 py-3">Story <span className="font-normal text-gray-500">· set by the manager</span></div>
                {STATUS.map((c, i) => (
                  <div key={c} className="flex items-center gap-2 border-l border-gray-200 px-4 py-3">
                    <span className="h-2 w-2 rounded-full" style={{ background: DOT[c] }} />{STATUS_NAME[c]}
                    <span className="ml-auto rounded-full bg-white px-2 text-xs font-medium text-gray-600 ring-1 ring-gray-200">{counts[i]}</span>
                  </div>
                ))}
              </div>
              {items.map((s) => {
                const done = s.tasks.filter((t) => t.status === 'done')
                const total = s.tasks.reduce((a, t) => a + t.points, 0)
                const pct = total ? Math.round((done.reduce((a, t) => a + t.points, 0) / total) * 100) : 0
                return (
                  <div key={s.id} className="grid grid-cols-[300px_repeat(3,minmax(240px,1fr))] border-b border-gray-200 last:border-b-0">
                    <A href={`/stories/${s.key}`} className="flex flex-col gap-2.5 bg-[#FAFBFC] p-4 hover:bg-blue-50/50">
                      <span className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-blue-700">{s.key}</span><span className={`font-semibold ${PRIO[s.priority] ?? 'text-gray-600'}`}>{s.priority}</span>
                        {showTeam && s.team && <span className="rounded-full bg-gray-100 px-2 py-0.5 font-medium text-gray-700">{s.team}</span>}
                        {s.points != null && <span className="ml-auto rounded-full bg-white px-2 py-0.5 font-medium text-gray-700 ring-1 ring-gray-200">{pts(s.points)}</span>}
                      </span>
                      <span className="text-[15px] font-semibold leading-snug text-gray-900">{s.title}</span>
                      <span className="flex flex-col gap-1">
                        <span className="block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? '#17B26A' : '#2563EB' }} /></span>
                        <span className="text-xs text-gray-600">{s.tasks.length ? `${done.length} of ${s.tasks.length} tasks done · ${pct}%` : 'No tasks yet'}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="flex pl-1.5">{s.assignees.map((a, i) => <Avatar key={a} name={people[a]?.name} image={people[a]?.image} id={a} size={26} ring={i > 0} />)}</span>
                        {s.files > 0 && <span className="text-xs text-gray-500">{s.files} {s.files === 1 ? 'document' : 'documents'}</span>}
                      </span>
                    </A>
                    {STATUS.map((c) => (
                      <Cell key={c} id={`${s.id}:${c}`} empty={c === 'inprogress' ? 'No tasks in progress' : 'Drop tasks here'}>
                        {s.tasks.filter((t) => t.status === c && (!focus || t.ownerId === focus)).map((t) => <Card key={t.id} t={t} storyKey={s.key} me={me} people={people} onDecide={decide} />)}
                      </Cell>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        </DndContext>
      )}
    </div>
  )
}

function Cell({ id, empty, children }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div ref={setNodeRef} data-cell={id} className={`flex min-h-[130px] flex-col gap-2 border-l border-gray-200 p-3 transition-colors ${isOver ? 'bg-blue-50 outline-2 -outline-offset-4 outline-dashed outline-blue-500' : ''}`}>
      {children.length ? children : <span className="m-auto text-xs text-gray-400">{empty}</span>}
    </div>
  )
}

function Card({ t, storyKey, me, people, onDecide }) {
  const editable = canEditTask(me, t)
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: String(t.id), disabled: !editable })
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const owner = people[t.ownerId]
  const approved = t.decision === 'approved'
  const canDecide = t.status === 'review' && !approved && canReview(me, t)
  const meta = [t.files ? `${t.files} file${t.files > 1 ? 's' : ''}` : '', t.links ? `${t.links} link${t.links > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')
  const stop = { onPointerDown: (e) => e.stopPropagation(), onKeyDown: (e) => e.stopPropagation() }
  const by = people[t.decidedBy]?.name ?? 'a manager'
  return (
    <div ref={setNodeRef} style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined} {...listeners} {...attributes} aria-roledescription={editable ? 'Draggable task' : 'Task'}
      className={`flex flex-col gap-2 rounded-[10px] border border-gray-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(16,24,40,.06)] ${isDragging ? 'z-20 opacity-80 shadow-lg' : ''} ${editable ? 'cursor-grab' : 'cursor-default opacity-90'}`}>
      <A href={`/stories/${storyKey}?task=${t.id}`} {...stop} className={`text-sm font-medium leading-snug hover:text-blue-700 ${t.status === 'done' ? 'text-gray-500 line-through' : ''}`}>{t.title}</A>
      <div className="flex items-center gap-2 text-xs text-gray-600">
        <Avatar name={owner?.name} image={owner?.image} id={t.ownerId} size={22} />
        <span className="truncate">{owner?.name.split(' ')[0]}</span><span className="text-gray-400">{t.key}</span>
        <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 font-medium">{pts(t.points)}</span>
      </div>
      {meta && <span className="text-xs text-gray-500">{meta}</span>}
      {t.status === 'review' && approved && <Badge color="green" text={`Approved by ${by}`} sub="Can be moved to Closed" />}
      {t.status === 'review' && !approved && !canDecide && <Badge color="amber" text="Waiting for review" sub={t.reviewerId ? `Reviewer: ${people[t.reviewerId]?.name}` : 'Manager, MD or Main Admin'} />}
      {t.status === 'inprogress' && t.reviewerId && t.decision !== 'changes' && <span className="text-[11px] text-gray-500">Reviewer: {people[t.reviewerId]?.name}</span>}
      {t.status === 'done' && approved && <Badge color="green" text={`Approved by ${by}`} />}
      {t.status === 'inprogress' && t.decision === 'changes' && <Badge color="red" text={`Changes requested by ${by}`} sub={t.decisionNote ?? undefined} />}
      {canDecide && (
        <div {...stop} className="flex flex-col gap-1.5 rounded-lg bg-blue-50 p-2">
          <label className="text-xs font-semibold text-blue-900" htmlFor={`d-${t.id}`}>Review decision</label>
          {!asking ? (
            <select id={`d-${t.id}`} value="" onChange={(e) => { if (e.target.value === 'approve') onDecide(t, 'approve'); else if (e.target.value === 'changes') setAsking(true) }} className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-sm">
              <option value="">Choose…</option><option value="approve">Approve</option><option value="changes">Request changes</option>
            </select>
          ) : (
            <div className="flex flex-col gap-1.5">
              <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change?" className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-sm" />
              <div className="flex gap-1.5">
                <button onClick={() => { onDecide(t, 'changes', note); setAsking(false); setNote('') }} className="btn-primary h-8 px-3 text-xs">Send back</button>
                <button onClick={() => setAsking(false)} className="btn h-8 px-3 text-xs">Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Badge({ color, text, sub }) {
  const c = { green: ['bg-green-50', 'text-green-800', 'bg-green-500', '✓'], amber: ['bg-amber-50', 'text-amber-800', 'bg-amber-500', '…'], red: ['bg-red-50', 'text-red-800', 'bg-red-500', '!'] }[color]
  return (
    <div className={`flex flex-col gap-0.5 rounded-lg px-2 py-1.5 ${c[0]}`}>
      <span className={`flex items-center gap-1.5 text-xs font-semibold ${c[1]}`}><span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${c[2]}`}>{c[3]}</span>{text}</span>
      {sub && <span className="pl-[22px] text-[11px] text-gray-600">{sub}</span>}
    </div>
  )
}
