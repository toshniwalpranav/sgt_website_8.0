import { and, eq, inArray, sql } from 'drizzle-orm'
import multer from 'multer'
import {
  db, users, projects, sprints, stories, storyAssignees, tasks, comments, files, links, activity,
} from './db.js'
import { notify } from './notify.js'
import { getCurrentProject, getPeople, getSprints, getStoriesWithTasks, getStoryDetail } from './data.js'
import {
  LEADERS, MAX_FILE, PRIORITIES, STATUS_NAME, canBeReviewer, canEditTask, canReview, decisionAfterMove, isApprover, isLeader, moveError,
} from '../../src/kaarya/rules.js'
import { checkMilestone, getCurrentTeam, membersByTeam, projectTeams } from './teams.js'
import { milestones, teams } from './db.js'
import { isUrl, todayIST } from '../../src/kaarya/format.js'

/* ---------- small helpers ---------- */
export const str = (v) => (typeof v === 'string' ? v.trim() : '')
export const optStr = (v) => str(v) || null
export const optInt = (v) => { const n = Number(str(String(v ?? ''))); return str(String(v ?? '')) && Number.isFinite(n) ? Math.trunc(n) : null }
const list = (v) => (Array.isArray(v) ? v : v == null ? [] : [v])
const bad = (res, error, code = 400) => res.status(code).json({ error })
const log = (storyId, actorId, text) => db.insert(activity).values({ storyId, actorId, text })
const approverIds = async () => (await db.select({ id: users.id }).from(users).where(and(eq(users.active, true), inArray(users.designation, LEADERS)))).map((u) => u.id)
/** Tells the task's reviewer it is waiting; with no reviewer, the approvers and the team lead. */
async function notifyReviewers(t, s, body, me) {
  let to = t.reviewerId ? [t.reviewerId] : await approverIds()
  if (!t.reviewerId && s.teamId) { const [tm] = await db.select().from(teams).where(eq(teams.id, s.teamId)); if (tm?.leadId) to = [...new Set([...to, tm.leadId])] }
  await notify(to.filter((id) => id !== t.ownerId), { type: 'approval', title: t.reviewerId ? `${me.name} asked you to review ${t.key}` : `${t.key} is waiting for review`, body, url: '/reviews' }, me.id)
}
const getStory = async (id) => (await db.select().from(stories).where(eq(stories.id, Number(id))))[0]
const getTask = async (id) => (await db.select().from(tasks).where(eq(tasks.id, Number(id))))[0]
const lite = (u) => ({ id: u.id, designation: u.designation, canCreate: u.canCreate, canPerf: u.canPerf, canAdmin: u.canAdmin })

/** Files arrive as multipart form data, up to 4 MB each (Vercel allows 4.5 MB per request). */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE, files: 10 } }).array('files')
export const withFiles = (req, res, next) => upload(req, res, (err) => {
  if (!err) return next()
  if (err.code === 'LIMIT_FILE_SIZE') return bad(res, 'A file is larger than 4 MB. Add big files as a link (Google Drive, GitHub) instead.')
  return bad(res, 'The upload failed. Try fewer or smaller files.')
})

async function saveAttachments(req, storyId, taskId) {
  const fl = req.files || []
  const total = fl.reduce((a, f) => a + f.size, 0)
  if (total > MAX_FILE) throw Object.assign(new Error('Files can add up to 4 MB per upload. Add the rest separately or as links.'), { status: 400 })
  const urls = list(req.body?.links).map(str).filter(Boolean)
  for (const u of urls) if (!isUrl(u)) throw Object.assign(new Error(`"${u}" doesn't look like a web link. Start it with https://`), { status: 400 })
  for (const f of fl) {
    await db.insert(files).values({ storyId, taskId, uploaderId: req.me.id, name: Buffer.from(f.originalname, 'latin1').toString('utf8').slice(0, 200), mime: f.mimetype || 'application/octet-stream', size: f.size, data: f.buffer.toString('base64') })
  }
  for (const u of urls) await db.insert(links).values({ storyId, taskId, url: u, addedBy: req.me.id })
  return fl.length + urls.length
}

