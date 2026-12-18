import { useState } from 'react'
import { api, refreshAll, useData } from '../api.js'
import { A } from '../router.jsx'
import { pts, timeAgo } from '../format.js'
import { Avatar, Loading, PageHead } from '../ui.jsx'

export default function Reviews() {
  const { data } = useData('/reviews')
  if (!data) return <Loading />
  const { waiting, upcoming, done, people } = data
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="My reviews" eyebrow="Tasks people asked you to review" />
      <section className="card mb-5 overflow-hidden">
        <h2 className="border-b border-gray-200 bg-gray-50 px-5 py-3 font-semibold">Waiting for you <span className="font-normal text-gray-500">· {waiting.length}</span></h2>
        {waiting.length === 0 && <p className="px-5 py-6 text-center text-sm text-gray-500">Nothing to review right now.</p>}
        {waiting.map((t) => <ReviewRow key={t.id} t={t} people={people} />)}
      </section>
      <div className="flex flex-wrap items-start gap-5">
        <section className="card min-w-0 flex-[1_1_380px] overflow-hidden">
          <h2 className="border-b border-gray-200 bg-gray-50 px-5 py-3 font-semibold">Coming to you <span className="font-normal text-gray-500">· still in progress</span></h2>
          {upcoming.length === 0 && <p className="px-5 py-4 text-sm text-gray-500">None.</p>}
          {upcoming.map((t) => (
            <A key={t.id} href={`/stories/${t.storyKey}?task=${t.id}`} className="flex items-center gap-3 border-b border-gray-100 px-5 py-2.5 text-sm last:border-b-0 hover:bg-gray-50">
              <Avatar name={people[t.ownerId]?.name} image={people[t.ownerId]?.image} id={t.ownerId} size={24} />
              <span className="min-w-0 flex-1 truncate">{t.title}</span><span className="text-xs text-gray-500">{t.storyKey}</span>
            </A>
          ))}
        </section>
        <section className="card min-w-0 flex-[1_1_380px] overflow-hidden">
          <h2 className="border-b border-gray-200 bg-gray-50 px-5 py-3 font-semibold">Recently decided by you</h2>
          {done.length === 0 && <p className="px-5 py-4 text-sm text-gray-500">None yet.</p>}
          {done.map((t) => (
            <A key={t.id} href={`/stories/${t.storyKey}?task=${t.id}`} className="flex items-center gap-3 border-b border-gray-100 px-5 py-2.5 text-sm last:border-b-0 hover:bg-gray-50">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.decision === 'approved' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{t.decision === 'approved' ? 'Approved' : 'Changes'}</span>
              <span className="min-w-0 flex-1 truncate">{t.title}</span><span className="text-xs text-gray-500">{timeAgo(new Date(t.decidedAt))}</span>
            </A>
          ))}
        </section>
      </div>
    </div>
  )
}

function ReviewRow({ t, people }) {
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const decide = async (decision) => {
    setErr('')
    try { await api(`/tasks/${t.id}/decide`, { method: 'POST', json: { decision, note } }); refreshAll() } catch (e) { setErr(e.message) }
  }
  const slow = t.waitingHours >= 24
  return (
    <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-3.5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={people[t.ownerId]?.name} image={people[t.ownerId]?.image} id={t.ownerId} size={32} />
        <div className="min-w-[220px] flex-1">
          <A href={`/stories/${t.storyKey}?task=${t.id}`} className="font-semibold hover:text-blue-700">{t.title}</A>
          <p className="text-xs text-gray-600">{people[t.ownerId]?.name} · {t.key} in <span className="font-semibold text-blue-700">{t.storyKey}</span> {t.storyTitle}{t.team ? ` · ${t.team}` : ''} · {pts(t.points)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slow ? 'bg-amber-50 text-amber-900' : 'bg-gray-100 text-gray-700'}`}>Waiting {t.waitingHours < 1 ? 'under an hour' : `${t.waitingHours} h`}</span>
        {!asking && <>
          <button onClick={() => decide('approve')} className="btn-primary h-9">Approve</button>
          <button onClick={() => setAsking(true)} className="btn h-9">Request changes</button>
        </>}
      </div>
      {asking && (
        <div className="flex flex-wrap gap-2 pl-11">
          <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change?" className="input h-9 min-w-[220px] flex-1" />
          <button onClick={() => decide('changes')} className="btn-primary h-9">Send back</button>
          <button onClick={() => setAsking(false)} className="btn h-9">Cancel</button>
        </div>
      )}
      {err && <p role="alert" className="pl-11 text-sm text-red-700">{err}</p>}
    </div>
  )
}
