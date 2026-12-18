import express from 'express'
import { ensureReady } from './db.js'
import { rememberBase } from './notify.js'
import * as A from './auth.js'
import * as W from './work.js'
import * as P from './people.js'
import * as T from './teams.js'
import { endOtherSessions } from './auth.js'

// Kaarya's server: everything under /api/kaarya. Mounted in server/app.js.
const r = express.Router()
const run = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

r.use(run(async (req, res, next) => { rememberBase(req); await ensureReady(); next() }))
r.use(A.sameSiteOnly)
r.use(A.loadUser)

/* sign-in, invites, resets (no sign-in needed) */
r.get('/config', P.config)
r.post('/auth/login', A.limit('klogin', 10), run(A.login))
r.post('/auth/logout', run(async (req, res) => { await A.endSession(req, res); res.json({}) }))
r.get('/auth/invite/:token', run(async (req, res) => {
  const inv = await A.getInvite(req.params.token)
  res.json(inv ? { name: inv.name, email: inv.email, designation: inv.designation, responsibility: inv.responsibility } : { expired: true })
}))
r.post('/auth/invite', A.limit('kinvite', 10), run(A.acceptInvite))
r.post('/auth/forgot', A.limit('kforgot', 5), run(A.requestReset))
r.get('/auth/reset/:token', run(async (req, res) => res.json({ valid: !!(await A.findReset(req.params.token)) })))
r.post('/auth/reset', A.limit('kreset', 10), run(A.resetPassword))
r.get('/auth/google', A.googleStart)
r.get('/auth/google/callback', run(A.googleCallback))
r.get('/cron/due', run(W.cronDue))

/* everything below needs a signed-in person */
r.use(A.needUser)
r.post('/auth/signout-all', run(async (req, res) => { await endOtherSessions(req.me.id); await A.endSession(req, res); res.json({}) }))
r.get('/shell', run(P.shell))
r.post('/projects/switch', P.switchProject)
r.post('/projects', T.needProjects, run(P.createProject))
r.get('/projects', T.needProjects, run(T.projectsPage))
r.post('/teams/switch', T.switchTeam)
r.post('/teams', T.needProjects, run(T.createTeam))
r.patch('/teams/:id', T.needProjects, run(T.updateTeam))
r.post('/teams/:id/members/:userId', T.needProjects, run(T.toggleMember))
r.get('/overview', run(T.overview))
r.get('/milestones', run(T.milestonesPage))
r.post('/milestones', A.needPerm('canCreate'), run(T.createMilestone))
r.post('/milestones/:id/link', A.needPerm('canCreate'), run(T.linkMilestone))
r.post('/milestones/:id/achieve', A.needPerm('canCreate'), run(T.toggleAchieved))
r.delete('/milestones/:id', A.needPerm('canCreate'), run(T.deleteMilestone))
r.get('/reviews', run(T.reviewsPage))
r.post('/tasks/:id/reviewer', run(T.setReviewer))

r.get('/board', run(W.board))
r.get('/stories', run(W.storyList))
r.get('/stories/new', A.needPerm('canCreate'), run(W.newStoryData))
r.post('/stories', A.needPerm('canCreate'), W.withFiles, run(W.createStory))
r.get('/stories/:key', run(W.storyDetail))
r.patch('/stories/:id', A.needPerm('canCreate'), run(W.updateStory))
r.delete('/stories/:id', A.needPerm('canCreate'), run(W.deleteStory))
r.post('/stories/:id/assignees/:userId', A.needPerm('canCreate'), run(W.toggleAssignee))
r.post('/stories/:id/sprint', A.needPerm('canCreate'), run(W.setStorySprint))
r.post('/attachments', W.withFiles, run(W.addAttachments))
r.delete('/attachments/:kind/:id', run(W.removeAttachment))
r.get('/files/:id', run(W.download))
r.post('/comments', run(W.addComment))
r.delete('/comments/:id', run(W.deleteComment))
r.post('/tasks', W.withFiles, run(W.createTask))
r.patch('/tasks/:id', run(W.updateTask))
r.post('/tasks/:id/move', run(W.moveTask))
r.post('/tasks/:id/decide', run(W.decideTask))
r.delete('/tasks/:id', run(W.deleteTask))
r.post('/sprints', A.needPerm('canCreate'), run(W.createSprint))
r.post('/sprints/:id/start', A.needPerm('canCreate'), run(W.startSprint))
r.post('/sprints/:id/complete', A.needPerm('canCreate'), run(W.completeSprint))

r.get('/performance', A.needPerm('canPerf'), run(P.performance))
r.post('/reviews', A.needPerm('canPerf'), run(P.saveReview))

r.get('/admin', A.needPerm('canAdmin'), run(P.adminData))
r.post('/admin/invites', A.needPerm('canAdmin'), run(P.inviteEmployee))
r.post('/admin/invites/:id/resend', A.needPerm('canAdmin'), run(P.resendInvite))
r.delete('/admin/invites/:id', A.needPerm('canAdmin'), run(P.cancelInvite))
r.patch('/admin/users/:id', A.needPerm('canAdmin'), run(P.updateEmployee))
r.post('/admin/users/:id/access', A.needPerm('canAdmin'), run(P.setAccess))
r.post('/admin/users/:id/reset', A.needPerm('canAdmin'), run(P.sendResetLink))

r.get('/profile', run(P.profile))
r.patch('/profile', run(P.saveProfile))
r.post('/profile/photo', run(P.savePhoto))
r.delete('/profile/photo', run(P.removePhoto))
r.post('/profile/password', run(P.changePassword))

r.get('/calendar', run(P.calendar))
r.post('/events', run(P.createEvent))
r.post('/events/:id/respond', run(P.respondEvent))
r.delete('/events/:id', run(P.deleteEvent))

r.post('/notifications/read-all', run(P.markAllRead))
r.get('/prefs', run(P.getPrefs))
r.put('/prefs', run(P.savePrefs))
r.post('/push', run(P.savePush))
r.post('/push/remove', run(P.removePush))
r.post('/push/test', run(P.testPush))

r.use((req, res) => res.status(404).json({ error: 'Not found.' }))
// eslint-disable-next-line no-unused-vars
r.use((err, req, res, next) => {
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message })
  console.error('Kaarya error', err)
  res.status(err.status || 500).json({ error: err.status === 503 ? err.message : 'Something went wrong. Please try again.' })
})

export default r
