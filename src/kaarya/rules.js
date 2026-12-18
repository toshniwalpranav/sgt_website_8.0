// Who can do what in Kaarya. Shared by the Kaarya screens and the server (server/kaarya).
const DESIGNATIONS = ["Main Admin", "MD", "Manager", "Team Lead", "Developer", "Designer", "Tester", "Intern"];
const DESIG_DEFAULTS = {
  "Main Admin": [true, true, true],
  MD: [true, true, true],
  Manager: [true, true, true],
  "Team Lead": [true, true, false],
  Developer: [false, false, false],
  Designer: [false, false, false],
  Tester: [false, false, false],
  Intern: [false, false, false]
};
const RANK = {
  "Main Admin": 4,
  MD: 3,
  Manager: 2,
  "Team Lead": 1,
  Developer: 0,
  Designer: 0,
  Tester: 0,
  Intern: 0
};
const LEADERS = ["Main Admin", "MD", "Manager"];
const isApprover = (p) => LEADERS.includes(p.designation);
const isLeader = isApprover;
function canManage(me, other) {
  if (!me.canAdmin || me.id === other.id) return false;
  if (me.designation === "Main Admin") return true;
  return (RANK[me.designation] ?? 0) > (RANK[other.designation] ?? 0);
}
function grantableDesignations(me) {
  if (me.designation === "Main Admin") return [...DESIGNATIONS];
  return DESIGNATIONS.filter((d) => (RANK[d] ?? 0) < (RANK[me.designation] ?? 0));
}
const STATUS = ["inprogress", "review", "done"];
const STATUS_NAME = { inprogress: "In Progress", review: "In Review", done: "Closed" };
const canEditTask = (me, t) => me.canCreate || t.ownerId === me.id;
function moveError(me, t, to, ownerName = "the owner") {
  if (!STATUS.includes(to)) return "Unknown column.";
  if (to === t.status) return "";
  if (!canEditTask(me, t)) return `Only ${ownerName} or a manager can move this task.`;
  if (to === "done" && t.status !== "review") return "Move it to In Review first, so a Manager, MD or Main Admin can approve it.";
  if (to === "done" && t.decision !== "approved") return "This task needs approval from a Manager, MD or Main Admin before it can be closed.";
  if (t.status === "done" && !isApprover(me)) return "Only a Manager, MD or Main Admin can reopen a closed task.";
  return "";
}
function decisionAfterMove(t, to) {
  if (to === "done") return t.decision;
  if (to === "review" || t.status === "done" || to === "inprogress" && t.decision === "approved") return null;
  return t.decision;
}
function passwordScore(p) {
  let n = 0;
  if (p.length >= 8) n++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) n++;
  if (/\d/.test(p)) n++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) n++;
  return n;
}
const passwordOk = (p) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
const PRIORITIES = ["Highest", "High", "Medium", "Low"];
const MAX_FILE = 4 * 1024 * 1024;
export {
  DESIGNATIONS,
  DESIG_DEFAULTS,
  LEADERS,
  MAX_FILE,
  PRIORITIES,
  RANK,
  STATUS,
  STATUS_NAME,
  canEditTask,
  canManage,
  decisionAfterMove,
  grantableDesignations,
  isApprover,
  isLeader,
  moveError,
  passwordOk,
  passwordScore
};

/** People who can be picked as a task's reviewer: Main Admin, MD, Manager and Team Leads. */
export const canBeReviewer = (p) => isApprover(p) || p.designation === 'Team Lead'
/** Who may approve a task: a Manager, MD or Main Admin, or the reviewer assigned to that task. */
export const canReview = (me, t) => isApprover(me) || (!!t.reviewerId && t.reviewerId === me.id)

/** Milestone status from its due date and its deliverables (stories). */
export function milestoneStatus(m, deliverables, today) {
  const total = deliverables.length
  const done = deliverables.filter((d) => d.done).length
  if (total && done === total) return (m.achievedAt || today) <= m.dueDate ? 'Achieved' : 'Achieved late'
  if (m.dueDate < today) return 'Missed'
  const daysLeft = (new Date(m.dueDate) - new Date(today)) / 864e5
  const pct = total ? done / total : 0
  return daysLeft <= 7 && pct < 0.5 ? 'At risk' : 'On track'
}
/** Who can create projects and run their teams: the Main Admin, MD and Team Leads (and anyone with Admin rights). */
export const PROJECT_MAKERS = ['Main Admin', 'MD', 'Team Lead']
export const canManageProjects = (p) => !!p && (p.canAdmin || PROJECT_MAKERS.includes(p.designation))
