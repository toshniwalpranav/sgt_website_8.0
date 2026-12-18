import bcrypt from 'bcryptjs'
import { and, asc, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, ne } from 'drizzle-orm'
import {
  db, users, invites, projects, sprints, stories, storyAssignees, tasks, perfReviews, events, eventAttendees,
  notifications, notificationPrefs, pushSubscriptions,
} from './db.js'
import { emailReady, esc, linkTo, notify, sendEmail, vapidPublic } from './notify.js'
import { createResetLink, endOtherSessions, googleEnabled, newToken } from './auth.js'
import { getCurrentProject, getNotifications, getPeople, getSprints } from './data.js'
import { DESIG_DEFAULTS, canManage, canManageProjects, grantableDesignations, isApprover, isLeader, passwordOk } from '../../src/kaarya/rules.js'
import { getCurrentTeam, membersByTeam, teamNumbers, waitingFor } from './teams.js'
import { teams, teamMembers } from './db.js'
import { timeAgo } from '../../src/kaarya/format.js'
import { optInt, optStr, str } from './work.js'

const bad = (res, error, code = 400) => res.status(code).json({ error })
const pub = (u) => ({
  id: u.id, name: u.name, email: u.email, image: u.image, phone: u.phone, designation: u.designation, responsibility: u.responsibility,
  canCreate: u.canCreate, canPerf: u.canPerf, canAdmin: u.canAdmin, active: u.active, hasPassword: !!u.passwordHash,
  lastLoginAt: u.lastLoginAt, createdAt: u.createdAt,
})

/* ---------- app shell: who am I, projects, notifications ---------- */

export async function shell(req, res) {
  const { list, project } = await getCurrentProject(req)
  const { list: notes, unread } = await getNotifications(req.me.id)
  const { list: tl, teamId } = await getCurrentTeam(req, project)
  const waiting = await waitingFor(req.me)
  res.json({
    teams: tl.map((t) => ({ id: t.id, name: t.name, color: t.color })), teamId, reviewsWaiting: waiting.length,
    me: pub(req.me), projects: list.map((p) => ({ id: p.id, key: p.key, name: p.name })), project: project && { id: project.id, key: project.key, name: project.name },
    notes: notes.map((n) => ({ id: n.id, title: n.title, body: n.body, url: n.url, read: !!n.readAt, ago: timeAgo(n.createdAt) })), unread,
    vapidKey: vapidPublic(),
  })
}

export const config = (req, res) => res.json({ google: googleEnabled(), website: process.env.WEBSITE_URL || '/#/' })

export function switchProject(req, res) {
  const key = str(req.body?.key).toUpperCase()
  if (!/^[A-Z]{2,5}$/.test(key)) return bad(res, 'Unknown project.')
  res.cookie('kproject', key, { path: '/', maxAge: 365 * 864e5, sameSite: 'lax' })
  res.clearCookie('kteam', { path: '/' })
  res.json({})
}

export async function createProject(req, res) {
  if (!canManageProjects(req.me)) return bad(res, 'Only the Main Admin, MD or a Team Lead can create projects.', 403)
  const key = str(req.body?.key).toUpperCase(), name = str(req.body?.name)
  if (!/^[A-Z]{2,5}$/.test(key)) return bad(res, 'Key must be 2–5 letters, like SGT.')
  if (!name) return bad(res, 'Enter a project name.')
  if ((await db.select().from(projects).where(eq(projects.key, key))).length) return bad(res, 'That key is already used.')
  const [p] = await db.insert(projects).values({ key, name: name.slice(0, 80), description: optStr(req.body?.description) }).returning()
  const teamName = (str(req.body?.team) || `${name} Team`).slice(0, 60)
  const [t] = await db.insert(teams).values({ projectId: p.id, name: teamName, leadId: req.me.id }).returning()
  await db.insert(teamMembers).values({ teamId: t.id, userId: req.me.id })
  res.cookie('kproject', key, { path: '/', maxAge: 365 * 864e5, sameSite: 'lax' })
  res.cookie('kteam', String(t.id), { path: '/', maxAge: 365 * 864e5, sameSite: 'lax' })
  res.json({ ok: `Project ${name} created with the team "${teamName}". Add people to the team.` })
}

