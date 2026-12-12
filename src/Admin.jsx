import { useEffect, useState } from 'react'
import * as data from './data.js'
import './admin.css'
import { isoDate, hiddenReason } from './dates.js'

const api = async (url, method = 'GET', body) => {
  const r = await fetch('/api/' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || 'Server is not running.')
  return j
}
const PAGES = {
  'Services': ['SERVICES'], 'FAQ': ['FAQS'], 'Home': ['INDUSTRIES', 'WHY', 'STEPS'], 'Gallery': ['SETTINGS', 'GALLERY'],
  'Contact': ['COMPANY'], 'Careers text': ['PERKS', 'HIRING_STEPS'],
}
const has = (item, q) => JSON.stringify(item).toLowerCase().includes(q.toLowerCase())
const load0 = id => (window.__content ||= {})[id] ?? data[id]
const isRecords = v => Array.isArray(v) && typeof v[0] === 'object'
const titleOf = (x, i) => x.title || x.q || x.name || `Block ${i + 1}`

const blank = v => Array.isArray(v) ? (v.every(x => typeof x === 'string') ? [] : v.map(blank))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]))
  : typeof v === 'boolean' ? true : typeof v === 'number' ? 0 : ''

const LABELS = { title: 'Title', dept: 'Department', type: 'Job type', mode: 'Work mode', location: 'Location', experience: 'Experience', posted: 'Posted', closes: 'Last date to apply', summary: 'Short summary', about: 'About the role', does: 'Work to do (one per line)', needs: 'Skills needed (one per line)', nice: 'Good to have (one per line)', open: 'Open for applications' }
function Field({ value, set }) {
  if (typeof value === 'boolean') return <input type="checkbox" checked={value} onChange={e => set(e.target.checked)} />
  if (typeof value !== 'object' || !value) return <textarea rows={String(value).length > 70 ? 3 : 1} value={value ?? ''} onChange={e => set(typeof value === 'number' ? Number(e.target.value) || 0 : e.target.value)} />
  if (Array.isArray(value) && value.every(x => typeof x === 'string'))
    return <textarea rows={value.length + 1} value={value.join('\n')} onChange={e => set(e.target.value.split('\n'))} />
  const list = Array.isArray(value)
  return Object.entries(value).filter(([k]) => k !== 'id' && k !== 'hidden').map(([k, v]) => (
    <label key={k} className={typeof v === 'object' ? 'card' : ''}>
      <b>{list ? `#${+k + 1}` : LABELS[k] || k}</b>
      {k === 'posted' || k === 'closes'
        ? <input type="date" value={isoDate(v)} onChange={e => set({ ...value, [k]: e.target.value })} />
        : <Field value={v} set={n => set(list ? value.map((x, i) => i === +k ? n : x) : { ...value, [k]: n })} />}
    </label>
  ))
}

// Job form with a fixed field order (the database does not keep the order of fields)
function JobForm({ job, set }) {
  const up = k => e => set({ ...job, [k]: e.target.value })
  const input = (k, label, hint) => <label>{label}<input value={job[k] ?? ''} placeholder={hint} onChange={up(k)} /></label>
  const pick = (k, label, options) => <label>{label}
    <select value={job[k] ?? ''} onChange={up(k)}>
      {!options.includes(job[k]) && <option value={job[k] ?? ''}>{job[k] || 'Select'}</option>}
      {options.map(o => <option key={o}>{o}</option>)}
    </select></label>
  const date = (k, label) => <label>{label}<input type="date" value={isoDate(job[k])} onChange={up(k)} /></label>
  const lines = (k, label) => <label>{label}<textarea rows="5" value={(job[k] || []).join('\n')} onChange={e => set({ ...job, [k]: e.target.value.split('\n') })} /></label>
  const group = (title, children, wide) => <fieldset><legend>{title}</legend><div className={wide ? 'one' : 'three'}>{children}</div></fieldset>
  return <div className="jobform">
    {group('Job basics', <>
      {input('title', 'Job title', 'For example React Developer')}
      {pick('dept', 'Department', data.JOB_DEPARTMENTS.slice(1))}
      {pick('type', 'Job type', data.JOB_TYPES.slice(1))}
      {pick('mode', 'Work mode', data.JOB_MODES.slice(1))}
      {input('location', 'Location', 'For example Pune')}
      {input('experience', 'Experience', 'For example 2 to 4 years')}
    </>)}
    {group('Dates and status', <>
      {date('posted', 'Posted on')}
      {date('closes', 'Last date to apply (optional)')}
      <label className="openbox"><input type="checkbox" checked={job.open !== false} onChange={e => set({ ...job, open: e.target.checked })} /> Open for applications</label>
    </>)}
    {group('Description', <>
      <label>Short summary (shown on the job card)<textarea rows="2" value={job.summary ?? ''} onChange={up('summary')} /></label>
      <label>About the role<textarea rows="4" value={job.about ?? ''} onChange={up('about')} /></label>
    </>, true)}
    {group('Requirements (one point per line)', <>
      {lines('does', 'Work to do')}
      {lines('needs', 'Skills needed')}
      {lines('nice', 'Good to have')}
    </>, true)}
  </div>
}