/* ---------- reads ---------- */

export async function board(req, res) {
  const me = req.me
  const { project } = await getCurrentProject(req)
  if (!project) return res.json({ project: null })
  const { teamId, team, list } = await getCurrentTeam(req, project)
  const running = (await db.select().from(sprints).where(and(eq(sprints.projectId, project.id), eq(sprints.state, 'active')))).filter((s) => !teamId || s.teamId === teamId)
  const people = await getPeople(true)
  const peopleMap = Object.fromEntries(people.map((p) => [p.id, { name: p.name, image: p.image }]))
  if (!running.length) return res.json({ project, team, sprint: null, people: peopleMap })
  const focus = me.canCreate ? Number(req.query.person) || 0 : req.query.mine ? me.id : 0
  const ids = running.map((s) => s.id)
  const all = (await getStoriesWithTasks({ projectId: project.id })).filter((s) => ids.includes(s.sprintId))
  const members = teamId ? (await membersByTeam([teamId]))[teamId] : people.map((p) => p.id)
  const teamName = Object.fromEntries(list.map((t) => [t.id, t.name]))
  res.json({
    project, team, sprint: teamId ? running[0] : { name: `${running.length} running ${running.length === 1 ? 'sprint' : 'sprints'}`, goal: null, endDate: null }, sprintCount: running.length, focus, people: peopleMap,
    assignable: people.filter((p) => p.active && !isLeader(p) && members.includes(p.id)).map((p) => ({ id: p.id, name: p.name })),
    stories: all.filter((s) => !focus || s.assignees.includes(focus)).map((s) => ({
      id: s.id, key: s.key, title: s.title, priority: s.priority, points: s.points, assignees: s.assignees, files: s.files, team: teamName[s.teamId],
      tasks: s.tasks.map((t) => ({ id: t.id, key: t.key, title: t.title, points: t.points, status: t.status, ownerId: t.ownerId, decision: t.decision, decidedBy: t.decidedBy, decisionNote: t.decisionNote, reviewerId: t.reviewerId, files: t.files, links: t.links })),
    })),
  })
}

export async function storyList(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return res.json({ project: null })
  const { teamId, list: tl } = await getCurrentTeam(req, project)
  const [sp, all, people, ms] = await Promise.all([getSprints(project.id), getStoriesWithTasks({ projectId: project.id }), getPeople(true), db.select().from(milestones).where(eq(milestones.projectId, project.id))])
  const list = all.filter((s) => !teamId || s.teamId === teamId)
  res.json({
    project, teamId, teams: tl.map((t) => ({ id: t.id, name: t.name, color: t.color })), milestones: ms.map((m) => ({ id: m.id, name: m.name })),
    sprints: sp.filter((x) => !teamId || x.teamId === teamId), people: Object.fromEntries(people.map((p) => [p.id, { name: p.name, image: p.image }])),
    stories: list.map((s) => ({ id: s.id, key: s.key, title: s.title, priority: s.priority, points: s.points, sprintId: s.sprintId, teamId: s.teamId, milestoneId: s.milestoneId, assignees: s.assignees,
      tasks: s.tasks.map((t) => ({ status: t.status, points: t.points })) })),
  })
}