/* ---------- admin portal ---------- */

export async function adminData(req, res) {
  const me = req.me
  const [staff, pending, projectList, tl, tm] = await Promise.all([
    db.select().from(users).orderBy(desc(users.active), asc(users.name)),
    db.select().from(invites).where(isNull(invites.acceptedAt)).orderBy(desc(invites.createdAt)),
    db.select().from(projects).orderBy(asc(projects.name)),
    db.select().from(teams), db.select().from(teamMembers),
  ])
  const emp = staff.find((u) => String(u.id) === String(req.query.emp))
  const openTasks = emp ? (await db.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.ownerId, emp.id), ne(tasks.status, 'done')))).length : 0
  res.json({
    emailReady: emailReady(), grantable: grantableDesignations(me),
    staff: staff.map((u) => ({ ...pub(u), canManage: canManage(me, u), teams: tm.filter((m) => m.userId === u.id).map((m) => tl.find((t) => t.id === m.teamId)?.name).filter(Boolean) })),
    invites: pending.map((i) => ({ id: i.id, name: i.name, email: i.email, designation: i.designation, expiresAt: i.expiresAt, expired: i.expiresAt < new Date() })),
    projects: projectList.map((p) => ({ id: p.id, key: p.key, name: p.name, teams: tl.filter((t) => t.projectId === p.id).length })),
    emp: emp ? { ...pub(emp), canManage: canManage(me, emp), openTasks, pendingInvite: pending.find((i) => i.email === emp.email)?.id ?? null } : null,
  })
}

const noEmail = () => (emailReady() ? 'The email could not be sent (check GMAIL_USER and GMAIL_APP_PASSWORD in Vercel).' : "Email isn't set up yet.")
async function inviteEmail(email, name, from, token) {
  const link = linkTo(`/invite/${token}`)
  const sent = await sendEmail(email, `${from} added you to Kaarya`,
    `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222"><p>Hi ${esc(name)},</p><p>${esc(from)} added you to Kaarya, the Shree Gajanan Technologies work portal.</p><p><a href="${link}">Set your password and sign in</a>. The link works for 7 days.</p></div>`)
  return { link, sent }
}

export async function inviteEmployee(req, res) {
  const me = req.me, b = req.body || {}
  const name = str(b.name), email = str(b.email).toLowerCase(), designation = str(b.designation)
  if (name.length < 2) return bad(res, "Enter the employee's full name.")
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 'Enter a valid work email.')
  if (!grantableDesignations(me).includes(designation)) return bad(res, "You can't give that designation.")
  if ((await db.select().from(users).where(eq(users.email, email))).length) return bad(res, 'Someone with that email already has an account.')
  if ((await db.select().from(invites).where(and(eq(invites.email, email), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))).length) return bad(res, 'That email already has an invite waiting. Use Resend in the invite list.')
  const token = newToken()
  await db.insert(invites).values({ email, name, designation, responsibility: optStr(b.responsibility), canCreate: !!b.canCreate, canPerf: !!b.canPerf, canAdmin: !!b.canAdmin, token, invitedBy: me.id, expiresAt: new Date(Date.now() + 7 * 864e5) })
  const { link, sent } = await inviteEmail(email, name, me.name, token)
  res.json(sent ? { ok: `Invite emailed to ${email}. The link works for 7 days.` } : { ok: `${name} was added. ${noEmail()} Copy this invite link and send it to them (works for 7 days):`, link })
}