function Editor({ id }) {
  const [value, setValue] = useState(() => load0(id))
  const [history, setHistory] = useState([])
  const [open, setOpen] = useState(0)
  const [msg, setMsg] = useState('All saved')
  const [phone, setPhone] = useState(false)
  const jobs = id === 'JOBS'
  const records = isRecords(value)
  const change = next => { setHistory([...history, value]); setValue(next); setMsg('Unsaved changes') }
  const undo = () => { setValue(history.at(-1)); setHistory(history.slice(0, -1)); setMsg('Unsaved changes') }
  const fresh = item => ({ ...item, ...('id' in item && { id: `${id.toLowerCase()}-${Date.now()}` }) })
  const insert = (at, item) => { change([...value.slice(0, at), item, ...value.slice(at)]); setOpen(at) }
  const add = () => {
    const item = fresh(blank(value[0]))
    if ('title' in item) item.title = jobs ? 'New job' : 'New block'
    if ('cat' in item) item.cat = value[0].cat
    if (jobs) item.posted = new Date().toISOString().slice(0, 10)
    insert(value.length, item)
  }
  // writes to the database; the website reads it on its next load
  const publish = async (next, done = 'Saved and published') => {
    try {
      await api('admin/content/' + id, 'PUT', { value: next })
      window.__content[id] = next; setMsg(done); return true
    } catch (e) { setMsg(e.message); return false }
  }
  // remove / hide / show / move / close job: change the list AND publish straight away
  const apply = async (next, done) => {
    if (records && !next.some(x => !x.hidden)) return setMsg('Keep at least one block visible.')
    change(next); await publish(next, done)
  }
  const move = (i, d) => {
    const n = [...value]
    ;[n[i], n[i + d]] = [n[i + d], n[i]]
    apply(n, 'Moved and published'); setOpen(i + d)
  }
  const patch = (i, item) => change(value.map((x, j) => j === i ? item : x))
  const patchNow = (i, item, done) => apply(value.map((x, j) => j === i ? item : x), done)
  const save = async () => {
    if (records && !value.some(x => !x.hidden)) return setMsg('Keep at least one block visible.')
    if (await publish(value)) setHistory([])
  }
  const current = records ? value[open] : null
  return (
    <section>
      <div className="bar">
        <h3>{id.replace('_', ' ')}</h3><span>{msg}</span>
        <button disabled={!history.length} onClick={undo}>Undo</button>
        <button className="orange" onClick={save}>Save and publish</button>
      </div>
      <div className="cols">
        {records && <div className="list">
          {value.map((item, i) => (
            <div key={i} className={i === open ? 'block on' : 'block'}>
              <button className="title" onClick={() => setOpen(i)}>{titleOf(item, i)}
                <small className={(jobs ? hiddenReason(item) : item.hidden) ? 'off' : 'live'}>{jobs ? (hiddenReason(item) ? `Not on website: ${hiddenReason(item)}` : 'Live') : item.hidden ? 'Hidden' : 'Shown on website'}</small>
              </button>
              {!jobs && <div>
                <button aria-label="Move up" disabled={!i} onClick={() => move(i, -1)}>↑</button>
                <button aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button onClick={() => patchNow(i, { ...item, hidden: !item.hidden }, item.hidden ? 'Shown on website' : 'Hidden from website')}>{item.hidden ? 'Show' : 'Hide'}</button>
              </div>}
            </div>
          ))}
          <button className="add" onClick={add}>{jobs ? '+ Add job post' : '+ Add new block'}</button>
        </div>}
        <section className="grow">
          {!records && <Field value={value} set={change} />}
          {records && !current && <p>Choose an item from the list.</p>}
          {current && <div key={open}>
            {jobs ? <JobForm job={current} set={n => patch(open, n)} /> : <Field value={current} set={n => patch(open, n)} />}
            <div className="actions">
              <button className="orange" onClick={save}>Save and publish</button>
              {jobs && <button onClick={() => patchNow(open, { ...current, open: current.open === false }, current.open === false ? 'Job reopened and published' : 'Job closed and published')}>{current.open === false ? 'Reopen' : 'Close job'}</button>}
              <button onClick={() => insert(open + 1, fresh(current))}>Duplicate</button>
              <button className="danger" disabled={value.length < 2} onClick={() => { apply(value.filter((_, j) => j !== open), 'Removed from website'); setOpen(-1) }}>Delete</button>
            </div>
          </div>}
        </section>
        {!jobs && <aside className="preview">
          <button onClick={() => setPhone(!phone)}>{phone ? 'Desktop view' : 'Phone view'}</button>
          <div style={{ maxWidth: phone ? 260 : '100%' }}>
            <small>Simple preview{current?.hidden ? ' (this block is hidden)' : ''}</small>
            {(records ? (current ? [current] : []) : [value]).map((item, i) => (
              <article key={i}>{Object.entries(item).filter(([k, v]) => k !== 'id' && typeof v === 'string' && v).slice(0, 3).map(([k, v]) => <p key={k}>{v}</p>)}</article>
            ))}
          </div>
        </aside>}
      </div>
    </section>
  )
}