export async function newStoryData(req, res) {
  const { project } = await getCurrentProject(req)
  if (!project) return res.json({ project: null })
  const { teamId, list: tl } = await getCurrentTeam(req, project)
  const [people, sp, ms] = await Promise.all([getPeople(), getSprints(project.id), db.select().from(milestones).where(eq(milestones.projectId, project.id))])
  const mem = await membersByTeam(tl.map((t) => t.id))
  res.json({
    project: { id: project.id, name: project.name, key: project.key, next: project.nextNumber }, teamId,
    teams: tl.map((t) => ({ id: t.id, name: t.name, members: mem[t.id], sprints: sp.filter((s) => s.teamId === t.id && s.state !== 'completed').map((s) => ({ id: s.id, name: s.name, active: s.state === 'active' })) })),
    milestones: ms.filter((m) => !m.achievedAt).map((m) => ({ id: m.id, name: m.name, dueDate: m.dueDate })),
    people: people.filter((p) => !isLeader(p)).map((p) => ({ id: p.id, name: p.name, image: p.image, designation: p.designation, responsibility: p.responsibility })),
  })
}

export async function storyDetail(req, res) {
  const d = await getStoryDetail(String(req.params.key))
  if (!d) return bad(res, 'Story not found.', 404)
  const people = await getPeople(true)
  const [tm] = d.story.teamId ? await db.select().from(teams).where(eq(teams.id, d.story.teamId)) : []
  const ms = await db.select().from(milestones).where(eq(milestones.projectId, d.story.projectId))
  const tl = await projectTeams(d.story.projectId)
  const m = ms.find((x) => x.id === d.story.milestoneId)
  res.json({
    ...d,
    team: tm ? { id: tm.id, name: tm.name, color: tm.color, leadId: tm.leadId } : null,
    milestone: m ? { id: m.id, name: m.name, dueDate: m.dueDate } : null,
    milestones: ms.map((x) => ({ id: x.id, name: x.name })), teams: tl.map((t) => ({ id: t.id, name: t.name })),
    reviewers: people.filter((p) => p.active && canBeReviewer(p)).map((p) => ({ id: p.id, name: p.name, designation: p.designation })),
    files: d.files.map(({ id, name, size }) => ({ id, name, size })),
    tasks: d.tasks.map((t) => ({ ...t, files: t.files.map(({ id, name, size }) => ({ id, name, size })) })),
    people: Object.fromEntries(people.map((p) => [p.id, { name: p.name, image: p.image, designation: p.designation, active: p.active, leader: isLeader(p) }])),
  })
}

/** Download: everyone signed in may download; nobody else. */
export async function download(req, res) {
  const [f] = await db.select().from(files).where(eq(files.id, Number(req.params.id)))
  if (!f) return res.status(404).send('File not found.')
  const inline = req.query.view === '1' && /^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(f.mime)
  res.set({
    'Content-Type': f.mime || 'application/octet-stream',
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${f.name.replace(/[^\w.\- ]+/g, '_')}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store',
  })
  res.send(Buffer.from(f.data, 'base64'))
}

/* ---------- stories (managers and others allowed to create) ---------- */