export async function resendInvite(req, res) {
  const [inv] = await db.select().from(invites).where(and(eq(invites.id, Number(req.params.id)), isNull(invites.acceptedAt)))
  if (!inv) return bad(res, 'That invite was already used.')
  const token = newToken()
  await db.update(invites).set({ token, expiresAt: new Date(Date.now() + 7 * 864e5) }).where(eq(invites.id, inv.id))
  const { link, sent } = await inviteEmail(inv.email, inv.name, req.me.name, token)
  res.json(sent ? { ok: `A new 7-day invite was emailed to ${inv.email}.` } : { ok: `${noEmail()} New invite link for ${inv.name} (works for 7 days):`, link })
}

export async function cancelInvite(req, res) {
  await db.delete(invites).where(and(eq(invites.id, Number(req.params.id)), isNull(invites.acceptedAt)))
  res.json({})
}

async function managed(req, res) {
  const [other] = await db.select().from(users).where(eq(users.id, Number(req.params.id)))
  if (!other) { bad(res, 'Employee not found.', 404); return null }
  if (!canManage(req.me, other)) { bad(res, other.id === req.me.id ? 'Another admin must change your own access.' : 'This person is senior to you.', 403); return null }
  return other
}

export async function updateEmployee(req, res) {
  const other = await managed(req, res); if (!other) return
  const b = req.body || {}
  const designation = str(b.designation) || other.designation
  if (designation !== other.designation && !grantableDesignations(req.me).includes(designation)) return bad(res, "You can't give that designation.")
  const changed = designation !== other.designation, d = DESIG_DEFAULTS[designation] ?? [false, false, false]
  await db.update(users).set({
    designation, responsibility: optStr(b.responsibility), phone: optStr(b.phone),
    canCreate: changed ? d[0] : !!b.canCreate, canPerf: changed ? d[1] : !!b.canPerf, canAdmin: changed ? d[2] : !!b.canAdmin,
  }).where(eq(users.id, other.id))
  res.json({ ok: changed ? `${other.name} is now ${designation}, with that designation's default permissions.` : 'Changes saved.' })
}

export async function setAccess(req, res) {
  const other = await managed(req, res); if (!other) return
  const on = !!req.body?.active
  await db.update(users).set({ active: on }).where(eq(users.id, other.id))
  if (!on) await endOtherSessions(other.id)
  res.json({ ok: on ? `${other.name} can sign in again.` : `${other.name} was signed out and can no longer sign in. Their work stays.` })
}

export async function sendResetLink(req, res) {
  const other = await managed(req, res); if (!other) return
  if (!other.active) return bad(res, 'Grant access first.')
  const { link, sent } = await createResetLink(other)
  res.json(sent ? { ok: `A password reset link was emailed to ${other.email}. It works for 1 hour.` } : { ok: `${noEmail()} Send this reset link to ${other.name} yourself (works for 1 hour, once):`, link })
}

/* ---------- my profile ---------- */

export async function profile(req, res) {
  const mine = await db.select({ status: tasks.status, points: tasks.points }).from(tasks).where(eq(tasks.ownerId, req.me.id))
  res.json({ me: pub(req.me), approver: isApprover(req.me), tasks: mine })
}

export async function savePhoto(req, res) {
  const url = String(req.body?.image || '')
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) return bad(res, "That file isn't a supported image.")
  if (url.length > 300_000) return bad(res, 'The photo is too large. Try a smaller picture.')
  await db.update(users).set({ image: url }).where(eq(users.id, req.me.id))
  res.json({})
}
export async function removePhoto(req, res) { await db.update(users).set({ image: null }).where(eq(users.id, req.me.id)); res.json({}) }

export async function saveProfile(req, res) {
  const phone = str(req.body?.phone)
  if (phone && !/^[+()\d\s-]{7,20}$/.test(phone)) return bad(res, 'Enter a phone number with digits only, like +91 98220 11004.')
  await db.update(users).set({ phone: phone || null }).where(eq(users.id, req.me.id))
  res.json({ ok: 'Profile saved.' })
}

