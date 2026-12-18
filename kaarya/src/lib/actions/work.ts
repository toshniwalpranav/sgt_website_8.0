"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import {
  db, users, projects, sprints, stories, storyAssignees, tasks, comments, files, links, activity, type User,
} from "@/db";
import { requirePerm, requireUser } from "@/lib/session";
import {
  LEADERS, MAX_FILE, PRIORITIES, STATUS_NAME, canEditTask, decisionAfterMove, isApprover, moveError,
} from "@/lib/rules";
import { isUrl } from "@/lib/format";
import { notify } from "@/lib/notify";
import { guard, optInt, optStr, refresh, str, type Result } from "./helpers";

const log = (storyId: number, actorId: number, text: string) => db.insert(activity).values({ storyId, actorId, text });

async function getStory(id: number) {
  const [s] = await db.select().from(stories).where(eq(stories.id, id));
  if (!s) throw new Error("Story not found.");
  return s;
}
async function getTask(id: number) {
  const [t] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!t) throw new Error("Task not found.");
  return t;
}
async function approverIds() {
  return (await db.select({ id: users.id }).from(users).where(and(eq(users.active, true), inArray(users.designation, LEADERS)))).map((u) => u.id);
}

function statementFrom(form: FormData) {
  const role = str(form.get("role")), goal = str(form.get("goal")), benefit = str(form.get("benefit"));
  if (!role && !goal && !benefit) return str(form.get("statement")) || null;
  return `As a ${role || "…"}, I want ${goal || "…"} so that ${benefit || "…"}.`;
}

/** Saves uploaded files (max 4 MB each) and links for a story or one of its tasks. */
async function saveAttachments(form: FormData, me: User, storyId: number, taskId: number | null) {
  const list = form.getAll("files").filter((f): f is File => typeof f !== "string" && f.size > 0);
  for (const f of list) {
    if (f.size > MAX_FILE) throw new Error(`${f.name} is larger than 4 MB. Add big files as a link (Google Drive, GitHub) instead.`);
  }
  for (const f of list) {
    const data = Buffer.from(await f.arrayBuffer()).toString("base64");
    await db.insert(files).values({ storyId, taskId, uploaderId: me.id, name: f.name.slice(0, 200), mime: f.type || "application/octet-stream", size: f.size, data });
  }
  const urls = form.getAll("links").map((v) => str(v)).filter(Boolean);
  for (const u of urls) if (!isUrl(u)) throw new Error(`"${u}" doesn't look like a web link. Start it with https://`);
  for (const u of urls) await db.insert(links).values({ storyId, taskId, url: u, addedBy: me.id });
  return list.length + urls.length;
}

/* ---------- stories (managers and others allowed to create) ---------- */

export async function createStory(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requirePerm("canCreate");
    const projectId = Number(form.get("projectId"));
    const title = str(form.get("title"));
    const statement = statementFrom(form);
    const assignees = [...new Set(form.getAll("assignees").map(Number).filter(Boolean))];
    const priority = str(form.get("priority")) || "Medium";
    if (!title) return { error: "Give the story a short title." };
    if (!statement) return { error: "Fill in the story statement: As a …, I want … so that …" };
    if (!assignees.length) return { error: "Assign the story to at least one person." };
    if (!(PRIORITIES as readonly string[]).includes(priority)) return { error: "Pick a priority." };
    const valid = await db.select({ id: users.id }).from(users).where(and(inArray(users.id, assignees), eq(users.active, true)));
    if (valid.length !== assignees.length) return { error: "One of the people you picked no longer has access." };
    const sprintId = optInt(form.get("sprintId"));
    if (sprintId) {
      const [sp] = await db.select().from(sprints).where(and(eq(sprints.id, sprintId), eq(sprints.projectId, projectId)));
      if (!sp) return { error: "That sprint isn't in this project." };
    }
    const [proj] = await db.update(projects).set({ nextNumber: sql`${projects.nextNumber} + 1` })
      .where(eq(projects.id, projectId)).returning();
    if (!proj) return { error: "Project not found." };
    const key = `${proj.key}-${proj.nextNumber - 1}`;
    const [s] = await db.insert(stories).values({
      projectId, key, title: title.slice(0, 200), statement, description: optStr(form.get("description")),
      points: optInt(form.get("points")), priority, dueDate: optStr(form.get("dueDate")), sprintId, createdBy: me.id,
    }).returning();
    await db.insert(storyAssignees).values(assignees.map((userId) => ({ storyId: s.id, userId })));
    await saveAttachments(form, me, s.id, null);
    await log(s.id, me.id, `created the story and assigned ${valid.length === 1 ? "1 person" : `${valid.length} people`}`);
    await notify(assignees, { type: "assigned", title: `${me.name} assigned you ${key}`, body: title, url: `/stories/${key}` }, me.id);
    refresh();
    redirect(`/stories/${key}?created=1`);
  });
}

