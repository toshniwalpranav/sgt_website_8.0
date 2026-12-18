// Teams, milestones, reviews and delivery numbers (the Azure DevOps-style parts of Kaarya).
import { and, asc, desc, eq, inArray, isNull, ne } from 'drizzle-orm'
import {
  db, users, projects, teams, teamMembers, milestones, sprints, stories, storyAssignees, tasks, activity,
} from './db.js'
import { notify } from './notify.js'
import { getCurrentProject, getPeople } from './data.js'
import { canBeReviewer, canEditTask, canManageProjects, isApprover, milestoneStatus } from '../../src/kaarya/rules.js'
import { todayIST } from '../../src/kaarya/format.js'
import { optInt, optStr, str } from './work.js'

const bad = (res, error, code = 400) => res.status(code).json({ error })
const COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#DB2777', '#0891B2']
const hours = (a, b) => (new Date(b) - new Date(a)) / 3600e3
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null)

/* ---------- helpers used by other files ---------- */

export const projectTeams = (projectId) => db.select().from(teams).where(eq(teams.projectId, projectId)).orderBy(asc(teams.id))
export async function membersByTeam(teamIds) {
  if (!teamIds.length) return {}
  const rows = await db.select().from(teamMembers).where(inArray(teamMembers.teamId, teamIds))
  return Object.fromEntries(teamIds.map((id) => [id, rows.filter((r) => r.teamId === id).map((r) => r.userId)]))
}

/** The team picked in the sidebar ("kteam" cookie; 0 = all teams), checked against this project's teams. */
export async function getCurrentTeam(req, project) {
  const list = project ? await projectTeams(project.id) : []
  const raw = /(?:^|;\s*)kteam=(\d+)/.exec(req.headers.cookie || '')?.[1]
  if (raw === '0') return { list, teamId: 0, team: null }
  const team = list.find((t) => String(t.id) === raw) ?? list[0] ?? null
  return { list, teamId: team?.id ?? 0, team }
}

export const needProjects = (req, res, next) => (canManageProjects(req.me) ? next() : bad(res, 'Only the Main Admin, MD or a Team Lead can manage projects and teams.', 403))

/** Tasks waiting for this person's review: assigned to them, or unassigned when they can approve. */
export async function waitingFor(me) {
  const inReview = await db.select().from(tasks).where(and(eq(tasks.status, 'review'), ne(tasks.decision, 'approved')))
  const noDecision = await db.select().from(tasks).where(and(eq(tasks.status, 'review'), isNull(tasks.decision)))
  const all = [...inReview, ...noDecision]
  return all.filter((t) => t.reviewerId === me.id || (!t.reviewerId && isApprover(me)))
}

/** Marks a milestone achieved once every story linked to it has all its tasks closed. */
export async function checkMilestone(milestoneId, actorId) {
  if (!milestoneId) return
  const [m] = await db.select().from(milestones).where(eq(milestones.id, milestoneId))
  if (!m || m.achievedAt) return
  const st = await db.select({ id: stories.id }).from(stories).where(eq(stories.milestoneId, m.id))
  if (!st.length) return
  const ts = await db.select({ storyId: tasks.storyId, status: tasks.status }).from(tasks).where(inArray(tasks.storyId, st.map((s) => s.id)))
  const done = st.every((s) => { const mine = ts.filter((t) => t.storyId === s.id); return mine.length && mine.every((t) => t.status === 'done') })
  if (!done) return
  await db.update(milestones).set({ achievedAt: todayIST() }).where(eq(milestones.id, m.id))
  const leaders = (await db.select({ id: users.id }).from(users).where(and(eq(users.active, true), inArray(users.designation, ['Main Admin', 'MD', 'Manager'])))).map((u) => u.id)
  await notify([...new Set([m.ownerId, ...leaders].filter(Boolean))], { type: 'status', title: `Milestone achieved: ${m.name}`, body: 'All deliverables are done.', url: '/milestones' }, actorId)
}

