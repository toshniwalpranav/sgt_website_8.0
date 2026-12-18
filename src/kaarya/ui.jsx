import { useRef, useState } from 'react'
import { api, refreshAll } from './api.js'
import { A } from './router.jsx'
import { fmtSize, initials, isUrl, linkLabel } from './format.js'
import { passwordScore } from './rules.js'

/** The Kaarya mark: a blue rounded square with a white K and a green dot. */
export function KaaryaLogo({ size = 44, bg = '#2563EB', ring = '#0F1E46' }) {
  const dot = Math.round(size * 0.27)
  return (
    <span aria-hidden="true" className="relative inline-flex shrink-0 items-center justify-center font-extrabold text-white"
      style={{ width: size, height: size, borderRadius: size * 0.25, background: bg, fontSize: size * 0.55, lineHeight: 1 }}>
      K
      <span className="absolute rounded-full bg-[#22C55E]" style={{ width: dot, height: dot, top: size * 0.12, right: size * 0.12, border: `${Math.max(2, size * 0.05)}px solid ${ring}` }} />
    </span>
  )
}

const COLORS = [['#DBEAFE', '#1E40AF'], ['#FEF0C7', '#93370D'], ['#DCFAE6', '#085D3A'], ['#FCE7F6', '#9E165F'], ['#F4F3FF', '#5925DC'], ['#CFF9FE', '#0E7090'], ['#FFE4E8', '#C01048'], ['#F2F4F7', '#344054']]

export function Avatar({ name, image, id, size = 28, ring = false }) {
  const extra = ring ? { border: '2px solid #fff', marginLeft: -6 } : {}
  if (!name) return <span title="Unassigned" style={{ width: size, height: size, ...extra }} className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-gray-300 text-[10px] text-gray-400">?</span>
  if (image) return <img src={image} alt={name} title={name} style={{ width: size, height: size, ...extra }} className="shrink-0 rounded-full object-cover" />
  const [bg, fg] = COLORS[(id ?? 0) % COLORS.length]
  return <span title={name} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36), background: bg, color: fg, ...extra }} className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold">{initials(name)}</span>
}

export function Submit({ children, pending, className = 'btn-primary', pendingText = 'Saving…' }) {
  return <button type="submit" disabled={pending} className={className}>{pending ? pendingText : children}</button>
}

/** Result of a form: green for success (with a link to copy when there is one), red for an error. */
export function FormMsg({ state }) {
  const [copied, setCopied] = useState(false)
  if (!state || (!state.ok && !state.error)) return null
  if (state.error) return <p role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{state.error}</p>
  return (
    <div role="status" className="flex flex-col gap-2 rounded-[10px] bg-green-50 px-3 py-2.5 text-sm text-green-800">
      <span className="font-medium">{state.ok}</span>
      {state.link && (
        <span className="flex flex-wrap items-center gap-2">
          <input readOnly value={state.link} aria-label="Link to copy" onFocus={(e) => e.currentTarget.select()} className="input h-9 min-w-0 flex-1 text-xs" />
          <button type="button" className="btn h-9" onClick={async () => { try { await navigator.clipboard.writeText(state.link); setCopied(true) } catch { /* copy blocked */ } }}>{copied ? 'Copied' : 'Copy link'}</button>
        </span>
      )}
    </div>
  )
}