export async function updateStory(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requirePerm("canCreate");
    const s = await getStory(Number(form.get("storyId")));
    const title = str(form.get("title"));
    const priority = str(form.get("priority")) || s.priority;
    if (!title) return { error: "The title can't be empty." };
    if (!(PRIORITIES as readonly string[]).includes(priority)) return { error: "Pick a priority." };
    await db.update(stories).set({
      title: title.slice(0, 200), statement: optStr(form.get("statement")), description: optStr(form.get("description")),
      points: optInt(form.get("points")), priority, dueDate: optStr(form.get("dueDate")), updatedAt: new Date(),
    }).where(eq(stories.id, s.id));
    await log(s.id, me.id, "edited the story");
    refresh();
    return { ok: "Story saved." };
  });
}

export async function toggleAssignee(form: FormData) {
  const me = await requirePerm("canCreate");
  const s = await getStory(Number(form.get("storyId")));
  const userId = Number(form.get("userId"));
  const current = await db.select().from(storyAssignees).where(eq(storyAssignees.storyId, s.id));
  const on = current.some((a) => a.userId === userId);
  const [person] = await db.select().from(users).where(eq(users.id, userId));
  if (!person) return;
  if (on) {
    if (current.length === 1) return; // a story always keeps at least one person
    await db.delete(storyAssignees).where(and(eq(storyAssignees.storyId, s.id), eq(storyAssignees.userId, userId)));
    await log(s.id, me.id, `removed ${person.name}`);
  } else {
    if (!person.active) return;
    await db.insert(storyAssignees).values({ storyId: s.id, userId });
    await log(s.id, me.id, `assigned ${person.name}`);
    await notify([userId], { type: "assigned", title: `${me.name} assigned you ${s.key}`, body: s.title, url: `/stories/${s.key}` }, me.id);
  }
  refresh();
}

export async function setStorySprint(form: FormData) {
  const me = await requirePerm("canCreate");
  const s = await getStory(Number(form.get("storyId")));
  const sprintId = optInt(form.get("sprintId"));
  if (sprintId) {
    const [sp] = await db.select().from(sprints).where(and(eq(sprints.id, sprintId), eq(sprints.projectId, s.projectId)));
    if (!sp) return;
  }
  await db.update(stories).set({ sprintId, updatedAt: new Date() }).where(eq(stories.id, s.id));
  await log(s.id, me.id, sprintId ? "moved the story into a sprint" : "moved the story to the backlog");
  refresh();
}

export async function deleteStory(form: FormData) {
  await requirePerm("canCreate");
  const s = await getStory(Number(form.get("storyId")));
  await db.delete(stories).where(eq(stories.id, s.id));
  refresh();
  redirect("/stories");
}

/* ---------- files, links and discussion ---------- */

export async function addAttachments(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requireUser();
    const s = await getStory(Number(form.get("storyId")));
    const taskId = optInt(form.get("taskId"));
    if (taskId) {
      const t = await getTask(taskId);
      if (t.storyId !== s.id) return { error: "Task not found." };
      if (!canEditTask(me, t)) return { error: "Only the task owner or a manager can add files here." };
    } else if (!me.canCreate) {
      return { error: "Only managers can change the main story. You can view and download its files." };
    }
    const n = await saveAttachments(form, me, s.id, taskId);
    if (!n) return { error: "Choose a file or paste a link first." };
    await log(s.id, me.id, `added ${n === 1 ? "a file or link" : `${n} files or links`}${taskId ? " to a task" : ""}`);
    refresh();
    return { ok: "Added." };
  });
}

