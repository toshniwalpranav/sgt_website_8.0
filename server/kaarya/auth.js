import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { and, eq, gt, isNull, ne } from 'drizzle-orm'
import { db, users, sessions, invites, passwordResets } from './db.js'
import { joinDefaultTeams } from './teams.js'
import { esc, linkTo, sendEmail } from './notify.js'
import { passwordOk } from '../../src/kaarya/rules.js'

// Sign-in for Kaarya: a random token in an HttpOnly cookie ("ksid"); the database keeps only its hash.
// Removing someone's access or "sign out everywhere" deletes their sessions, so it works at once.
const COOKIE = 'ksid'
const DAYS = 30
export const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex')
export const newToken = () => crypto.randomBytes(32).toString('hex')
const cookieOf = (req, name) => new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(req.headers.cookie || '')?.[1]
const isHttps = (req) => req.secure || String(req.headers['x-forwarded-proto'] || '').startsWith('https')

export async function startSession(req, res, userId) {
  const token = newToken()
  await db.insert(sessions).values({ userId, tokenHash: sha(token), expiresAt: new Date(Date.now() + DAYS * 864e5) })
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, userId))
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: isHttps(req), maxAge: DAYS * 864e5, path: '/' })
}

export async function endSession(req, res) {
  const t = cookieOf(req, COOKIE)
  if (t) await db.delete(sessions).where(eq(sessions.tokenHash, sha(t)))
  res.clearCookie(COOKIE, { path: '/' })
}

/** Signs a person out on every device except (optionally) this one. */
export async function endOtherSessions(userId, req) {
  const t = req && cookieOf(req, COOKIE)
  await db.delete(sessions).where(t ? and(eq(sessions.userId, userId), ne(sessions.tokenHash, sha(t))) : eq(sessions.userId, userId))
}

/** Puts the signed-in, active person on req.me (or leaves it empty). */
export async function loadUser(req, res, next) {
  try {
    const t = cookieOf(req, COOKIE)
    if (t) {
      const [row] = await db.select({ u: users }).from(sessions).innerJoin(users, eq(sessions.userId, users.id))
        .where(and(eq(sessions.tokenHash, sha(t)), gt(sessions.expiresAt, new Date())))
      if (row?.u.active) req.me = row.u
    }
    next()
  } catch (e) { next(e) }
}

export const needUser = (req, res, next) => (req.me ? next() : res.status(401).json({ error: 'Please sign in again.', signedOut: true }))
export const needPerm = (perm) => (req, res, next) =>
  !req.me ? res.status(401).json({ error: 'Please sign in again.', signedOut: true })
    : req.me[perm] ? next() : res.status(403).json({ error: "You don't have permission to do that." })

/** Pages on other sites can't add this header, so it blocks cross-site form posts. */
export const sameSiteOnly = (req, res, next) =>
  req.method === 'GET' || req.headers['x-kaarya'] === '1' ? next() : res.status(403).json({ error: 'Request blocked.' })