export const Alert = ({ children, tone = 'red' }) => (
  <p role={tone === 'red' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm font-medium ${tone === 'red' ? 'bg-red-50 text-red-700' : tone === 'green' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-900'}`}>{children}</p>
)

const HINT = ['Too short', 'Weak: add upper and lower case letters', 'Fair: add a number', 'Good: a symbol or 12+ characters makes it strong', 'Strong password']
const COLOR = ['#F04438', '#F04438', '#F79009', '#2E90FA', '#17B26A']

/** New password + confirm, with a live strength bar. */
export function PasswordFields({ big = false, newLabel = 'New password' }) {
  const [pw, setPw] = useState('')
  const score = passwordScore(pw)
  const h = big ? 'input h-12' : 'input'
  return (
    <>
      <label className="label">{newLabel}<input name="password" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} className={h} /></label>
      <div className="-mt-2 flex flex-col gap-1.5" aria-live="polite">
        <span className="block h-1.5 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full transition-all" style={{ width: `${score * 25}%`, background: COLOR[score] }} /></span>
        <span className="text-xs text-gray-600">{pw ? HINT[score] : 'Use at least 8 characters with upper and lower case letters and a number.'}</span>
      </div>
      <label className="label">Confirm new password<input name="confirm" type="password" autoComplete="new-password" required className={h} /></label>
    </>
  )
}

export function PageHead({ eyebrow, title, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>{eyebrow && <p className="text-[13px] text-gray-500">{eyebrow}</p>}<h1 className="text-2xl font-bold tracking-tight">{title}</h1></div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export const Loading = () => <div className="flex min-h-[200px] items-center justify-center text-sm text-gray-500" role="status">Loading…</div>

export function Denied({ what }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
      <h1 className="text-lg font-semibold">You don&apos;t have access to {what}</h1>
      <p className="mt-1 text-sm text-gray-600">Ask a Manager, MD or Main Admin to give you this permission.</p>
      <A href="/board" className="btn mt-4">Back to the board</A>
    </div>
  )
}

export function NoProject({ canAdmin }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
      <h1 className="text-lg font-semibold">No project yet</h1>
      <p className="mt-1 text-sm text-gray-600">{canAdmin ? 'Create the first project in the Admin portal, then add stories to it.' : 'Ask your admin to create a project.'}</p>
      {canAdmin && <A href="/admin" className="btn-primary mt-4">Open Admin portal</A>}
    </div>
  )
}

const EXT = { PDF: ['#FEE4E2', '#B42318'], DOC: ['#DBEAFE', '#1E40AF'], DOCX: ['#DBEAFE', '#1E40AF'], XLS: ['#DCFAE6', '#085D3A'], XLSX: ['#DCFAE6', '#085D3A'], PNG: ['#F4F3FF', '#5925DC'], JPG: ['#F4F3FF', '#5925DC'], JPEG: ['#F4F3FF', '#5925DC'], ZIP: ['#FEF0C7', '#93370D'] }

/** Files (download) and links, with an add form and remove buttons when `canEdit`. */
export function Attachments({ storyId, taskId, files, links, canEdit, emptyText }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState(null)
  const [pending, setPending] = useState(false)
  const [link, setLink] = useState('')
  const form = useRef(null)
  const remove = async (kind, id) => { try { await api(`/attachments/${kind}/${id}`, { method: 'DELETE' }); refreshAll() } catch (e) { setState({ error: e.message }) } }
  const submit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setPending(true)
    try { const r = await api('/attachments', { method: 'POST', form: fd }); setState(r); setLink(''); form.current?.reset(); refreshAll() } catch (err) { setState({ error: err.message }) } finally { setPending(false) }
  }
  return (
    <div className="flex flex-col gap-2">
      {files.length === 0 && links.length === 0 && <p className="text-sm text-gray-500">{emptyText}</p>}
      {files.map((f) => {
        const ext = (f.name.split('.').pop() ?? 'FILE').toUpperCase().slice(0, 4)
        const [bg, fg] = EXT[ext] ?? ['#F2F4F7', '#344054']
        return (
          <div key={f.id} className="flex items-center gap-3 rounded-[10px] border border-gray-200 px-3 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold" style={{ background: bg, color: fg }}>{ext}</span>
            <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-sm font-medium">{f.name}</span><span className="text-xs text-gray-500">{fmtSize(f.size)}</span></span>
            <a href={`/api/kaarya/files/${f.id}`} className="btn h-9 px-3" download>Download</a>
            {canEdit && <button type="button" onClick={() => remove('file', f.id)} aria-label={`Remove ${f.name}`} className="h-9 rounded-lg px-2 text-sm font-semibold text-gray-500 hover:text-red-700">Remove</button>}
          </div>
        )
      })}
      {links.map((l) => (
        <div key={l.id} className="flex items-center gap-3 rounded-[10px] bg-gray-50 px-3 py-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#475467" strokeWidth="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-sm font-medium text-blue-700 hover:underline">{linkLabel(l.url)}</a>
          {canEdit && <button type="button" onClick={() => remove('link', l.id)} aria-label="Remove link" className="text-sm font-semibold text-gray-500 hover:text-red-700">Remove</button>}
        </div>
      ))}
      {canEdit && !open && <button type="button" onClick={() => setOpen(true)} className="btn h-9 self-start">+ Add file or link</button>}
      {canEdit && open && (
        <form ref={form} onSubmit={submit} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
          <input type="hidden" name="storyId" value={storyId} />
          {taskId && <input type="hidden" name="taskId" value={taskId} />}
          <label className="label font-medium">Files <span className="hint">up to 4 MB in total</span>
            <input type="file" name="files" multiple className="text-sm file:mr-3 file:rounded-lg file:border file:border-gray-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-semibold" />
          </label>
          <label className="label font-medium">Link<input name="links" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/…/pull/14" className="input h-10" /></label>
          {link && !isUrl(link) && <span className="text-xs text-red-700">Start the link with https://</span>}
          <FormMsg state={state} />
          <div className="flex gap-2"><Submit pending={pending} className="btn-primary h-9" pendingText="Uploading…">Add</Submit><button type="button" onClick={() => setOpen(false)} className="btn h-9">Close</button></div>
        </form>
      )}
    </div>
  )
}