function Leads() {
  const [list, setList] = useState([])
  const [type, setType] = useState('All')
  const [q, setQ] = useState('')
  const [pick, setPick] = useState('')
  const load = () => api('admin/leads').then(setList).catch(() => {})
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t) }, [])
  const shown = list.filter(l => (type === 'All' || l.type === type) && has(l, q))
  const cur = shown.find(l => l.id === pick) || shown[0]
  const done = list.filter(l => l.done).length
  return (
    <>
      <div className="stats">{[['Total', list.length], ['New', list.length - done], ['Done', done], ['Job applications', list.filter(l => l.type === 'Job application').length]].map(([k, n]) => <div key={k}><strong>{n}</strong>{k}</div>)}</div>
      <div>{['All', 'Book a call', 'Get in touch', 'Job application'].map(t => <button key={t} className={t === type ? 'chip on' : 'chip'} onClick={() => setType(t)}>{t}</button>)}</div>
      <div className="cols">
        <div className="list">
          <input aria-label="Search" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} />
          {shown.map(l => <button key={l.id} className={l === cur ? 'block on' : 'block'} onClick={() => setPick(l.id)}><b>{l.fields.name || 'No name'}</b><br />{l.type} · {l.done ? 'Done' : 'New'}</button>)}
        </div>
        <section className="grow">
          {!cur ? <p>No enquiries here yet.</p> : <div key={cur.id}>
            <h2>{cur.fields.name}</h2><small>{cur.type} · {new Date(cur.date).toLocaleString()}</small>
            {Object.entries(cur.fields).map(([k, v]) => v && <p key={k}><b>{k.replaceAll('_', ' ')}:</b> {v}</p>)}
            {cur.resume && <div className="resume">
              <span><b>{cur.resume.name}</b><br />{Math.ceil(cur.resume.size / 1024)} KB · uploaded by applicant</span>
              <a href={`/api/admin/leads/${cur.id}/resume`} download>Download resume</a>
            </div>}
            <label>Private note (saves when you click outside)<textarea rows="3" defaultValue={cur.note} onBlur={e => api('admin/leads/' + cur.id, 'PATCH', { note: e.target.value }).then(load)} /></label>
            <button className="orange" onClick={() => api('admin/leads/' + cur.id, 'PATCH', { done: !cur.done }).then(load)}>{cur.done ? 'Reopen' : 'Mark done'}</button>
            {cur.fields.email && <a className="chip" href={'mailto:' + encodeURI(cur.fields.email)}>Reply by email</a>}
            <button className="danger" onClick={() => confirm('Delete this enquiry?') && api('admin/leads/' + cur.id, 'DELETE').then(load)}>Delete</button>
          </div>}
        </section>
      </div>
    </>
  )
}