export async function changePassword(req, res) {
  const me = req.me, { current = '', password = '', confirm = '' } = req.body || {}
  if (me.passwordHash) {
    if (!current) return bad(res, 'Enter your current password.')
    if (!(await bcrypt.compare(current, me.passwordHash))) return bad(res, 'Your current password is wrong.')
  }
  if (!passwordOk(password)) return bad(res, 'Choose a stronger new password: 8+ characters, upper and lower case, and a number.')
  if (password !== confirm) return bad(res, 'The new passwords do not match.')
  if (current && current === password) return bad(res, 'The new password must be different from the current one.')
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(users.id, me.id))
  await endOtherSessions(me.id, req) // other devices are signed out; this one stays signed in
  res.json({ ok: 'Password updated. You were signed out on your other devices.' })
}

/* ---------- team performance ---------- */

export async function performance(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return res.json({ project: null })
  const { teamId } = await getCurrentTeam(req, project)
  const [all, people, tn] = await Promise.all([getSprints(project.id), getPeople(), teamNumbers(project)])
  const scope = teamId ? [teamId] : tn.list.map((t) => t.id)
  const started = all.filter((s) => s.state !== 'planned' && (!s.teamId || scope.includes(s.teamId))).sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
  const active = started.filter((s) => s.state === 'active')
  const chosen = teamId ? (started.find((s) => String(s.id) === String(req.query.s)) ?? active[0] ?? started.at(-1)) : null
  const sprint = chosen || (active.length ? { id: 0, name: `${active.length} running sprints`, state: 'active', startDate: null, endDate: null } : null)
  if (!sprint) return res.json({ project, teamId, teams: tn.teams, sprint: null })
  const sprintIds = chosen ? [chosen.id] : active.map((s) => s.id)
  const members = new Set(scope.flatMap((id) => tn.mem[id] || []))
  const team = people.filter((p) => !isLeader(p) && members.has(p.id))
  const trendSprints = (teamId ? started : []).slice(-3)
  const ids = [...new Set([...sprintIds, ...trendSprints.map((s) => s.id)])]
  const storyRows = ids.length ? await db.select({ id: stories.id, key: stories.key, title: stories.title, sprintId: stories.sprintId }).from(stories).where(inArray(stories.sprintId, ids)) : []
  const taskRows = storyRows.length ? await db.select().from(tasks).where(inArray(tasks.storyId, storyRows.map((s) => s.id))) : []
  const sprintOf = new Map(storyRows.map((s) => [s.id, s.sprintId]))
  const now = taskRows.filter((t) => sprintIds.includes(sprintOf.get(t.storyId)))
  const approvedAll = await db.select({ ownerId: tasks.ownerId, changeRounds: tasks.changeRounds }).from(tasks).where(eq(tasks.decision, 'approved'))
  const rows = team.map((p) => {
    const ts = now.filter((t) => t.ownerId === p.id)
    const done = ts.filter((t) => t.status === 'done')
    const total = ts.reduce((a, t) => a + t.points, 0), closed = done.reduce((a, t) => a + t.points, 0)
    const pct = total ? Math.round((closed / total) * 100) : 0
    const review = ts.filter((t) => t.status === 'review').length
    const status = !ts.length ? 'No work yet' : pct >= 40 || review > 0 || (sprint.state === 'completed' && pct >= 80) ? 'On track' : 'Needs attention'
    const mine = approvedAll.filter((t) => t.ownerId === p.id)
    return {
      person: { id: p.id, name: p.name, image: p.image, designation: p.designation, responsibility: p.responsibility },
      tasks: ts.map((t) => ({ id: t.id, title: t.title, points: t.points, status: t.status, storyId: t.storyId })), done: done.length, total, closed, pct, review, status,
      firstPass: mine.length ? Math.round((mine.filter((t) => !t.changeRounds).length / mine.length) * 100) : null,
      trend: trendSprints.map((s) => ({ name: s.name, v: taskRows.filter((t) => sprintOf.get(t.storyId) === s.id && t.ownerId === p.id && t.status === 'done').reduce((a, t) => a + t.points, 0) })),
    }
  })
  const sel = rows.find((r) => String(r.person.id) === String(req.query.u))
  const reviews = sel ? await db.select().from(perfReviews).where(eq(perfReviews.userId, sel.person.id)).orderBy(desc(perfReviews.createdAt)).limit(5) : []
  const names = Object.fromEntries((await getPeople(true)).map((p) => [p.id, p.name]))
  const cur = storyRows.filter((s) => sprintIds.includes(s.sprintId))
  res.json({
    project, teamId, teams: tn.teams, sprint, started: teamId ? started.slice(-4).map((s) => ({ id: s.id, name: s.name })) : [], rows,
    stories: cur.map((s) => ({ id: s.id, key: s.key, title: s.title })), storyCount: cur.length,
    selected: sel?.person.id ?? null, reviews: reviews.map((r) => ({ id: r.id, rating: r.rating, note: r.note, by: names[r.reviewerId], at: r.createdAt })),
  })
}