export async function createStory(req, res) {
  const me = req.me, b = req.body || {}
  const projectId = Number(b.projectId)
  const title = str(b.title)
  const role = str(b.role), goal = str(b.goal), benefit = str(b.benefit)
  const statement = role || goal || benefit ? `As a ${role || '…'}, I want ${goal || '…'} so that ${benefit || '…'}.` : null
  const assignees = [...new Set(list(b.assignees).map(Number).filter(Boolean))]
  const priority = str(b.priority) || 'Medium'
  if (!title) return bad(res, 'Give the story a short title.')
  if (!statement) return bad(res, 'Fill in the story statement: As a …, I want … so that …')
  if (!assignees.length) return bad(res, 'Assign the story to at least one person.')
  if (!PRIORITIES.includes(priority)) return bad(res, 'Pick a priority.')
  const valid = await db.select({ id: users.id }).from(users).where(and(inArray(users.id, assignees), eq(users.active, true)))
  if (valid.length !== assignees.length) return bad(res, 'One of the people you picked no longer has access.')
  const teamId = optInt(b.teamId)
  if (!teamId || !(await db.select().from(teams).where(and(eq(teams.id, teamId), eq(teams.projectId, projectId)))).length) return bad(res, 'Pick the team that will do this story.')
  const sprintId = optInt(b.sprintId)
  if (sprintId && !(await db.select().from(sprints).where(and(eq(sprints.id, sprintId), eq(sprints.teamId, teamId)))).length) return bad(res, 'That sprint belongs to another team.')
  const milestoneId = optInt(b.milestoneId)
  if (milestoneId && !(await db.select().from(milestones).where(and(eq(milestones.id, milestoneId), eq(milestones.projectId, projectId)))).length) return bad(res, "That milestone isn't in this project.")
  const [proj] = await db.update(projects).set({ nextNumber: sql`${projects.nextNumber} + 1` }).where(eq(projects.id, projectId)).returning()
  if (!proj) return bad(res, 'Project not found.')
  const key = `${proj.key}-${proj.nextNumber - 1}`
  const [s] = await db.insert(stories).values({
    projectId, key, title: title.slice(0, 200), statement, description: optStr(b.description),
    points: optInt(b.points), priority, dueDate: optStr(b.dueDate), sprintId, teamId, milestoneId, createdBy: me.id,
  }).returning()
  await db.insert(storyAssignees).values(assignees.map((userId) => ({ storyId: s.id, userId })))
  await saveAttachments(req, s.id, null)
  await log(s.id, me.id, `created the story and assigned ${valid.length === 1 ? '1 person' : `${valid.length} people`}`)
  await notify(assignees, { type: 'assigned', title: `${me.name} assigned you ${key}`, body: title, url: `/stories/${key}` }, me.id)
  res.json({ key })
}

export async function updateStory(req, res) {
  const s = await getStory(req.params.id), b = req.body || {}
  if (!s) return bad(res, 'Story not found.', 404)
  if ('milestoneId' in b && !('title' in b)) {
    const mid = optInt(b.milestoneId)
    const [m] = mid ? await db.select().from(milestones).where(and(eq(milestones.id, mid), eq(milestones.projectId, s.projectId))) : []
    if (mid && !m) return bad(res, "That milestone isn't in this project.")
    await db.update(stories).set({ milestoneId: mid, updatedAt: new Date() }).where(eq(stories.id, s.id))
    await log(s.id, req.me.id, m ? `linked the story to "${m.name}"` : 'removed the milestone')
    if (m) await checkMilestone(m.id, req.me.id)
    return res.json({ ok: 'Saved.' })
  }
  const title = str(b.title), priority = str(b.priority) || s.priority
  if (!title) return bad(res, "The title can't be empty.")
  if (!PRIORITIES.includes(priority)) return bad(res, 'Pick a priority.')
  await db.update(stories).set({ title: title.slice(0, 200), statement: optStr(b.statement), description: optStr(b.description), points: optInt(b.points), priority, dueDate: optStr(b.dueDate), updatedAt: new Date() }).where(eq(stories.id, s.id))
  await log(s.id, req.me.id, 'edited the story')
  res.json({ ok: 'Story saved.' })
}

export async function toggleAssignee(req, res) {
  const me = req.me, s = await getStory(req.params.id)
  if (!s) return bad(res, 'Story not found.', 404)
  const userId = Number(req.params.userId)
  const current = await db.select().from(storyAssignees).where(eq(storyAssignees.storyId, s.id))
  const [person] = await db.select().from(users).where(eq(users.id, userId))
  if (!person) return bad(res, 'Person not found.', 404)
  if (current.some((a) => a.userId === userId)) {
    if (current.length === 1) return bad(res, 'A story keeps at least one person. Assign someone else first.')
    await db.delete(storyAssignees).where(and(eq(storyAssignees.storyId, s.id), eq(storyAssignees.userId, userId)))
    await log(s.id, me.id, `removed ${person.name}`)
  } else {
    if (!person.active) return bad(res, "That person's access has been removed.")
    await db.insert(storyAssignees).values({ storyId: s.id, userId })
    await log(s.id, me.id, `assigned ${person.name}`)
    await notify([userId], { type: 'assigned', title: `${me.name} assigned you ${s.key}`, body: s.title, url: `/stories/${s.key}` }, me.id)
  }
  res.json({})
}

