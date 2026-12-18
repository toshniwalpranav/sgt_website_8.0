"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { db, users, projects, sprints, stories, tasks } from "@/db";
import { requirePerm } from "@/lib/session";
import { notify } from "@/lib/notify";
import { todayIST } from "@/lib/format";
import { guard, optInt, optStr, refresh, str, type Result } from "./helpers";

async function everyone() {
  return (await db.select({ id: users.id }).from(users).where(eq(users.active, true))).map((u) => u.id);
}

export async function createSprint(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    await requirePerm("canCreate");
    const projectId = Number(form.get("projectId"));
    const [p] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (!p) return { error: "Project not found." };
    const count = await db.select({ id: sprints.id }).from(sprints).where(eq(sprints.projectId, projectId));
    const start = optStr(form.get("startDate")), end = optStr(form.get("endDate"));
    if (start && end && end < start) return { error: "The end date is before the start date." };
    await db.insert(sprints).values({
      projectId, name: str(form.get("name")) || `Sprint ${count.length + 1}`,
      goal: optStr(form.get("goal")), startDate: start, endDate: end,
    });
    refresh();
    return { ok: "Sprint created. Move stories into it, then start it." };
  });
}

export async function startSprint(form: FormData) {
  const me = await requirePerm("canCreate");
  const [sp] = await db.select().from(sprints).where(eq(sprints.id, Number(form.get("sprintId"))));
  if (!sp || sp.state !== "planned") return;
  const [active] = await db.select().from(sprints).where(and(eq(sprints.projectId, sp.projectId), eq(sprints.state, "active")));
  if (active) return; // the page explains that only one sprint runs at a time
  await db.update(sprints).set({ state: "active", startDate: sp.startDate ?? todayIST() }).where(eq(sprints.id, sp.id));
  await notify(await everyone(), { type: "sprint", title: `${sp.name} started`, body: sp.goal ?? undefined, url: "/board" }, me.id);
  refresh();
}

/** Completes the sprint. Stories with unfinished tasks move to the next sprint or the backlog. */
export async function completeSprint(form: FormData) {
  const me = await requirePerm("canCreate");
  const [sp] = await db.select().from(sprints).where(eq(sprints.id, Number(form.get("sprintId"))));
  if (!sp || sp.state !== "active") return;
  const moveTo = optInt(form.get("moveTo"));
  if (moveTo) {
    const [next] = await db.select().from(sprints).where(and(eq(sprints.id, moveTo), eq(sprints.projectId, sp.projectId), eq(sprints.state, "planned")));
    if (!next) return;
  }
  const list = await db.select().from(stories).where(eq(stories.sprintId, sp.id));
  const ids = list.map((s) => s.id);
  const open = ids.length
    ? await db.select({ storyId: tasks.storyId }).from(tasks).where(and(inArray(tasks.storyId, ids), ne(tasks.status, "done")))
    : [];
  const unfinished = [...new Set(open.map((t) => t.storyId))];
  // A story with no tasks yet is unfinished too.
  const allTasks = ids.length ? await db.select({ storyId: tasks.storyId }).from(tasks).where(inArray(tasks.storyId, ids)) : [];
  for (const s of list) if (!allTasks.some((t) => t.storyId === s.id) && !unfinished.includes(s.id)) unfinished.push(s.id);
  if (unfinished.length) await db.update(stories).set({ sprintId: moveTo }).where(inArray(stories.id, unfinished));
  await db.update(sprints).set({ state: "completed", endDate: sp.endDate ?? todayIST() }).where(eq(sprints.id, sp.id));
  await notify(await everyone(), {
    type: "sprint", title: `${sp.name} completed`,
    body: `${list.length - unfinished.length} stories done, ${unfinished.length} moved ${moveTo ? "to the next sprint" : "to the backlog"}`, url: "/stories",
  }, me.id);
  refresh();
}