/** New people join the first team of every project; team leads can move them afterwards. */
export async function joinDefaultTeams(userId) {
  const all = await db.select({ id: teams.id, projectId: teams.projectId }).from(teams).orderBy(asc(teams.id))
  const firstPer = [...new Set(all.map((t) => t.projectId))].map((pid) => all.find((t) => t.projectId === pid).id)
  if (firstPer.length) await db.insert(teamMembers).values(firstPer.map((teamId) => ({ teamId, userId }))).onConflictDoNothing()
}

/* ---------- sprint and team numbers ---------- */

async function projectData(projectId) {
  const [sp, st] = await Promise.all([
    db.select().from(sprints).where(eq(sprints.projectId, projectId)).orderBy(asc(sprints.startDate), asc(sprints.id)),
    db.select().from(stories).where(eq(stories.projectId, projectId)),
  ])
  const ts = st.length ? await db.select().from(tasks).where(inArray(tasks.storyId, st.map((s) => s.id))) : []
  const tasksOf = (sid) => ts.filter((t) => t.storyId === sid)
  const storyDone = (s) => { const mine = tasksOf(s.id); return mine.length > 0 && mine.every((t) => t.status === 'done') }
  return { sp, st, ts, tasksOf, storyDone }
}

function teamMetrics(team, d, ms) {
  const rows = d.sp.filter((s) => s.teamId === team.id && s.state !== 'planned').map((sp) => {
    const st = d.st.filter((s) => s.sprintId === sp.id)
    const ts = st.flatMap((s) => d.tasksOf(s.id))
    const decided = ts.filter((t) => t.decidedAt && t.reviewRequestedAt)
    const approved = ts.filter((t) => t.decision === 'approved')
    return {
      id: sp.id, name: sp.name, state: sp.state,
      committed: st.reduce((a, s) => a + (s.points || 0), 0),
      completed: st.filter(d.storyDone).reduce((a, s) => a + (s.points || 0), 0),
      turnaround: decided.length ? avg(decided.map((t) => Math.max(0, hours(t.reviewRequestedAt, t.decidedAt)))) : null,
      firstPass: approved.length ? approved.filter((t) => !t.changeRounds).length / approved.length : null,
    }
  })
  const done = rows.filter((r) => r.state === 'completed')
  const today = todayIST()
  const due = ms.filter((m) => m.dueDate <= today && d.st.some((s) => s.milestoneId === m.id && s.teamId === team.id))
  return {
    sprints: rows,
    avgVelocity: avg(done.map((r) => r.completed)),
    predictability: avg(done.filter((r) => r.committed).map((r) => r.completed / r.committed)),
    turnaround: avg(rows.map((r) => r.turnaround).filter((x) => x != null)),
    firstPass: avg(rows.map((r) => r.firstPass).filter((x) => x != null)),
    milestonesDue: due.length,
    milestonesOnTime: due.filter((m) => m.achievedAt && m.achievedAt <= m.dueDate).length,
  }
}

function sprintSummary(sp, d) {
  if (!sp) return null
  const st = d.st.filter((s) => s.sprintId === sp.id)
  const ts = st.flatMap((s) => d.tasksOf(s.id))
  const tp = ts.reduce((a, t) => a + t.points, 0), dp = ts.filter((t) => t.status === 'done').reduce((a, t) => a + t.points, 0)
  return {
    id: sp.id, name: sp.name, goal: sp.goal, startDate: sp.startDate, endDate: sp.endDate,
    daysLeft: sp.endDate ? Math.max(0, Math.ceil((new Date(sp.endDate + 'T23:59:00+05:30') - Date.now()) / 864e5)) : 0,
    stories: st.length, committed: st.reduce((a, s) => a + (s.points || 0), 0), pct: tp ? Math.round((dp / tp) * 100) : 0,
    tasksDone: ts.filter((t) => t.status === 'done').length, tasksTotal: ts.length, inReview: ts.filter((t) => t.status === 'review').length,
  }
}

