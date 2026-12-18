import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db, stories, storyAssignees, tasks } from "@/db";
import { notify } from "@/lib/notify";

// Called once a day by Vercel Cron (see vercel.json): reminds people about stories due tomorrow (IST).
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 864e5).toISOString().slice(0, 10);
  const due = await db.select().from(stories).where(eq(stories.dueDate, tomorrow));
  let reminded = 0;
  if (due.length) {
    const ids = due.map((s) => s.id);
    const [asg, ts] = await Promise.all([
      db.select().from(storyAssignees).where(inArray(storyAssignees.storyId, ids)),
      db.select({ storyId: tasks.storyId, status: tasks.status }).from(tasks).where(inArray(tasks.storyId, ids)),
    ]);
    for (const s of due) {
      const mine = ts.filter((t) => t.storyId === s.id);
      if (mine.length && mine.every((t) => t.status === "done")) continue; // already finished
      await notify(asg.filter((a) => a.storyId === s.id).map((a) => a.userId), { type: "due", title: `${s.key} is due tomorrow`, body: s.title, url: `/stories/${s.key}` });
      reminded++;
    }
  }
  return NextResponse.json({ reminded, date: tomorrow });
}