export async function setStorySprint(req, res) {
  const s = await getStory(req.params.id)
  if (!s) return bad(res, 'Story not found.', 404)
  const sprintId = optInt(req.body?.sprintId)
  const [target] = sprintId ? await db.select().from(sprints).where(and(eq(sprints.id, sprintId), eq(sprints.projectId, s.projectId))) : []
  if (sprintId && !target) return bad(res, "That sprint isn't in this project.")
  if (target && s.teamId && target.teamId && target.teamId !== s.teamId) return bad(res, "That sprint belongs to another team.")
  await db.update(stories).set({ sprintId, ...(target?.teamId ? { teamId: target.teamId } : {}), updatedAt: new Date() }).where(eq(stories.id, s.id))
  await log(s.id, req.me.id, sprintId ? 'moved the story into a sprint' : 'moved the story to the backlog')
  res.json({})
}

export async function deleteStory(req, res) {
  await db.delete(stories).where(eq(stories.id, Number(req.params.id)))
  res.json({})
}

/* ---------- files, links and discussion ---------- */

export async function addAttachments(req, res) {
  const me = req.me, s = await getStory(req.body?.storyId)
  if (!s) return bad(res, 'Story not found.', 404)
  const taskId = optInt(req.body?.taskId)
  if (taskId) {
    const t = await getTask(taskId)
    if (!t || t.storyId !== s.id) return bad(res, 'Task not found.', 404)
    if (!canEditTask(me, t)) return bad(res, 'Only the task owner or a manager can add files here.', 403)
  } else if (!me.canCreate) return bad(res, 'Only managers can change the main story. You can view and download its files.', 403)
  const n = await saveAttachments(req, s.id, taskId)
  if (!n) return bad(res, 'Choose a file or paste a link first.')
  await log(s.id, me.id, `added ${n === 1 ? 'a file or link' : `${n} files or links`}${taskId ? ' to a task' : ''}`)
  res.json({ ok: 'Added.' })
}

export async function removeAttachment(req, res) {
  const me = req.me, table = req.params.kind === 'link' ? links : files
  const [row] = await db.select({ storyId: table.storyId, taskId: table.taskId }).from(table).where(eq(table.id, Number(req.params.id)))
  if (!row) return res.json({})
  if (row.taskId) { const t = await getTask(row.taskId); if (!t || !canEditTask(me, t)) return bad(res, 'Not allowed.', 403) }
  else if (!me.canCreate) return bad(res, 'Not allowed.', 403)
  await db.delete(table).where(eq(table.id, Number(req.params.id)))
  res.json({})
}

export async function addComment(req, res) {
  const me = req.me, s = await getStory(req.body?.storyId)
  if (!s) return bad(res, 'Story not found.', 404)
  const body = str(req.body?.body).slice(0, 4000)
  if (!body) return bad(res, 'Write a message first.')
  const taskId = optInt(req.body?.taskId)
  const t = taskId ? await getTask(taskId) : null
  if (taskId && (!t || t.storyId !== s.id)) return bad(res, 'Task not found.', 404)
  await db.insert(comments).values({ storyId: t ? null : s.id, taskId: t?.id ?? null, authorId: me.id, body })
  // @mentions match a person's first name, e.g. "@Priya"
  const handles = [...body.matchAll(/@([A-Za-z][A-Za-z.]*)/g)].map((m) => m[1].toLowerCase())
  const where = t ? `${t.key} in ${s.key}` : s.key
  const url = `/stories/${s.key}${t ? `?task=${t.id}` : ''}`
  let mentioned = []
  if (handles.length) {
    const everyone = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.active, true))
    mentioned = everyone.filter((u) => handles.includes(u.name.split(' ')[0].toLowerCase())).map((u) => u.id)
    await notify(mentioned, { type: 'mentioned', title: `${me.name} mentioned you on ${where}`, body: body.slice(0, 140), url }, me.id)
  }
  const people = t ? [t.ownerId] : (await db.select().from(storyAssignees).where(eq(storyAssignees.storyId, s.id))).map((a) => a.userId).concat(s.createdBy)
  await notify(people.filter((x) => !mentioned.includes(x)), { type: 'commented', title: `${me.name} commented on ${where}`, body: body.slice(0, 140), url }, me.id)
  res.json({})
}

