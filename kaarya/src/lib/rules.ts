// Who can do what in Kaarya. Pure functions, safe to use on the server and in the browser.

export const DESIGNATIONS = ["Main Admin", "MD", "Manager", "Team Lead", "Developer", "Designer", "Tester", "Intern"] as const;
export type Designation = (typeof DESIGNATIONS)[number];

/** Default permissions per designation: [create stories, view performance, manage employees]. */
export const DESIG_DEFAULTS: Record<string, [boolean, boolean, boolean]> = {
  "Main Admin": [true, true, true],
  MD: [true, true, true],
  Manager: [true, true, true],
  "Team Lead": [true, true, false],
  Developer: [false, false, false],
  Designer: [false, false, false],
  Tester: [false, false, false],
  Intern: [false, false, false],
};

export const RANK: Record<string, number> = {
  "Main Admin": 4, MD: 3, Manager: 2, "Team Lead": 1, Developer: 0, Designer: 0, Tester: 0, Intern: 0,
};

/** Main Admin, MD and Manager approve tasks and are not assigned story work themselves. */
export const LEADERS = ["Main Admin", "MD", "Manager"];

export type Person = {
  id: number; designation: string; canCreate: boolean; canPerf: boolean; canAdmin: boolean; active?: boolean;
};

export const isApprover = (p: Pick<Person, "designation">) => LEADERS.includes(p.designation);
export const isLeader = isApprover;

/** Can `me` change `other`'s designation, permissions or access? */
export function canManage(me: Person, other: Person) {
  if (!me.canAdmin || me.id === other.id) return false;
  if (me.designation === "Main Admin") return true;
  return (RANK[me.designation] ?? 0) > (RANK[other.designation] ?? 0);
}

/** Designations `me` is allowed to give to someone. */
export function grantableDesignations(me: Person) {
  if (me.designation === "Main Admin") return [...DESIGNATIONS];
  return DESIGNATIONS.filter((d) => (RANK[d] ?? 0) < (RANK[me.designation] ?? 0));
}

export const STATUS = ["inprogress", "review", "done"] as const;
export type TaskStatus = (typeof STATUS)[number];
export const STATUS_NAME: Record<string, string> = { inprogress: "In Progress", review: "In Review", done: "Closed" };

type TaskLike = { ownerId: number; status: string; decision: string | null };

export const canEditTask = (me: Person, t: Pick<TaskLike, "ownerId">) => me.canCreate || t.ownerId === me.id;

/** Returns why a task can't move, or "" when the move is allowed. */
export function moveError(me: Person, t: TaskLike, to: string, ownerName = "the owner") {
  if (!(STATUS as readonly string[]).includes(to)) return "Unknown column.";
  if (to === t.status) return "";
  if (!canEditTask(me, t)) return `Only ${ownerName} or a manager can move this task.`;
  if (to === "done" && t.status !== "review") return "Move it to In Review first, so a Manager, MD or Main Admin can approve it.";
  if (to === "done" && t.decision !== "approved") return "This task needs approval from a Manager, MD or Main Admin before it can be closed.";
  if (t.status === "done" && !isApprover(me)) return "Only a Manager, MD or Main Admin can reopen a closed task.";
  return "";
}

/** The approval fields after a move: moving into review or reopening clears the old decision. */
export function decisionAfterMove(t: TaskLike, to: string) {
  if (to === "done") return t.decision;
  if (to === "review" || t.status === "done" || (to === "inprogress" && t.decision === "approved")) return null;
  return t.decision;
}

export function passwordScore(p: string) {
  let n = 0;
  if (p.length >= 8) n++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) n++;
  if (/\d/.test(p)) n++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) n++;
  return n;
}

/** Strong enough: 8+ characters with upper and lower case letters and a number. */
export const passwordOk = (p: string) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);

export const PRIORITIES = ["Highest", "High", "Medium", "Low"] as const;
export const MAX_FILE = 4 * 1024 * 1024;