function Form({ fields, button, onSubmit, labels }) {
  const [msg, setMsg] = useState('')
  const [show, setShow] = useState(false)
  const submit = async e => {
    e.preventDefault()
    const form = e.target
    try { await onSubmit(Object.fromEntries(new FormData(form))); form.reset(); setMsg('Done.') } catch (x) { setMsg(x.message) }
  }
  return (
    <form onSubmit={submit}>
      {fields.map(f => <label key={f}>{labels && f[0].toUpperCase() + f.slice(1)}<input name={f} placeholder={f} aria-label={f} type={f.includes('password') && !show ? 'password' : 'text'} required /></label>)}
      {fields.some(f => f.includes('password')) && <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>}
      <button className="primary">{button}</button> {msg}
    </form>
  )
}

const EMPTY_ADMIN = { name: '', login: '', password: '', photo: '' }

function Admins({ me }) {
  const [list, setList] = useState([])
  const [f, setF] = useState(EMPTY_ADMIN)
  const [panel, setPanel] = useState(true)
  const [show, setShow] = useState(false)
  const [q, setQ] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const [copied, setCopied] = useState(false)
  const load = () => api('admin/admins').then(setList).catch(e => setNotice(e.message))
  useEffect(() => { load() }, [])
  const input = key => ({ value: f[key], onChange: e => setF({ ...f, [key]: e.target.value }) })
  const n = f.password.length
  const create = async e => {
    e.preventDefault()
    try {
      const login = f.login.trim()
      await api('admin/admins', 'POST', { ...f, login })
      setCreated({ name: f.name, login, password: f.password }); setCopied(false)
      setNotice(''); setF(EMPTY_ADMIN); setError(''); setPanel(false); load()
    } catch (x) { setError(x.message) }
  }
  const signInUrl = location.origin + '/#/admin'
  const copy = async () => {
    const text = `Admin sign in\nAddress: ${signInUrl}\nLogin: ${created.login}\nPassword: ${created.password}`
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false) }
  }
  const remove = async a => {
    if (confirmId !== a.login) return setConfirmId(a.login)
    try {
      await api('admin/admins/' + encodeURIComponent(a.login), 'DELETE')
      setNotice(`${a.name} was removed.`); load()
    } catch (x) { setNotice(x.message) }
    setConfirmId('')
  }
  return (
    <div className="cols">
      <div className="grow">
        <div className="bar">
          <h3>{list.length} with access</h3>
          <button className="navy" onClick={() => { setPanel(true); setNotice('') }}>+ Add admin</button>
        </div>
        <input aria-label="Search admins" placeholder="Search by name or login" value={q} onChange={e => setQ(e.target.value)} />
        {notice && <p className="ad-notice" role="status">{notice}</p>}
        {created && <section className="ad-cred" role="status">
          <h3>{created.name} can now sign in</h3>
          <p>Saved in the database. This admin has the same full access and the same dashboard as you. Share these details now: the password is stored scrambled and cannot be shown again.</p>
          <p><b>Address:</b> {signInUrl}<br /><b>Login:</b> {created.login}<br /><b>Password:</b> {created.password}</p>
          <button className="navy" onClick={copy}>{copied ? 'Copied' : 'Copy details'}</button>
          <button onClick={() => setCreated(null)}>Done</button>
        </section>}
        <section>
          {list.filter(a => `${a.name} ${a.login}`.toLowerCase().includes(q.toLowerCase())).map(a => (
            <div className="ad-row" key={a.login}>
              <Avatar me={a} />
              <div><b>{a.name}</b><br /><small>{a.login}</small></div>
              {a.login === me.login ? <span className="chip">You</span>
                : <button className="danger" onClick={() => remove(a)}>{confirmId === a.login ? 'Click again to remove' : 'Remove'}</button>}
            </div>
          ))}
        </section>
      </div>
      {panel && <section className="ad-panel">
        <div className="bar"><h3>New admin</h3><button onClick={() => setPanel(false)}>Close</button></div>
        <form onSubmit={create}>
          <div className="ad-row">
            <Avatar me={{ photo: f.photo, name: f.name || '?' }} />
            <label>Add photo<input type="file" accept="image/*" onChange={async e => e.target.files[0] && setF({ ...f, photo: await shrink(e.target.files[0]) })} /></label>
          </div>
          <label>Full name<input required {...input('name')} /></label>
          <label>Login<input required {...input('login')} /></label>
          <label>Password<input required minLength="8" type={show ? 'text' : 'password'} {...input('password')} /></label>
          <meter min="0" max="12" low="8" high="11" optimum="12" value={Math.min(n, 12)} />
          <small>{n < 8 ? 'Use 8 or more characters' : n < 12 ? 'Good length' : 'Strong length'}</small><br />
          <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>
          <button className="navy">Create admin</button>
          <p className="danger" role="alert">{error}</p>
        </form>
      </section>}
    </div>
  )
}