export async function deleteComment(req, res) {
  const [c] = await db.select().from(comments).where(eq(comments.id, Number(req.params.id)))
  if (c && (c.authorId === req.me.id || req.me.canAdmin)) await db.delete(comments).where(eq(comments.id, c.id))
  res.json({})
}

/* ---------- tasks (each employee adds their own) ---------- */

export async function createTask(req, res) {
  const me = req.me, b = req.body || {}, s = await getStory(b.storyId)
  if (!s) return bad(res, 'Story not found.', 404)
  const ownerId = Number(b.ownerId), title = str(b.title)
  const status = str(b.status) === 'review' ? 'review' : 'inprogress'
  if (!title) return bad(res, 'Write what the task is.')
  if (!(await db.select().from(storyAssignees).where(and(eq(storyAssignees.storyId, s.id), eq(storyAssignees.userId, ownerId)))).length) return bad(res, 'Tasks can only be added for people assigned to this story.')
  if (!canEditTask(me, { ownerId })) return bad(res, 'You can add tasks only in your own section.', 403)
  const points = Math.min(100, Math.max(0, optInt(b.points) ?? 1))
  const [proj] = await db.update(projects).set({ nextTask: sql`${projects.nextTask} + 1` }).where(eq(projects.id, s.projectId)).returning()
  const [t] = await db.insert(tasks).values({ storyId: s.id, key: `T-${proj.nextTask - 1}`, ownerId, title: title.slice(0, 200), description: optStr(b.description), points, status, createdBy: me.id }).returning()
  await saveAttachments(req, s.id, t.id)
  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, ownerId))
  await log(s.id, me.id, `added ${t.key} for ${owner?.name ?? 'someone'}`)
  const url = `/stories/${s.key}?task=${t.id}`
  if (ownerId !== me.id) await notify([ownerId], { type: 'assigned', title: `${me.name} added ${t.key} for you`, body: `${t.title} · ${s.key}`, url }, me.id)
  if (status === 'review') { await db.update(tasks).set({ reviewRequestedAt: new Date() }).where(eq(tasks.id, t.id)); await notifyReviewers(t, s, `${t.title} · ${s.key}`, me) }
  res.json({ ok: `${t.key} added.` })
}

export async function updateTask(req, res) {
  const t = await getTask(req.params.id), b = req.body || {}
  if (!t) return bad(res, 'Task not found.', 404)
  if (!canEditTask(req.me, t)) return bad(res, 'Only the task owner or a manager can edit this task.', 403)
  const title = str(b.title)
  if (!title) return bad(res, 'The task needs a title.')
  await db.update(tasks).set({ title: title.slice(0, 200), description: optStr(b.description), points: Math.min(100, Math.max(0, optInt(b.points) ?? t.points)), updatedAt: new Date() }).where(eq(tasks.id, t.id))
  res.json({ ok: 'Task saved.' })
}