export async function removeAttachment(form: FormData) {
  const me = await requireUser();
  const kind = str(form.get("kind"));
  const id = Number(form.get("id"));
  const table = kind === "link" ? links : files;
  const [row] = await db.select({ storyId: table.storyId, taskId: table.taskId }).from(table).where(eq(table.id, id));
  if (!row) return;
  if (row.taskId) {
    const t = await getTask(row.taskId);
    if (!canEditTask(me, t)) return;
  } else if (!me.canCreate) return;
  await db.delete(table).where(eq(table.id, id));
  refresh();
}

export async function addComment(form: FormData) {
  const me = await requireUser();
  const s = await getStory(Number(form.get("storyId")));
  const taskId = optInt(form.get("taskId"));
  const body = str(form.get("body")).slice(0, 4000);
  if (!body) return;
  let t = null;
  if (taskId) {
    t = await getTask(taskId);
    if (t.storyId !== s.id) return;
  }
  await db.insert(comments).values({ storyId: t ? null : s.id, taskId: t?.id ?? null, authorId: me.id, body });

  // @mentions match a person's first name, e.g. "@Priya"
  const handles = [...body.matchAll(/@([A-Za-z][A-Za-z.]*)/g)].map((m) => m[1]!.toLowerCase());
  let mentioned: number[] = [];
  const where = t ? `${t.key} in ${s.key}` : s.key;
  const url = `/stories/${s.key}${t ? `?task=${t.id}` : ""}`;
  if (handles.length) {
    const everyone = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.active, true));
    mentioned = everyone.filter((u) => handles.includes(u.name.split(" ")[0]!.toLowerCase())).map((u) => u.id);
    await notify(mentioned, { type: "mentioned", title: `${me.name} mentioned you on ${where}`, body: body.slice(0, 140), url }, me.id);
  }
  const people = t ? [t.ownerId] : (await db.select().from(storyAssignees).where(eq(storyAssignees.storyId, s.id))).map((a) => a.userId).concat(s.createdBy);
  await notify(people.filter((x) => !mentioned.includes(x)), { type: "commented", title: `${me.name} commented on ${where}`, body: body.slice(0, 140), url }, me.id);
  refresh();
}

export async function deleteComment(form: FormData) {
  const me = await requireUser();
  const [c] = await db.select().from(comments).where(eq(comments.id, Number(form.get("commentId"))));
  if (c && (c.authorId === me.id || me.canAdmin)) await db.delete(comments).where(eq(comments.id, c.id));
  refresh();
}

/* ---------- tasks (each employee adds their own) ---------- */

export async function createTask(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requireUser();
    const s = await getStory(Number(form.get("storyId")));
    const ownerId = Number(form.get("ownerId"));
    const title = str(form.get("title"));
    const status = str(form.get("status")) === "review" ? "review" : "inprogress";
    if (!title) return { error: "Write what the task is." };
    const asg = await db.select().from(storyAssignees).where(and(eq(storyAssignees.storyId, s.id), eq(storyAssignees.userId, ownerId)));
    if (!asg.length) return { error: "Tasks can only be added for people assigned to this story." };
    if (!canEditTask(me, { ownerId })) return { error: "You can add tasks only in your own section." };
    const points = Math.min(100, Math.max(0, optInt(form.get("points")) ?? 1));
    const [proj] = await db.update(projects).set({ nextTask: sql`${projects.nextTask} + 1` }).where(eq(projects.id, s.projectId)).returning();
    const [t] = await db.insert(tasks).values({
      storyId: s.id, key: `T-${proj!.nextTask - 1}`, ownerId, title: title.slice(0, 200), description: optStr(form.get("description")),
      points, status, createdBy: me.id,
    }).returning();
    await saveAttachments(form, me, s.id, t.id);
    const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, ownerId));
    await log(s.id, me.id, `added ${t.key} for ${owner?.name ?? "someone"}`);
    if (ownerId !== me.id) {
      await notify([ownerId], { type: "assigned", title: `${me.name} added ${t.key} for you`, body: `${t.title} · ${s.key}`, url: `/stories/${s.key}?task=${t.id}` }, me.id);
    }
    if (status === "review") {
      await notify(await approverIds(), { type: "approval", title: `${t.key} is waiting for approval`, body: `${t.title} · ${s.key}`, url: `/stories/${s.key}?task=${t.id}` }, me.id);
    }
    refresh();
    return { ok: `${t.key} added.` };
  });
}

