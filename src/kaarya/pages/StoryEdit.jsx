import { useState } from 'react'
import { api, formJson, refreshAll, useForm } from '../api.js'
import { A, go } from '../router.jsx'
import { PRIORITIES } from '../rules.js'
import { FormMsg, Submit } from '../ui.jsx'

export function StoryEdit({ story: s }) {
  const f = useForm((fd) => api(`/stories/${s.id}`, { method: 'PATCH', json: formJson(fd) }))
  return (
    <form onSubmit={f.onSubmit} className="flex flex-col gap-3">
      <label className="label">Title<input name="title" defaultValue={s.title} required className="input" /></label>
      <label className="label">Story statement<textarea name="statement" rows={2} defaultValue={s.statement ?? ''} className="input" /></label>
      <label className="label">Description<textarea name="description" rows={6} defaultValue={s.description ?? ''} className="input" /></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="label">Story points<input name="points" type="number" min={0} max={100} defaultValue={s.points ?? ''} className="input" /></label>
        <label className="label">Priority<select name="priority" defaultValue={s.priority} className="input">{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="label">Due date<input name="dueDate" type="date" defaultValue={s.dueDate ?? ''} className="input" /></label>
      </div>
      <FormMsg state={f.state} />
      <div className="flex gap-2"><Submit pending={f.pending}>Save story</Submit><A href={`/stories/${s.key}`} className="btn">Done</A></div>
    </form>
  )
}

export function DeleteStory({ storyId, storyKey }) {
  const [sure, setSure] = useState(false)
  const [pending, setPending] = useState(false)
  const [err, setErr] = useState('')
  const del = async () => {
    setPending(true)
    try { await api(`/stories/${storyId}`, { method: 'DELETE' }); go('/stories'); refreshAll() } catch (e) { setErr(e.message) } finally { setPending(false) }
  }
  return (
    <section className="card flex flex-col gap-2 p-5">
      <h2 className="eyebrow">Delete story</h2>
      {!sure ? <button onClick={() => setSure(true)} className="btn-danger self-start">Delete {storyKey}…</button> : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-red-800">This deletes the story with all its tasks, files and messages. It can&apos;t be undone.</p>
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          <div className="flex gap-2"><button onClick={del} disabled={pending} className="btn-danger">{pending ? 'Deleting…' : 'Yes, delete'}</button><button type="button" onClick={() => setSure(false)} className="btn">Keep it</button></div>
        </div>
      )}
    </section>
  )
}