const shrink = async file => {
  const img = await createImageBitmap(file)
  const c = Object.assign(document.createElement('canvas'), { width: 160, height: 160 })
  const s = Math.min(img.width, img.height)
  c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160)
  return c.toDataURL('image/jpeg', 0.85)
}
const Avatar = ({ me }) => me.photo ? <img className="avatar" src={me.photo} alt={me.name} /> : <span className="avatar">{me.name[0]}</span>

export default function Admin() {
  const [me, setMe] = useState(null)
  const [tab, setTab] = useState('Enquiries')
  const [menu, setMenu] = useState(false)
  const [page, setPage] = useState('Services')
  useEffect(() => { api('admin/me').then(setMe).catch(() => {}) }, [])
  const website = () => { location.hash = ''; location.reload() }
  if (!me) return (
    <div className="adm login">
      <aside>
        <span className="portal-tag">ADMIN PORTAL</span>
        <div><span className="line" /><p>Welcome to</p><h1><span style={{ color: '#ff3b47' }}>Shree Gajanan</span> Technologies Pvt Ltd</h1></div>
        <div className="foot"><span>Enquiries</span><span>Careers</span><span>Website pages</span><span>Admins</span></div>
      </aside>
      <div className="side">
        <div className="box">
          <header><h2>Sign in</h2><p>Enter your admin details to continue.</p></header>
          <Form labels fields={['login', 'password']} button="Sign in" onSubmit={v => api('login', 'POST', v).then(setMe)} />
          <p className="note">Authorised administrators only.</p>
          <button className="back" onClick={website}>Back to website</button>
        </div>
      </div>
    </div>
  )
  const open = t => { setTab(t); setMenu(false) }
  return (
    <div className="adm shell">
      <nav>
        <b className="company"><span>Shree Gajanan</span><br />Technologies Pvt Ltd</b>
        {['Enquiries', 'Careers', 'Pages', 'Admins', 'My profile'].map(t => <button key={t} className={t === tab ? 'active' : ''} onClick={() => open(t)}>{t}</button>)}
        <button onClick={website}>View website</button>
      </nav>
      <main>
        <header>
          <h1>{tab}</h1>
          <span>{me.name}</span>
          <button className="profile" aria-label="Open profile menu" onClick={() => setMenu(!menu)}><Avatar me={me} /></button>
        </header>
        {menu && <div className="menu">
          <button onClick={() => open('My profile')}>Photo and password</button>
          <button onClick={() => api('logout', 'POST').then(() => setMe(null))}>Log out</button>
        </div>}
        {tab === 'Enquiries' && <Leads />}
        {tab === 'Careers' && <Editor id="JOBS" />}
        {tab === 'Pages' && <>
          <div>{Object.keys(PAGES).map(p => <button key={p} className={p === page ? 'chip on' : 'chip'} onClick={() => setPage(p)}>{p}</button>)}</div>
          {PAGES[page].map(id => <Editor key={id} id={id} />)}
        </>}
        {tab === 'Admins' && <Admins me={me} />}
        {tab === 'My profile' && <div className="cols">
          <section className="person list">
            <Avatar me={me} />
            <label>Upload new photo<input type="file" accept="image/*" onChange={async e => e.target.files[0] && api('admin/me', 'PUT', { photo: await shrink(e.target.files[0]) }).then(setMe)} /></label>
          </section>
          <section className="grow"><h3>Change password</h3><Form fields={['current password', 'password']} button="Change password" onSubmit={v => api('admin/me', 'PUT', { password: v.password, current: v['current password'] })} /></section>
        </div>}
      </main>
    </div>
  )
}