export async function saveReview(req, res) {
  const userId = Number(req.body?.userId), rating = str(req.body?.rating)
  if (!['Excellent', 'Good', 'Needs improvement'].includes(rating)) return bad(res, 'Pick a rating.')
  const [u] = await db.select().from(users).where(eq(users.id, userId))
  if (!u || isLeader(u)) return bad(res, 'Employee not found.')
  await db.insert(perfReviews).values({ userId, sprintId: optInt(req.body?.sprintId), rating, note: optStr(req.body?.note), reviewerId: req.me.id })
  res.json({ ok: `Review saved for ${u.name}.` })
}

/* ---------- calendar ---------- */

export async function calendar(req, res) {
  const me = req.me
  const nowIst = new Date(Date.now() + 5.5 * 3600e3).toISOString()
  const ym = /^\d{4}-\d{2}$/.test(String(req.query.m)) ? String(req.query.m) : nowIst.slice(0, 7)
  const [y, m] = ym.split('-').map(Number)
  const first = `${ym}-01`, last = `${m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`}-01`
  const from = new Date(first + 'T00:00:00+05:30'), to = new Date(last + 'T00:00:00+05:30')
  const [due, sp, mineEv, allEv, people] = await Promise.all([
    db.select({ id: stories.id, key: stories.key, title: stories.title, due: stories.dueDate }).from(stories).where(and(isNotNull(stories.dueDate), gte(stories.dueDate, first), lt(stories.dueDate, last))),
    db.select({ name: sprints.name, start: sprints.startDate, end: sprints.endDate }).from(sprints).where(ne(sprints.state, 'completed')),
    db.select({ id: events.id, response: eventAttendees.response }).from(events).innerJoin(eventAttendees, and(eq(eventAttendees.eventId, events.id), eq(eventAttendees.userId, me.id))).where(and(gte(events.startsAt, from), lt(events.startsAt, to))),
    db.select().from(events).where(and(gte(events.startsAt, from), lt(events.startsAt, to))).orderBy(asc(events.startsAt)),
    getPeople(),
  ])
  const mineStories = due.length ? (await db.select({ id: storyAssignees.storyId }).from(storyAssignees).where(and(eq(storyAssignees.userId, me.id), inArray(storyAssignees.storyId, due.map((d) => d.id))))).map((r) => r.id) : []
  const resp = Object.fromEntries(mineEv.map((e) => [e.id, e.response]))
  res.json({
    month: ym, today: nowIst.slice(0, 10),
    due: due.map((d) => ({ ...d, mine: mineStories.includes(d.id) })), sprints: sp,
    events: allEv.map((e) => ({ id: e.id, title: e.title, startsAt: e.startsAt, meetingUrl: e.meetingUrl, invited: e.id in resp, response: resp[e.id] ?? null, canDelete: e.createdBy === me.id || me.canAdmin })),
    people: people.filter((p) => p.id !== me.id).map((p) => ({ id: p.id, name: p.name })),
  })
}

export async function createEvent(req, res) {
  const me = req.me, b = req.body || {}
  const date = str(b.date), time = str(b.time) || '10:00', title = str(b.title)
  const duration = Math.min(600, Math.max(15, Number(str(String(b.duration ?? '')) || '30')))
  if (!title) return bad(res, 'Give the meeting a title.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return bad(res, 'Pick a date and time.')
  const meetingUrl = optStr(b.meetingUrl)
  if (meetingUrl && !/^https?:\/\//.test(meetingUrl)) return bad(res, 'The meeting link must start with https://')
  const startsAt = new Date(`${date}T${time}:00+05:30`)
  const [ev] = await db.insert(events).values({ title, description: optStr(b.description), startsAt, endsAt: new Date(startsAt.getTime() + duration * 60000), meetingUrl, createdBy: me.id }).returning()
  const attendees = [...new Set((Array.isArray(b.attendees) ? b.attendees : []).map(Number).filter(Boolean))]
  await db.insert(eventAttendees).values([...new Set([...attendees, me.id])].map((userId) => ({ eventId: ev.id, userId, response: userId === me.id ? 'accepted' : 'pending' })))
  const when = startsAt.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
  await notify(attendees, { type: 'event', title: `Invite: ${title}`, body: `${when} · from ${me.name}`, url: `/calendar?m=${date.slice(0, 7)}` }, me.id)
  res.json({ ok: 'Meeting added.' })
}

export async function respondEvent(req, res) {
  const response = req.body?.response === 'declined' ? 'declined' : 'accepted'
  await db.update(eventAttendees).set({ response }).where(and(eq(eventAttendees.eventId, Number(req.params.id)), eq(eventAttendees.userId, req.me.id)))
  res.json({})
}

export async function deleteEvent(req, res) {
  const [ev] = await db.select().from(events).where(eq(events.id, Number(req.params.id)))
  if (ev && (ev.createdBy === req.me.id || req.me.canAdmin)) await db.delete(events).where(eq(events.id, ev.id))
  res.json({})
}

/* ---------- notifications ---------- */

export async function markAllRead(req, res) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, req.me.id), isNull(notifications.readAt)))
  res.json({})
}

const TRIGGERS = ['assigned', 'approval', 'status', 'mentioned', 'commented', 'sprint', 'due', 'event']
export async function getPrefs(req, res) {
  const rows = await db.select().from(notificationPrefs).where(eq(notificationPrefs.userId, req.me.id))
  res.json(TRIGGERS.map((t) => { const p = rows.find((r) => r.trigger === t); return { trigger: t, inApp: p?.inApp ?? true, email: p?.email ?? true, push: p?.push ?? true } }))
}
export async function savePrefs(req, res) {
  for (const p of Array.isArray(req.body) ? req.body : []) {
    if (!TRIGGERS.includes(p.trigger)) continue
    const v = { inApp: !!p.inApp, email: !!p.email, push: !!p.push }
    await db.insert(notificationPrefs).values({ userId: req.me.id, trigger: p.trigger, ...v }).onConflictDoUpdate({ target: [notificationPrefs.userId, notificationPrefs.trigger], set: v })
  }
  res.json({ ok: 'Notification settings saved.' })
}

export async function savePush(req, res) {
  const s = req.body || {}
  if (!/^https:\/\//.test(String(s.endpoint)) || !s.keys?.p256dh || !s.keys?.auth) return bad(res, 'Invalid subscription.')
  await db.insert(pushSubscriptions).values({ userId: req.me.id, endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: req.me.id, p256dh: s.keys.p256dh, auth: s.keys.auth } })
  res.json({})
}
export async function removePush(req, res) {
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.endpoint, String(req.body?.endpoint || '')), eq(pushSubscriptions.userId, req.me.id)))
  res.json({})
}
export async function testPush(req, res) {
  await notify([req.me.id], { type: 'status', title: 'Test notification', body: 'Push notifications are working.', url: '/settings' })
  res.json({})
}
