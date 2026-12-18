import { useState } from 'react'
import { api, formJson, refreshAll, useData, useForm } from '../api.js'
import { A } from '../router.jsx'
import { FormMsg, Loading, Submit } from '../ui.jsx'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const KIND_STYLE = { sprint: 'bg-blue-100 text-blue-800', due: 'bg-amber-100 text-amber-900', meet: 'bg-green-100 text-green-800' }
const ist = (d) => new Date(new Date(d).getTime() + 5.5 * 3600e3).toISOString()

export default function Calendar({ me, query }) {
  const mine = query.mine === '1'
  const { data } = useData(`/calendar${query.m ? `?m=${query.m}` : ''}`)
  const [err, setErr] = useState('')
  if (!data) return <Loading />
  const [y, m] = data.month.split('-').map(Number)
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
  const q = (mm, mi = mine) => `/calendar?m=${mm}${mi ? '&mine=1' : ''}`
  const act = async (fn) => { setErr(''); try { await fn(); refreshAll() } catch (e) { setErr(e.message) } }

  const byDay = new Map()
  const add = (d, it) => byDay.set(d, [...(byDay.get(d) ?? []), it])
  for (const r of data.due) if (!mine || r.mine) add(r.due, { label: `${r.key} due`, kind: 'due', to: `/stories/${r.key}`, title: r.title })
  for (const s of data.sprints) {
    if (s.start) add(s.start, { label: `${s.name} starts`, kind: 'sprint', to: '/stories' })
    if (s.end) add(s.end, { label: `${s.name} ends`, kind: 'sprint', to: '/stories' })
  }
  const shown = data.events.filter((e) => !mine || e.invited)
  for (const e of shown) add(ist(e.startsAt).slice(0, 10), { label: `${ist(e.startsAt).slice(11, 16)} ${e.title}`, kind: 'meet', href: e.meetingUrl, title: e.title })

  const firstDow = (new Date(`${data.month}-01T00:00:00Z`).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const cells = Array.from({ length: Math.ceil((firstDow + days) / 7) * 7 }, (_, i) => {
    const d = i - firstDow + 1
    return d < 1 || d > days ? null : `${data.month}-${String(d).padStart(2, '0')}`
  })
  const pending = data.events.filter((e) => e.response === 'pending')

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{MONTHS[m - 1]} {y}</h1>
        <div className="flex gap-1">
          <A href={q(prev)} className="btn h-9" aria-label="Previous month">‹</A>
          <A href={q(data.today.slice(0, 7))} className="btn h-9">Today</A>
          <A href={q(next)} className="btn h-9" aria-label="Next month">›</A>
        </div>
        <A href={q(data.month, !mine)} className={`btn h-9 ${mine ? 'border-blue-600 bg-blue-50 text-blue-700' : ''}`}>Only my items</A>
      </div>
      {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</p>}

      {pending.length > 0 && (
        <section className="card flex flex-col gap-2 p-4">
          <h2 className="text-sm font-semibold">Invites waiting for your answer</h2>
          {pending.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="flex-1">{e.title} · {ist(e.startsAt).slice(0, 10)} {ist(e.startsAt).slice(11, 16)}</span>
              <button onClick={() => act(() => api(`/events/${e.id}/respond`, { method: 'POST', json: { response: 'accepted' } }))} className="btn h-8">Accept</button>
              <button onClick={() => act(() => api(`/events/${e.id}/respond`, { method: 'POST', json: { response: 'declined' } }))} className="btn h-8">Decline</button>
            </div>
          ))}
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-gray-200">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2.5 py-2 text-xs font-semibold text-gray-600">{d}</div>)}</div>
            <div className="grid grid-cols-7">
              {cells.map((d, i) => (
                <div key={i} className={`flex min-h-28 min-w-0 flex-col gap-1 border-b border-r border-gray-100 p-1.5 ${d ? 'bg-white' : 'bg-gray-50'}`}>
                  {d && <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${d === data.today ? 'bg-blue-600 font-semibold text-white' : 'text-gray-700'}`}>{Number(d.slice(8))}</span>}
                  {d && (byDay.get(d) ?? []).map((it, j) => it.to
                    ? <A key={j} href={it.to} title={it.title ?? it.label} className={`truncate rounded px-1.5 py-0.5 text-[11px] ${KIND_STYLE[it.kind]}`}>{it.label}</A>
                    : it.href ? <a key={j} href={it.href} target="_blank" rel="noopener noreferrer" title={it.title} className={`truncate rounded px-1.5 py-0.5 text-[11px] ${KIND_STYLE[it.kind]}`}>{it.label}</a>
                      : <span key={j} title={it.title ?? it.label} className={`truncate rounded px-1.5 py-0.5 text-[11px] ${KIND_STYLE[it.kind]}`}>{it.label}</span>)}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 border-t border-gray-200 px-4 py-3 text-xs text-gray-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-100" />Sprint dates</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-100" />Story due</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-green-100" />Meeting (click to join)</span>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <EventForm today={data.today} people={data.people} />
        <section className="card flex min-w-[280px] flex-[1_1_300px] flex-col gap-2 p-5">
          <h2 className="font-semibold">Meetings this month</h2>
          {shown.map((e) => (
            <div key={e.id} className="flex items-center gap-2 border-t border-gray-100 pt-2 text-sm">
              <span className="w-24 shrink-0 text-gray-600">{Number(ist(e.startsAt).slice(8, 10))} {MONTHS[m - 1].slice(0, 3)} · {ist(e.startsAt).slice(11, 16)}</span>
              {e.meetingUrl ? <a href={e.meetingUrl} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium text-blue-700 hover:underline">{e.title}</a> : <span className="min-w-0 flex-1 truncate font-medium">{e.title}</span>}
              {e.canDelete && <button onClick={() => act(() => api(`/events/${e.id}`, { method: 'DELETE' }))} className="text-xs font-semibold text-gray-500 hover:text-red-700">Delete</button>}
            </div>
          ))}
          {shown.length === 0 && <p className="text-sm text-gray-500">No meetings this month.</p>}
        </section>
      </div>
    </div>
  )
}

function EventForm({ today, people }) {
  const f = useForm((fd) => api('/events', { method: 'POST', json: formJson(fd, { many: ['attendees'] }) }), { reset: true })
  return (
    <form onSubmit={f.onSubmit} className="card grid min-w-0 flex-[2_1_520px] gap-4 p-5 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">New meeting</h2>
      <label className="label sm:col-span-2">Title<input name="title" required className="input" placeholder="Sprint review" /></label>
      <label className="label">Date<input name="date" type="date" required defaultValue={today} className="input" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Time (IST)<input name="time" type="time" defaultValue="10:00" className="input" /></label>
        <label className="label">Minutes<input name="duration" type="number" min={15} step={15} defaultValue={30} className="input" /></label>
      </div>
      <label className="label sm:col-span-2">Meeting link <span className="hint">Google Meet, Zoom or Teams</span><input name="meetingUrl" type="url" className="input" placeholder="https://meet.google.com/…" /></label>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-semibold text-gray-700">Invite</legend>
        <div className="flex flex-wrap gap-2">
          {people.map((u) => (
            <label key={u.id} className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-3 text-sm has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50">
              <input type="checkbox" name="attendees" value={u.id} className="h-4 w-4 accent-blue-600" />{u.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="label sm:col-span-2">Notes<textarea name="description" rows={2} className="input" /></label>
      <div className="sm:col-span-2"><FormMsg state={f.state} /></div>
      <div><Submit pending={f.pending}>Add meeting</Submit></div>
    </form>
  )
}
