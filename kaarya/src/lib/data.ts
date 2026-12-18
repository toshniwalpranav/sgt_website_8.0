import { cookies } from "next/headers";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import {
  db, projects, sprints, users, notifications, stories, storyAssignees, tasks, comments, files, links, activity,
} from "@/db";

/** The project chosen in the sidebar (remembered in a cookie), or the first one. */
export async function getCurrentProject() {
  const list = await db.select().from(projects).where(eq(projects.archived, false)).orderBy(asc(projects.name));
  const key = (await cookies()).get("kaarya_project")?.value;
  return { list, project: list.find((p) => p.key === key) ?? list[0] ?? null };
}

export async function getSprints(projectId: number) {
  return db.select().from(sprints).where(eq(sprints.projectId, projectId)).orderBy(asc(sprints.createdAt));
}

const personCols = {
  id: users.id, name: users.name, email: users.email, image: users.image, designation: users.designation,
  responsibility: users.responsibility, canCreate: users.canCreate, canPerf: users.canPerf, canAdmin: users.canAdmin, active: users.active,
};

export async function getPeople(includeInactive = false) {
  const q = db.select(personCols).from(users);
  return (includeInactive ? q : q.where(eq(users.active, true))).orderBy(asc(users.name));
}
export type PersonRow = Awaited<ReturnType<typeof getPeople>>[number];

export async function getNotifications(userId: number) {
  const list = await db.select().from(notifications).where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt)).limit(15);
  const unread = (await db.select({ id: notifications.id }).from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))).length;
  return { list, unread };
}

/** Stories with their assignees and tasks, for the board, backlog and performance pages. */
export async function getStoriesWithTasks(where: { projectId: number; sprintId?: number | null }) {
  const cond = where.sprintId === undefined
    ? eq(stories.projectId, where.projectId)
    : where.sprintId === null
      ? and(eq(stories.projectId, where.projectId), isNull(stories.sprintId))
      : and(eq(stories.projectId, where.projectId), eq(stories.sprintId, where.sprintId));
  const list = await db.select().from(stories).where(cond).orderBy(desc(stories.createdAt));
  const ids = list.map((s) => s.id);
  if (!ids.length) return [];
  const [asg, ts, fl, ln] = await Promise.all([
    db.select().from(storyAssignees).where(inArray(storyAssignees.storyId, ids)),
    db.select().from(tasks).where(inArray(tasks.storyId, ids)).orderBy(asc(tasks.createdAt)),
    db.select({ id: files.id, storyId: files.storyId, taskId: files.taskId }).from(files)
      .where(inArray(files.storyId, ids)),
    db.select({ id: links.id, storyId: links.storyId, taskId: links.taskId }).from(links).where(inArray(links.storyId, ids)),
  ]);
  const taskIds = ts.map((t) => t.id);
  const [tf, tl, cm] = taskIds.length
    ? await Promise.all([
        db.select({ taskId: files.taskId }).from(files).where(inArray(files.taskId, taskIds)),
        db.select({ taskId: links.taskId }).from(links).where(inArray(links.taskId, taskIds)),
        db.select({ taskId: comments.taskId }).from(comments).where(inArray(comments.taskId, taskIds)),
      ])
    : [[], [], []];
  return list.map((s) => ({
    ...s,
    assignees: asg.filter((a) => a.storyId === s.id).map((a) => a.userId),
    files: fl.filter((f) => f.storyId === s.id && !f.taskId).length,
    links: ln.filter((l) => l.storyId === s.id && !l.taskId).length,
    tasks: ts.filter((t) => t.storyId === s.id).map((t) => ({
      ...t,
      files: tf.filter((f) => f.taskId === t.id).length,
      links: tl.filter((l) => l.taskId === t.id).length,
      comments: cm.filter((c) => c.taskId === t.id).length,
    })),
  }));
}
export type StoryWithTasks = Awaited<ReturnType<typeof getStoriesWithTasks>>[number];

/** Everything shown on one story page. */
export async function getStoryDetail(key: string) {
  const [s] = await db.select().from(stories).where(eq(stories.key, key.toUpperCase()));
  if (!s) return null;
  const ts = await db.select().from(tasks).where(eq(tasks.storyId, s.id)).orderBy(asc(tasks.createdAt));
  const taskIds = ts.map((t) => t.id);
  const fileCols = { id: files.id, storyId: files.storyId, taskId: files.taskId, name: files.name, size: files.size, mime: files.mime, uploaderId: files.uploaderId, createdAt: files.createdAt };
  const [asg, sf, sl, sc, tf, tl, tc, act, [project], sprint] = await Promise.all([
    db.select().from(storyAssignees).where(eq(storyAssignees.storyId, s.id)),
    db.select(fileCols).from(files).where(and(eq(files.storyId, s.id), isNull(files.taskId))).orderBy(asc(files.createdAt)),
    db.select().from(links).where(and(eq(links.storyId, s.id), isNull(links.taskId))).orderBy(asc(links.createdAt)),
    db.select().from(comments).where(eq(comments.storyId, s.id)).orderBy(asc(comments.createdAt)),
    taskIds.length ? db.select(fileCols).from(files).where(inArray(files.taskId, taskIds)).orderBy(asc(files.createdAt)) : Promise.resolve([]),
    taskIds.length ? db.select().from(links).where(inArray(links.taskId, taskIds)).orderBy(asc(links.createdAt)) : Promise.resolve([]),
    taskIds.length ? db.select().from(comments).where(inArray(comments.taskId, taskIds)).orderBy(asc(comments.createdAt)) : Promise.resolve([]),
    db.select().from(activity).where(eq(activity.storyId, s.id)).orderBy(desc(activity.createdAt)).limit(20),
    db.select().from(projects).where(eq(projects.id, s.projectId)),
    s.sprintId ? db.select().from(sprints).where(eq(sprints.id, s.sprintId)).then((r) => r[0] ?? null) : Promise.resolve(null),
  ]);
  return {
    story: s, project, sprint,
    assignees: asg.map((a) => a.userId),
    files: sf, links: sl, comments: sc, activity: act,
    tasks: ts.map((t) => ({
      ...t,
      files: tf.filter((f) => f.taskId === t.id),
      links: tl.filter((l) => l.taskId === t.id),
      comments: tc.filter((c) => c.taskId === t.id),
    })),
  };
}