/** Moves a task between In Progress, In Review and Closed, following the approval rules. */
export async function moveTask(req, res) {
  const me = req.me, t = await getTask(req.params.id), to = str(req.body?.to)
  if (!t) return bad(res, 'This task was deleted. Refresh the page.', 404)
  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, t.ownerId))
  const err = moveError(lite(me), t, to, owner?.name)
  if (err) return bad(res, err)
  if (to === t.status) return res.json({})
  const decision = decisionAfterMove(t, to)
  await db.update(tasks).set({ status: to, decision, ...(decision ? {} : { decidedBy: null, decidedAt: null, decisionNote: null }), ...(to === 'review' ? { reviewRequestedAt: new Date() } : {}), closedAt: to === 'done' ? new Date() : null, updatedAt: new Date() }).where(eq(tasks.id, t.id))
  const s = await getStory(t.storyId)
  await log(s.id, me.id, `moved ${t.key} to ${STATUS_NAME[to]}`)
  const url = `/stories/${s.key}?task=${t.id}`
  if (to === 'review') await notifyReviewers(t, s, `${t.title} · ${owner?.name}`, me)
  if (t.ownerId !== me.id) await notify([t.ownerId], { type: 'status', title: `${me.name} moved ${t.key} to ${STATUS_NAME[to]}`, body: t.title, url }, me.id)
  if (to === 'done') await checkMilestone(s.milestoneId, me.id)
  res.json({})
}

/** A Manager, MD or Main Admin approves a task in review, or sends it back with a note. */
export async function decideTask(req, res) {
  const me = req.me
  const t = await getTask(req.params.id)
  if (!t) return bad(res, 'This task was deleted. Refresh the page.', 404)
  if (!canReview(me, t)) return bad(res, 'Only the assigned reviewer, a Manager, MD or Main Admin can approve this task.', 403)
  if (t.ownerId === me.id && !isApprover(me)) return bad(res, "You can't review your own task.", 403)
  if (t.status !== 'review') return bad(res, 'Only tasks in In Review can be approved.')
  const approved = req.body?.decision === 'approve', note = str(req.body?.note).slice(0, 500)
  await db.update(tasks).set({ decision: approved ? 'approved' : 'changes', decidedBy: me.id, decidedAt: new Date(), decisionNote: approved ? null : note || null, status: approved ? 'review' : 'inprogress', changeRounds: approved ? t.changeRounds : t.changeRounds + 1, updatedAt: new Date() }).where(eq(tasks.id, t.id))
  const s = await getStory(t.storyId)
  await log(s.id, me.id, approved ? `approved ${t.key}` : `asked for changes on ${t.key}`)
  await notify([t.ownerId], { type: 'approval', title: approved ? `${me.name} approved ${t.key}. You can move it to Closed.` : `${me.name} asked for changes on ${t.key}`, body: approved ? t.title : note || t.title, url: `/stories/${s.key}?task=${t.id}` }, me.id)
  res.json({})
}

export async function deleteTask(req, res) {
  const me = req.me, t = await getTask(req.params.id)
  if (!t) return res.json({})
  if (!canEditTask(me, t) || (t.status === 'done' && !isApprover(me))) return bad(res, 'Not allowed.', 403)
  await db.delete(tasks).where(eq(tasks.id, t.id))
  await log(t.storyId, me.id, `deleted ${t.key}`)
  res.json({})
}

/* ---------- sprints ---------- */

const everyone = async () => (await db.select({ id: users.id }).from(users).where(eq(users.active, true))).map((u) => u.id)
/** Sprint news goes to the sprint's team (everyone, for old sprints with no team). */
const audience = async (sp) => (sp.teamId ? (await membersByTeam([sp.teamId]))[sp.teamId] : everyone())

export async function createSprint(req, res) {
  const b = req.body || {}, projectId = Number(b.projectId)
  const [p] = await db.select().from(projects).where(eq(projects.id, projectId))
  if (!p) return bad(res, 'Project not found.')
  const [tm] = await db.select().from(teams).where(and(eq(teams.id, Number(b.teamId)), eq(teams.projectId, projectId)))
  if (!tm) return bad(res, 'Pick the team for this sprint.')
  const count = await db.select({ id: sprints.id }).from(sprints).where(eq(sprints.teamId, tm.id))
  const start = optStr(b.startDate), end = optStr(b.endDate)
  if (start && end && end < start) return bad(res, 'The end date is before the start date.')
  await db.insert(sprints).values({ projectId, teamId: tm.id, name: str(b.name).slice(0, 80) || `Sprint ${count.length + 1}`, goal: optStr(b.goal), startDate: start, endDate: end })
  res.json({ ok: `Sprint created for ${tm.name}. Move stories into it, then start it.` })
}