export async function updateTask(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requireUser();
    const t = await getTask(Number(form.get("taskId")));
    if (!canEditTask(me, t)) return { error: "Only the task owner or a manager can edit this task." };
    const title = str(form.get("title"));
    if (!title) return { error: "The task needs a title." };
    await db.update(tasks).set({
      title: title.slice(0, 200), description: optStr(form.get("description")),
      points: Math.min(100, Math.max(0, optInt(form.get("points")) ?? t.points)), updatedAt: new Date(),
    }).where(eq(tasks.id, t.id));
    refresh();
    return { ok: "Task saved." };
  });
}

/** Moves a task between In Progress, In Review and Closed, following the approval rules. */
export async function moveTask(taskId: number, to: string): Promise<{ error?: string }> {
  const me = await requireUser();
  const [t] = await db.select().from(tasks).where(eq(tasks.id, taskId));
  if (!t) return { error: "This task was deleted. Refresh the page." };
  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, t.ownerId));
  const err = moveError(me, t, to, owner?.name);
  if (err) return { error: err };
  if (to === t.status) return {};
  const decision = decisionAfterMove(t, to);
  await db.update(tasks).set({
    status: to, decision,
    ...(decision ? {} : { decidedBy: null, decidedAt: null, decisionNote: null }),
    closedAt: to === "done" ? new Date() : null, updatedAt: new Date(),
  }).where(eq(tasks.id, t.id));
  const s = await getStory(t.storyId);
  await log(s.id, me.id, `moved ${t.key} to ${STATUS_NAME[to]}`);
  const url = `/stories/${s.key}?task=${t.id}`;
  if (to === "review") {
    await notify(await approverIds(), { type: "approval", title: `${t.key} is waiting for approval`, body: `${t.title} · ${owner?.name}`, url }, me.id);
  }
  if (t.ownerId !== me.id) {
    await notify([t.ownerId], { type: "status", title: `${me.name} moved ${t.key} to ${STATUS_NAME[to]}`, body: t.title, url }, me.id);
  }
  refresh();
  return {};
}

/** A Manager, MD or Main Admin approves a task in review, or sends it back with changes. */
export async function decideTask(taskId: number, decision: "approve" | "changes", note?: string): Promise<{ error?: string }> {
  const me = await requireUser();
  if (!isApprover(me)) return { error: "Only a Manager, MD or Main Admin can approve tasks." };
  const [t] = await db.select().from(tasks).where(eq(tasks.id, taskId));
  if (!t) return { error: "This task was deleted. Refresh the page." };
  if (t.status !== "review") return { error: "Only tasks in In Review can be approved." };
  const approved = decision === "approve";
  await db.update(tasks).set({
    decision: approved ? "approved" : "changes", decidedBy: me.id, decidedAt: new Date(),
    decisionNote: approved ? null : (note ?? "").trim().slice(0, 500) || null,
    status: approved ? "review" : "inprogress", updatedAt: new Date(),
  }).where(eq(tasks.id, t.id));
  const s = await getStory(t.storyId);
  await log(s.id, me.id, approved ? `approved ${t.key}` : `asked for changes on ${t.key}`);
  await notify([t.ownerId], {
    type: "approval",
    title: approved ? `${me.name} approved ${t.key}. You can move it to Closed.` : `${me.name} asked for changes on ${t.key}`,
    body: approved ? t.title : (note || t.title), url: `/stories/${s.key}?task=${t.id}`,
  }, me.id);
  refresh();
  return {};
}

export async function deleteTask(form: FormData) {
  const me = await requireUser();
  const t = await getTask(Number(form.get("taskId")));
  if (!canEditTask(me, t)) return;
  if (t.status === "done" && !isApprover(me)) return;
  const s = await getStory(t.storyId);
  await db.delete(tasks).where(eq(tasks.id, t.id));
  await log(s.id, me.id, `deleted ${t.key}`);
  refresh();
}