/* ---------- small rate limit for sign-in and reset requests ---------- */
const hits = new Map()
export const limit = (name, max) => (req, res, next) => {
  // Counted per person (email) and address, so a whole office signing in at 9:30 is never blocked.
  const who = String(req.body?.email || '').trim().toLowerCase()
  const key = name + who + (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')
  const now = Date.now(), list = (hits.get(key) || []).filter((t) => now - t < 60e3)
  list.push(now); hits.set(key, list)
  return list.length > max ? res.status(429).json({ error: 'Too many tries. Wait a minute and try again.' }) : next()
}

/* ---------- password sign-in, invites and resets ---------- */

export async function login(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  if (!email || !password) return res.status(400).json({ error: 'Enter your work email and password.' })
  const [u] = await db.select().from(users).where(eq(users.email, email))
  if (!u || !u.active || !u.passwordHash || !(await bcrypt.compare(password, u.passwordHash))) {
    return res.status(400).json({ error: 'Wrong email or password, or your access has been removed.' })
  }
  await startSession(req, res, u.id)
  res.json({ ok: true })
}

export async function getInvite(token) {
  const [inv] = await db.select().from(invites)
    .where(and(eq(invites.token, String(token)), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
  return inv
}

export async function acceptInvite(req, res) {
  const { token, password, confirm } = req.body || {}
  if (!passwordOk(String(password || ''))) return res.status(400).json({ error: 'Use 8+ characters with upper and lower case letters and a number.' })
  if (password !== confirm) return res.status(400).json({ error: 'The passwords do not match.' })
  const inv = await getInvite(token)
  if (!inv) return res.status(400).json({ error: 'This invite has expired or was already used. Ask your admin for a new one.' })
  const [exists] = await db.select().from(users).where(eq(users.email, inv.email))
  if (exists) return res.status(400).json({ error: 'An account with this email already exists. Sign in instead.' })
  const [nu] = await db.insert(users).values({
    name: inv.name, email: inv.email, passwordHash: await bcrypt.hash(password, 10),
    designation: inv.designation, responsibility: inv.responsibility, canCreate: inv.canCreate, canPerf: inv.canPerf, canAdmin: inv.canAdmin,
  }).returning()
  await joinDefaultTeams(nu.id)
  await db.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, inv.id))
  res.json({ ok: true, email: inv.email })
}

/** A 1-hour, one-time reset link. Emailed when Gmail is set up; returned so admins can copy it otherwise. */
export async function createResetLink(u) {
  const token = newToken()
  await db.insert(passwordResets).values({ userId: u.id, tokenHash: sha(token), expiresAt: new Date(Date.now() + 3600e3) })
  const link = linkTo(`/reset/${token}`)
  const sent = await sendEmail(u.email, 'Reset your Kaarya password',
    `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222"><p>Hi ${esc(u.name)},</p><p><a href="${link}">Choose a new Kaarya password</a>. The link works for 1 hour and only once.</p><p>If you didn't ask for this, you can ignore this email.</p></div>`)
  return { link, sent }
}

export async function requestReset(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase()
  if (!email.includes('@')) return res.status(400).json({ error: 'Enter your work email.' })
  const [u] = await db.select().from(users).where(eq(users.email, email))
  if (u?.active) await createResetLink(u)
  // Same answer either way, so nobody can find out which emails have accounts.
  res.json({ ok: 'If that email has a Kaarya account, a reset link is on its way. It works for 1 hour. No email? Ask your admin for a reset link.' })
}

export async function findReset(token) {
  const [r] = await db.select().from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, sha(token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
  return r
}

export async function resetPassword(req, res) {
  const { token, password, confirm } = req.body || {}
  if (!passwordOk(String(password || ''))) return res.status(400).json({ error: 'Use 8+ characters with upper and lower case letters and a number.' })
  if (password !== confirm) return res.status(400).json({ error: 'The passwords do not match.' })
  const r = await findReset(String(token || ''))
  if (!r) return res.status(400).json({ error: 'This link has expired or was already used. Ask for a new one.' })
  const [u] = await db.select().from(users).where(eq(users.id, r.userId))
  if (!u?.active) return res.status(400).json({ error: "This account can't sign in. Contact your admin." })
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(users.id, u.id))
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.userId, u.id))
  await endOtherSessions(u.id)
  res.json({ ok: true, email: u.email })
}

/* ---------- Google sign-in (only when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set) ---------- */

export const googleEnabled = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET
const origin = (req) => `${String(req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http')).split(',')[0]}://${req.headers['x-forwarded-host'] || req.headers.host}`
const callbackUrl = (req) => `${origin(req)}/api/kaarya/auth/google/callback`

export function googleStart(req, res) {
  if (!googleEnabled()) return res.redirect('/kaarya/#/login')
  const state = newToken()
  res.cookie('kstate', state, { httpOnly: true, sameSite: 'lax', secure: isHttps(req), maxAge: 600e3, path: '/api/kaarya/auth' })
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: callbackUrl(req), response_type: 'code',
    scope: 'openid email profile', state, prompt: 'select_account',
  })
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`)
}

export async function googleCallback(req, res) {
  const fail = (why) => res.redirect(`/kaarya/#/login?error=${why}`)
  try {
    if (!googleEnabled() || !req.query.code || req.query.state !== cookieOf(req, 'kstate')) return fail('google')
    res.clearCookie('kstate', { path: '/api/kaarya/auth' })
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: String(req.query.code), client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: callbackUrl(req), grant_type: 'authorization_code' }),
    })
    const tok = await r.json()
    if (!r.ok || !tok.id_token) return fail('google')
    // The token came straight from Google over HTTPS, so its contents can be read without re-checking the signature.
    const claims = JSON.parse(Buffer.from(tok.id_token.split('.')[1], 'base64url').toString())
    if (claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.email_verified) return fail('google')
    const email = String(claims.email).toLowerCase()
    let [u] = await db.select().from(users).where(eq(users.email, email))
    if (u && !u.active) return fail('inactive')
    if (!u) {
      const [inv] = await db.select().from(invites).where(and(eq(invites.email, email), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
      if (!inv) return fail('no-account')
      ;[u] = await db.insert(users).values({
        name: inv.name || claims.name || email, email, designation: inv.designation, responsibility: inv.responsibility,
        canCreate: inv.canCreate, canPerf: inv.canPerf, canAdmin: inv.canAdmin,
      }).returning()
      await joinDefaultTeams(u.id)
      await db.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, inv.id))
    }
    await startSession(req, res, u.id)
    res.redirect('/kaarya/#/board')
  } catch (e) {
    console.error('Kaarya Google sign-in failed', e.message)
    fail('google')
  }
}