async function milestoneViews(projectId, d) {
  const ms = await db.select().from(milestones).where(eq(milestones.projectId, projectId)).orderBy(asc(milestones.dueDate))
  const asg = d.st.length ? await db.select().from(storyAssignees).where(inArray(storyAssignees.storyId, d.st.map((s) => s.id))) : []
  const names = Object.fromEntries((await getPeople(true)).map((p) => [p.id, p.name]))
  const today = todayIST()
  const views = ms.map((m) => {
    const deliverables = d.st.filter((s) => s.milestoneId === m.id).map((s) => {
      const ts = d.tasksOf(s.id), tp = ts.reduce((a, t) => a + t.points, 0), dp = ts.filter((t) => t.status === 'done').reduce((a, t) => a + t.points, 0)
      return { id: s.id, key: s.key, title: s.title, teamId: s.teamId, points: s.points, done: d.storyDone(s), pct: tp ? Math.round((dp / tp) * 100) : 0, sprintId: s.sprintId, assignees: asg.filter((a) => a.storyId === s.id).map((a) => a.userId) }
    })
    return {
      ...m, deliverables, status: milestoneStatus(m, deliverables, today), done: deliverables.filter((x) => x.done).length, total: deliverables.length,
      pct: deliverables.length ? Math.round(avg(deliverables.map((x) => x.pct))) : 0,
      daysLeft: Math.ceil((new Date(m.dueDate + 'T23:59:00+05:30') - Date.now()) / 864e5), owner: names[m.ownerId],
    }
  })
  return { ms, views }
}

const peopleMap = async () => Object.fromEntries((await getPeople(true)).map((p) => [p.id, { name: p.name, image: p.image }]))

/* ---------- routes ---------- */

export function switchTeam(req, res) {
  res.cookie('kteam', String(Number(req.body?.id) || 0), { path: '/', maxAge: 365 * 864e5, sameSite: 'lax' })
  res.json({})
}

export async function overview(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return res.json({ project: null })
  const [list, d] = await Promise.all([projectTeams(project.id), projectData(project.id)])
  const mem = await membersByTeam(list.map((t) => t.id))
  const { ms, views } = await milestoneViews(project.id, d)
  const people = await getPeople(true)
  const pm = Object.fromEntries(people.map((p) => [p.id, p]))
  const tm = list.map((t) => {
    const m = teamMetrics(t, d, ms)
    return {
      id: t.id, name: t.name, color: t.color, lead: pm[t.leadId] ? { id: t.leadId, name: pm[t.leadId].name, image: pm[t.leadId].image } : null, members: mem[t.id],
      sprint: sprintSummary(d.sp.find((s) => s.teamId === t.id && s.state === 'active'), d), velocity: m.sprints.slice(-4).map((r) => ({ name: r.name, committed: r.committed, completed: r.completed })), avgVelocity: m.avgVelocity,
    }
  })
  res.json({
    project, teams: tm, milestones: views, people: Object.fromEntries(people.map((p) => [p.id, { name: p.name, image: p.image }])),
    kpis: {
      activeSprints: tm.filter((t) => t.sprint).length, openStories: d.st.filter((s) => s.sprintId && !d.storyDone(s)).length, delivered: d.st.filter(d.storyDone).length,
      waitingReview: d.ts.filter((t) => t.status === 'review' && t.decision !== 'approved').length,
      milestonesAchieved: views.filter((m) => m.status.startsWith('Achieved')).length, milestonesAtRisk: views.filter((m) => m.status === 'At risk' || m.status === 'Missed').length, milestones: views.length,
    },
  })
}

/** Team delivery numbers for the Team performance page. */
export async function teamNumbers(project) {
  const [list, d] = await Promise.all([projectTeams(project.id), projectData(project.id)])
  const mem = await membersByTeam(list.map((t) => t.id))
  const ms = await db.select().from(milestones).where(eq(milestones.projectId, project.id))
  return { list, mem, teams: list.map((t) => ({ id: t.id, name: t.name, color: t.color, members: mem[t.id].length, ...teamMetrics(t, d, ms) })) }
}

