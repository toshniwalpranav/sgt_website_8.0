import webpush from 'web-push'
import nodemailer from 'nodemailer'
import { and, eq, inArray } from 'drizzle-orm'
import { db, notifications, pushSubscriptions, users, notificationPrefs } from './db.js'

// Kaarya's address, used in emails. Taken from the request (www.shreegajanantechnologies.com/kaarya),
// or from KAARYA_URL when set. Links inside Kaarya are hash links: /kaarya/#/stories/SGT-101
let seenBase = ''
export const rememberBase = (req) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const proto = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http')
  if (host) seenBase = `${String(proto).split(',')[0]}://${String(host).split(',')[0]}/kaarya`
}
export const baseUrl = () => (process.env.KAARYA_URL || seenBase || 'https://www.shreegajanantechnologies.com/kaarya').replace(/\/+$/, '')
export const linkTo = (path) => `${baseUrl()}/#${path.startsWith('/') ? path : '/' + path}`

export const vapidPublic = () => process.env.VAPID_PUBLIC_KEY || ''
const vapidReady = !!process.env.VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY
if (vapidReady) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:contact@shreegajanantechnologies.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY)

// Email goes out through the website's Gmail account (GMAIL_USER + GMAIL_APP_PASSWORD).
export const emailReady = () => !!process.env.GMAIL_USER && !!process.env.GMAIL_APP_PASSWORD
let mailer
const getMailer = () => mailer ||= nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '') },
})

export async function sendEmail(to, subject, html) {
  if (!emailReady()) return false
  try {
    await getMailer().sendMail({ from: `"Kaarya · Shree Gajanan Technologies" <${process.env.GMAIL_USER}>`, to, subject, html })
    return true
  } catch (e) {
    console.error('Kaarya email failed', e.message)
    return false
  }
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

/** One notification to each person: in-app, push and email, as each person's settings allow. */
export async function notify(userIds, p, exceptUserId) {
  const wanted = [...new Set(userIds.filter((x) => !!x && x !== exceptUserId))]
  if (!wanted.length) return
  const ids = (await db.select({ id: users.id }).from(users).where(and(inArray(users.id, wanted), eq(users.active, true)))).map((u) => u.id)
  if (!ids.length) return
  const prefs = await db.select().from(notificationPrefs).where(and(inArray(notificationPrefs.userId, ids), eq(notificationPrefs.trigger, p.type)))
  const pref = (id) => prefs.find((x) => x.userId === id) ?? { inApp: true, email: true, push: true }

  const inApp = ids.filter((id) => pref(id).inApp)
  if (inApp.length) await db.insert(notifications).values(inApp.map((userId) => ({ userId, type: p.type, title: p.title, body: p.body, url: p.url })))

  const pushIds = ids.filter((id) => pref(id).push)
  if (vapidReady && pushIds.length) {
    const subs = await db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, pushIds))
    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: p.title, body: p.body ?? '', url: linkTo(p.url || '/board') }))
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id))
      }
    }))
  }

  const emailIds = ids.filter((id) => pref(id).email)
  if (emailIds.length && emailReady()) {
    const people = await db.select({ email: users.email }).from(users).where(inArray(users.id, emailIds))
    const link = linkTo(p.url || '/board')
    await Promise.all(people.map((u) => sendEmail(u.email, p.title,
      `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222"><p><b>${esc(p.title)}</b></p>${p.body ? `<p>${esc(p.body)}</p>` : ''}<p><a href="${link}">Open in Kaarya</a></p></div>`)))
  }
}
