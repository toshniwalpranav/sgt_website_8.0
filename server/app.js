import express from 'express'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const here = p => fileURLToPath(new URL(p, import.meta.url))
import { neon } from '@neondatabase/serverless'
import { ADMIN_HASH } from './admin.js'

// Local: data is kept in server/db.json. On Vercel: in Postgres (DATABASE_URL).
const FILE = here('./db.json')
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null
const empty = () => ({ admins: [], leads: [], content: {} })

async function load() {
  let data, version
  if (sql) {
    await sql`create table if not exists store (id int primary key, version int not null, data jsonb not null)`
    await sql`insert into store values (1, 0, ${JSON.stringify(empty())}) on conflict (id) do nothing`
    ;[{ data, version }] = await sql`select data, version from store where id = 1`
  } else {
    if (process.env.VERCEL) throw new Error('DATABASE_URL is missing')
    data = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : empty()
  }
  data.sessions ||= {}
  for (const [k, v] of Object.entries(data.sessions)) if (!(v.until > Date.now())) delete data.sessions[k] // drop expired logins
  const main = data.admins.find(a => a.login === 'admin')
  if (main) main.hash = ADMIN_HASH
  else data.admins.unshift({ login: 'admin', name: 'Admin', photo: '', hash: ADMIN_HASH })
  return { data, version }
}
async function save({ data, version }) {
  if (!sql) return fs.writeFileSync(FILE, JSON.stringify(data, null, 2))
  const rows = await sql`update store set data = ${JSON.stringify(data)}, version = version + 1 where id = 1 and version = ${version} returning id`
  if (!rows.length) throw new Error('conflict')
}
// Resumes are kept apart from the main data so the website stays fast
const resumeFile = id => here(`./resumes/${id}.json`)
const table = () => sql`create table if not exists resumes (id text primary key, data text not null)`
async function putResume(id, data) {
  if (sql) { await table(); return sql`insert into resumes values (${id}, ${data})` }
  fs.mkdirSync(here('./resumes'), { recursive: true }); fs.writeFileSync(resumeFile(id), JSON.stringify(data))
}
async function getResume(id) {
  if (sql) { await table(); return (await sql`select data from resumes where id = ${id}`)[0]?.data }
  return fs.existsSync(resumeFile(id)) ? JSON.parse(fs.readFileSync(resumeFile(id))) : null
}
async function dropResume(id) {
  if (sql) { await table(); return sql`delete from resumes where id = ${id}` }
  fs.rmSync(resumeFile(id), { force: true })
}
const TYPES = { pdf: ['25504446', 'application/pdf'], doc: ['d0cf11e0', 'application/msword'], docx: ['504b0304', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'] }
const hash = (pw, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`
const check = (pw, h) => crypto.timingSafeEqual(Buffer.from(hash(pw, h.split(':')[0])), Buffer.from(h))
const text = (v, n = 3000) => String(v ?? '').slice(0, n)

const app = express()
app.use('/api/leads', express.json({ limit: '3mb' })) // room for a 2 MB resume
app.use(express.json({ limit: '1mb' }))
app.set('trust proxy', 1)
app.set('etag', false)
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex')
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store, max-age=0'); next() })
app.use('/api', (req, res, next) => load().then(s => { req.store = s; req.db = s.data; next() })
  .catch(e => { console.error(e); res.status(500).json({ error: 'Database is not connected.' }) }))
const done = (req, res, body = {}) => save(req.store).then(() => res.json(body))
  .catch(e => e.message === 'conflict'
    ? res.status(409).json({ error: 'Someone else saved at the same moment. Please try again.' })
    : res.status(500).json({ error: 'Could not save. Please try again.' }))
const hits = new Map()
const limit = (name, max) => (req, res, next) => {
  const k = name + req.ip, now = Date.now()
  const list = (hits.get(k) || []).filter(t => now - t < 600000)
  if (list.length >= max) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' })
  hits.set(k, [...list, now]); next()
}
const sid = req => /sid=(\w+)/.exec(req.headers.cookie || '')?.[1]
const session = req => { const s = req.db.sessions[sha(sid(req))]; return s?.until > Date.now() ? s.login : null }
const auth = (req, res, next) => {
  req.admin = req.db.admins.find(a => a.login === session(req))
  req.admin ? next() : res.status(401).json({ error: 'Please log in.' })
}
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
const pub = a => ({ login: a.login, name: a.name, photo: a.photo })
const bad = (res, error) => res.status(400).json({ error })

app.get('/api/content', (req, res) => { res.removeHeader('ETag'); res.json(req.db.content) })
app.post('/api/leads', limit('lead', 10), async (req, res) => {
  const { _subject, resume, ...rest } = req.body
  const fields = Object.fromEntries(Object.entries(rest).slice(0, 10).map(([k, v]) => [text(k, 40), text(v)]))
  const type = /^Call/.test(_subject) ? 'Book a call' : /^Job/.test(_subject) ? 'Job application' : 'Get in touch'
  const lead = { id: crypto.randomUUID(), type, date: new Date().toISOString(), done: false, fields }
  if (resume) {
    const name = text(resume.name, 100), t = TYPES[name.split('.').pop().toLowerCase()]
    const file = Buffer.from(String(resume.data || ''), 'base64')
    if (!t || file.length > 2 * 1024 * 1024 || file.subarray(0, 4).toString('hex') !== t[0]) return bad(res, 'Upload a PDF or Word file up to 2 MB.')
    try { await putResume(lead.id, file.toString('base64')) } catch (e) { console.error(e); return res.status(500).json({ error: 'Could not save the resume.' }) }
    lead.resume = { name, size: file.length }
  }
  req.db.leads.unshift(lead)
  done(req, res, { ok: true })
})
app.post('/api/login', limit('login', 10), (req, res) => {
  const a = req.db.admins.find(x => same(x.login, req.body.login ?? ''))
  if (!a || !check(text(req.body.password, 200), a.hash)) return res.status(401).json({ error: 'Wrong login or password.' })
  const token = crypto.randomBytes(32).toString('hex')
  req.db.sessions[sha(token)] = { login: a.login, until: Date.now() + 8 * 3600000 }
  res.cookie('sid', token, { httpOnly: true, sameSite: 'strict', secure: req.secure })
  done(req, res, pub(a))
})
app.post('/api/logout', (req, res) => { delete req.db.sessions[sha(sid(req))]; res.clearCookie('sid'); done(req, res) })

app.use('/api/admin', auth)
app.get('/api/admin/me', (req, res) => res.json(pub(req.admin)))
app.put('/api/admin/me', (req, res) => {
  const { photo, password, current } = req.body
  if (password) {
    if (req.admin.login === 'admin') return bad(res, 'The main admin password is fixed.')
    if (!check(text(current, 200), req.admin.hash)) return bad(res, 'Current password is wrong.')
    if (password.length < 8) return bad(res, 'Password needs 8 or more characters.')
    req.admin.hash = hash(password)
  }
  if (photo?.startsWith('data:image/jpeg;base64,')) req.admin.photo = photo
  done(req, res, pub(req.admin))
})
app.get('/api/admin/admins', (req, res) => res.json(req.db.admins.map(pub)))
app.post('/api/admin/admins', (req, res) => {
  const login = text(req.body.login, 60).trim(), password = text(req.body.password, 200)
  if (!login || password.length < 8) return bad(res, 'Enter a login and a password of 8+ characters.')
  if (/\s/.test(login)) return bad(res, 'The login cannot contain spaces.')
  if (req.db.admins.some(a => same(a.login, login))) return bad(res, 'This login already exists.')
  req.db.admins.push({ login, name: text(req.body.name, 60) || login, photo: String(req.body.photo).startsWith('data:image/jpeg;base64,') ? req.body.photo : '', hash: hash(password) })
  done(req, res, { login, name: text(req.body.name, 60) || login })
})
app.delete('/api/admin/admins/:login', (req, res) => {
  if (req.params.login === req.admin.login) return bad(res, 'You cannot remove yourself.')
  if (req.params.login === 'admin') return bad(res, 'The main admin cannot be removed.')
  req.db.admins = req.db.admins.filter(a => a.login !== req.params.login)
  for (const [k, v] of Object.entries(req.db.sessions)) if (v.login === req.params.login) delete req.db.sessions[k] // sign them out at once
  done(req, res, {})
})
app.get('/api/admin/leads', (req, res) => res.json(req.db.leads))
app.patch('/api/admin/leads/:id', (req, res) => {
  const l = req.db.leads.find(x => x.id === req.params.id)
  if (l && 'done' in req.body) l.done = !!req.body.done
  if (l && 'note' in req.body) l.note = text(req.body.note)
  done(req, res, {})
})
app.get('/api/admin/leads/:id/resume', async (req, res) => {
  const l = req.db.leads.find(x => x.id === req.params.id)
  try {
    const data = l?.resume && await getResume(l.id)
    if (!data) return res.status(404).json({ error: 'No resume found.' })
    res.attachment(l.resume.name)
    res.type(TYPES[l.resume.name.split('.').pop().toLowerCase()][1]).send(Buffer.from(data, 'base64'))
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not read the resume.' }) }
})
app.delete('/api/admin/leads/:id', async (req, res) => { await dropResume(req.params.id).catch(console.error); req.db.leads = req.db.leads.filter(l => l.id !== req.params.id); done(req, res, {}) })
app.put('/api/admin/content/:key', (req, res) => {
  if (!/^[A-Z_]+$/.test(req.params.key) || req.body.value === undefined) return bad(res, 'Invalid content.')
  req.db.content[req.params.key] = req.body.value; done(req, res, {})
})

export default app