export async function projectsPage(req, res) {
  const { list, project } = await getCurrentProject(req)
  const all = await db.select().from(projects).where(eq(projects.archived, false)).orderBy(asc(projects.name))
  const [tl, sc] = await Promise.all([db.select({ projectId: teams.projectId }).from(teams), db.select({ projectId: stories.projectId }).from(stories)])
  const own = project ? await projectTeams(project.id) : []
  const mem = await membersByTeam(own.map((t) => t.id))
  res.json({
    projects: all.map((p) => ({ id: p.id, key: p.key, name: p.name, description: p.description, teams: tl.filter((t) => t.projectId === p.id).length, stories: sc.filter((s) => s.projectId === p.id).length })),
    project: project && { id: project.id, key: project.key, name: project.name },
    teams: own.map((t) => ({ id: t.id, name: t.name, color: t.color, leadId: t.leadId, members: mem[t.id] })),
    people: (await getPeople()).map((p) => ({ id: p.id, name: p.name, image: p.image, designation: p.designation })),
  })
  void list
}

export async function createTeam(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return bad(res, 'Create a project first.')
  const name = str(req.body?.name).slice(0, 60)
  if (!name) return bad(res, 'Give the team a name.')
  const own = await projectTeams(project.id)
  if (own.some((t) => t.name.toLowerCase() === name.toLowerCase())) return bad(res, 'That team already exists in this project.')
  const leadId = optInt(req.body?.leadId)
  const [t] = await db.insert(teams).values({ projectId: project.id, name, leadId, color: COLORS[own.length % COLORS.length] }).returning()
  if (leadId) await db.insert(teamMembers).values({ teamId: t.id, userId: leadId }).onConflictDoNothing()
  res.json({ ok: `Team "${name}" created. Add its members.` })
}

export async function updateTeam(req, res) {
  const [t] = await db.select().from(teams).where(eq(teams.id, Number(req.params.id)))
  if (!t) return bad(res, 'Team not found.', 404)
  const set = {}
  if (str(req.body?.name)) set.name = str(req.body.name).slice(0, 60)
  if ('leadId' in (req.body || {})) set.leadId = optInt(req.body.leadId)
  if (Object.keys(set).length) await db.update(teams).set(set).where(eq(teams.id, t.id))
  if (set.leadId) await db.insert(teamMembers).values({ teamId: t.id, userId: set.leadId }).onConflictDoNothing()
  res.json({})
}

export async function toggleMember(req, res) {
  const teamId = Number(req.params.id), userId = Number(req.params.userId)
  const [t] = await db.select().from(teams).where(eq(teams.id, teamId))
  if (!t) return bad(res, 'Team not found.', 404)
  const [row] = await db.select().from(teamMembers).where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
  if (row) {
    if (t.leadId === userId) return bad(res, 'Choose another team lead before removing this person.')
    await db.delete(teamMembers).where(eq(teamMembers.id, row.id))
  } else {
    const [u] = await db.select().from(users).where(eq(users.id, userId))
    if (!u?.active) return bad(res, 'Person not found.')
    await db.insert(teamMembers).values({ teamId, userId })
  }
  res.json({})
}

export async function milestonesPage(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return res.json({ project: null })
  const d = await projectData(project.id)
  const { views } = await milestoneViews(project.id, d)
  const list = await projectTeams(project.id)
  const people = await getPeople()
  res.json({
    project, teams: list.map((t) => ({ id: t.id, name: t.name, color: t.color })), people: await peopleMap(), milestones: views,
    owners: people.filter((p) => p.canCreate).map((p) => ({ id: p.id, name: p.name })),
    unlinked: d.st.filter((s) => !s.milestoneId).map((s) => ({ id: s.id, key: s.key, title: s.title })),
  })
}