export async function startSprint(req, res) {
  const [sp] = await db.select().from(sprints).where(eq(sprints.id, Number(req.params.id)))
  if (!sp || sp.state !== 'planned') return bad(res, 'That sprint is not waiting to start.')
  const same = sp.teamId ? eq(sprints.teamId, sp.teamId) : eq(sprints.projectId, sp.projectId)
  if ((await db.select().from(sprints).where(and(same, eq(sprints.state, 'active')))).length) return bad(res, "Complete this team's running sprint first.")
  await db.update(sprints).set({ state: 'active', startDate: sp.startDate ?? todayIST() }).where(eq(sprints.id, sp.id))
  await notify(await audience(sp), { type: 'sprint', title: `${sp.name} started`, body: sp.goal ?? undefined, url: '/board' }, req.me.id)
  res.json({})
}

/** Completes the sprint. Stories with unfinished tasks (or no tasks) go to the next sprint or the backlog. */
export async function completeSprint(req, res) {
  const [sp] = await db.select().from(sprints).where(eq(sprints.id, Number(req.params.id)))
  if (!sp || sp.state !== 'active') return bad(res, 'That sprint is not running.')
  const moveTo = optInt(req.body?.moveTo)
  if (moveTo && !(await db.select().from(sprints).where(and(eq(sprints.id, moveTo), sp.teamId ? eq(sprints.teamId, sp.teamId) : eq(sprints.projectId, sp.projectId), eq(sprints.state, 'planned')))).length) return bad(res, "Pick one of this team's planned sprints.")
  const st = await db.select().from(stories).where(eq(stories.sprintId, sp.id))
  const ids = st.map((s) => s.id)
  const ts = ids.length ? await db.select({ storyId: tasks.storyId, status: tasks.status }).from(tasks).where(inArray(tasks.storyId, ids)) : []
  const unfinished = st.filter((s) => { const mine = ts.filter((t) => t.storyId === s.id); return !mine.length || mine.some((t) => t.status !== 'done') }).map((s) => s.id)
  if (unfinished.length) await db.update(stories).set({ sprintId: moveTo }).where(inArray(stories.id, unfinished))
  await db.update(sprints).set({ state: 'completed', endDate: sp.endDate ?? todayIST() }).where(eq(sprints.id, sp.id))
  await notify(await audience(sp), { type: 'sprint', title: `${sp.name} completed`, body: `${st.length - unfinished.length} stories done, ${unfinished.length} moved ${moveTo ? 'to the next sprint' : 'to the backlog'}`, url: '/stories' }, req.me.id)
  res.json({})
}

/* ---------- daily "due tomorrow" reminder (Vercel Cron) ---------- */

export async function cronDue(req, res) {
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'unauthorized' })
  const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 864e5).toISOString().slice(0, 10)
  const due = await db.select().from(stories).where(eq(stories.dueDate, tomorrow))
  let reminded = 0
  if (due.length) {
    const ids = due.map((s) => s.id)
    const [asg, ts] = await Promise.all([
      db.select().from(storyAssignees).where(inArray(storyAssignees.storyId, ids)),
      db.select({ storyId: tasks.storyId, status: tasks.status }).from(tasks).where(inArray(tasks.storyId, ids)),
    ])
    for (const s of due) {
      const mine = ts.filter((t) => t.storyId === s.id)
      if (mine.length && mine.every((t) => t.status === 'done')) continue
      await notify(asg.filter((a) => a.storyId === s.id).map((a) => a.userId), { type: 'due', title: `${s.key} is due tomorrow`, body: s.title, url: `/stories/${s.key}` })
      reminded++
    }
  }
  res.json({ reminded, date: tomorrow })
}