export async function createMilestone(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return bad(res, 'Create a project first.')
  const b = req.body || {}, name = str(b.name).slice(0, 120)
  if (!name) return bad(res, 'Give the milestone a name.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.dueDate))) return bad(res, 'Pick a due date.')
  await db.insert(milestones).values({ projectId: project.id, name, description: optStr(b.description), dueDate: b.dueDate, ownerId: optInt(b.ownerId) || req.me.id })
  res.json({ ok: `Milestone "${name}" created. Link stories to it as deliverables.` })
}

export async function linkMilestone(req, res) {
  const [m] = await db.select().from(milestones).where(eq(milestones.id, Number(req.params.id)))
  const [s] = await db.select().from(stories).where(eq(stories.id, Number(req.body?.storyId)))
  if (!m || !s || s.projectId !== m.projectId) return bad(res, 'Story or milestone not found.', 404)
  const unlink = !!req.body?.unlink
  await db.update(stories).set({ milestoneId: unlink ? null : m.id, updatedAt: new Date() }).where(eq(stories.id, s.id))
  await db.insert(activity).values({ storyId: s.id, actorId: req.me.id, text: unlink ? `removed the story from "${m.name}"` : `linked the story to "${m.name}"` })
  if (!unlink) await checkMilestone(m.id, req.me.id)
  res.json({})
}

export async function toggleAchieved(req, res) {
  const [m] = await db.select().from(milestones).where(eq(milestones.id, Number(req.params.id)))
  if (!m) return bad(res, 'Milestone not found.', 404)
  await db.update(milestones).set({ achievedAt: m.achievedAt ? null : todayIST() }).where(eq(milestones.id, m.id))
  res.json({})
}

export async function deleteMilestone(req, res) {
  await db.delete(milestones).where(eq(milestones.id, Number(req.params.id)))
  res.json({})
}

export async function reviewsPage(req, res) {
  const me = req.me
  const waiting = await waitingFor(me)
  const [upcoming, decided] = await Promise.all([
    db.select().from(tasks).where(and(eq(tasks.reviewerId, me.id), eq(tasks.status, 'inprogress'))),
    db.select().from(tasks).where(eq(tasks.decidedBy, me.id)).orderBy(desc(tasks.decidedAt)).limit(8),
  ])
  const all = [...waiting, ...upcoming, ...decided]
  const sids = [...new Set(all.map((t) => t.storyId))]
  const st = sids.length ? await db.select().from(stories).where(inArray(stories.id, sids)) : []
  const tl = st.length ? await db.select().from(teams).where(inArray(teams.id, st.map((s) => s.teamId).filter(Boolean).concat(0))) : []
  const view = (t) => { const s = st.find((x) => x.id === t.storyId); return { ...t, storyKey: s?.key, storyTitle: s?.title, team: tl.find((x) => x.id === s?.teamId)?.name, waitingHours: t.reviewRequestedAt ? Math.max(0, Math.round(hours(t.reviewRequestedAt, new Date()))) : 0 } }
  res.json({
    waiting: waiting.map(view).sort((a, b) => b.waitingHours - a.waitingHours), upcoming: upcoming.map(view),
    done: decided.filter((t) => t.decidedAt).map(view), people: await peopleMap(),
  })
}

export async function setReviewer(req, res) {
  const me = req.me
  const [t] = await db.select().from(tasks).where(eq(tasks.id, Number(req.params.id)))
  if (!t) return bad(res, 'Task not found.', 404)
  if (!canEditTask(me, t) && !isApprover(me)) return bad(res, 'Only the task owner or a manager can choose the reviewer.', 403)
  const rid = optInt(req.body?.reviewerId)
  let r = null
  if (rid) {
    [r] = await db.select().from(users).where(eq(users.id, rid))
    if (!r?.active || !canBeReviewer(r)) return bad(res, 'Pick a Manager, MD, Main Admin or Team Lead as reviewer.')
    if (rid === t.ownerId) return bad(res, "People can't review their own task.")
  }
  await db.update(tasks).set({ reviewerId: rid, updatedAt: new Date() }).where(eq(tasks.id, t.id))
  const [s] = await db.select().from(stories).where(eq(stories.id, t.storyId))
  if (r) {
    await db.insert(activity).values({ storyId: s.id, actorId: me.id, text: `asked ${r.name} to review ${t.key}` })
    if (t.status === 'review') await notify([rid], { type: 'approval', title: `${me.name} asked you to review ${t.key}`, body: `${t.title} · ${s.key}`, url: '/reviews' }, me.id)
  }
  res.json({})
}
