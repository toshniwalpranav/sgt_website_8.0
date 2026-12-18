import Link from "next/link";
import { and, eq, gte, inArray, isNotNull, lt, ne } from "drizzle-orm";
import { db, events, eventAttendees, stories, storyAssignees, sprints } from "@/db";
import { getPeople } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { respondEvent, deleteEvent } from "@/lib/actions/profile";
import { EventForm } from "./event-form";

export const metadata = { title: "Calendar" };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type Item = { label: string; kind: "sprint" | "due" | "meet"; href?: string; title?: string };
const KIND_STYLE = { sprint: "bg-blue-100 text-blue-800", due: "bg-amber-100 text-amber-900", meet: "bg-green-100 text-green-800" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; mine?: string }> }) {
  const sp = await searchParams;
  const me = await requireUser();
  const nowIst = new Date(Date.now() + 5.5 * 3600e3).toISOString();
  const [y, m] = (sp.m && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : nowIst.slice(0, 7)).split("-").map(Number) as [number, number];
  const first = `${y}-${String(m).padStart(2, "0")}-01`;
  const nextMonth = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const prevMonth = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const last = `${nextMonth}-01`;
  const mine = sp.mine === "1";

  const [dueRows, sprintRows, myEvents, people] = await Promise.all([
    db.select({ id: stories.id, key: stories.key, title: stories.title, due: stories.dueDate })
      .from(stories).where(and(isNotNull(stories.dueDate), gte(stories.dueDate, first), lt(stories.dueDate, last))),
    db.select({ name: sprints.name, start: sprints.startDate, end: sprints.endDate })
      .from(sprints).where(ne(sprints.state, "completed")),
    db.select({ id: events.id, title: events.title, startsAt: events.startsAt, meetingUrl: events.meetingUrl, response: eventAttendees.response, createdBy: events.createdBy })
      .from(events).innerJoin(eventAttendees, and(eq(eventAttendees.eventId, events.id), eq(eventAttendees.userId, me.id)))
      .where(and(gte(events.startsAt, new Date(first + "T00:00:00+05:30")), lt(events.startsAt, new Date(last + "T00:00:00+05:30")))),
    getPeople(),
  ]);
  // Team events I'm not invited to are still shown unless "only mine" is on
  const otherEvents = mine ? [] : await db.select({ id: events.id, title: events.title, startsAt: events.startsAt, meetingUrl: events.meetingUrl, createdBy: events.createdBy })
    .from(events).where(and(gte(events.startsAt, new Date(first + "T00:00:00+05:30")), lt(events.startsAt, new Date(last + "T00:00:00+05:30"))));
  const myIds = new Set(myEvents.map((e) => e.id));

  const byDay = new Map<string, Item[]>();
  const add = (d: string, it: Item) => byDay.set(d, [...(byDay.get(d) ?? []), it]);
  const myStories = new Set(dueRows.length
    ? (await db.select({ id: storyAssignees.storyId }).from(storyAssignees)
        .where(and(eq(storyAssignees.userId, me.id), inArray(storyAssignees.storyId, dueRows.map((r) => r.id))))).map((r) => r.id)
    : []);
  for (const r of dueRows) if (!mine || myStories.has(r.id)) add(r.due!, { label: `${r.key} due`, kind: "due", href: `/stories/${r.key}`, title: r.title });
  for (const s of sprintRows) {
    if (s.start) add(s.start, { label: `${s.name} starts`, kind: "sprint", href: "/stories" });
    if (s.end) add(s.end, { label: `${s.name} ends`, kind: "sprint", href: "/stories" });
  }
  const istDay = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const istTime = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(11, 16);
  for (const e of [...myEvents, ...otherEvents.filter((o) => !myIds.has(o.id))]) {
    add(istDay(e.startsAt), { label: `${istTime(e.startsAt)} ${e.title}`, kind: "meet", href: e.meetingUrl ?? undefined, title: e.title });
  }

  // Monday-first grid
  const firstDow = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((firstDow + daysInMonth) / 7) * 7 }, (_, i) => {
    const d = i - firstDow + 1;
    if (d < 1 || d > daysInMonth) return null;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  });
  const today = nowIst.slice(0, 10);
  const pending = myEvents.filter((e) => e.response === "pending");
  const q = (mm: string) => `/calendar?m=${mm}${mine ? "&mine=1" : ""}`;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{MONTHS[m - 1]} {y}</h1>
        <div className="flex gap-1">
          <Link href={q(prevMonth)} className="btn h-9" aria-label="Previous month">‹</Link>
          <Link href={q(today.slice(0, 7))} className="btn h-9">Today</Link>
          <Link href={q(nextMonth)} className="btn h-9" aria-label="Next month">›</Link>
        </div>
        <Link href={`/calendar?m=${first.slice(0, 7)}${mine ? "" : "&mine=1"}`} className={`btn h-9 ${mine ? "border-blue-600 bg-blue-50 text-blue-700" : ""}`}>Only my items</Link>
      </div>

      {pending.length > 0 && (
        <section className="card flex flex-col gap-2 p-4">
          <h2 className="text-sm font-semibold">Invites waiting for your answer</h2>
          {pending.map((e) => (
            <form key={e.id} action={respondEvent} className="flex flex-wrap items-center gap-2 text-sm">
              <input type="hidden" name="eventId" value={e.id} />
              <span className="flex-1">{e.title} · {istDay(e.startsAt)} {istTime(e.startsAt)}</span>
              <button name="response" value="accepted" className="btn h-8">Accept</button>
              <button name="response" value="declined" className="btn h-8">Decline</button>
            </form>
          ))}
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-gray-200">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="px-2.5 py-2 text-xs font-semibold text-gray-600">{d}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {cells.map((d, i) => (
                <div key={i} className={`flex min-h-28 min-w-0 flex-col gap-1 border-b border-r border-gray-100 p-1.5 ${d ? "bg-white" : "bg-gray-50"}`}>
                  {d && <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${d === today ? "bg-blue-600 font-semibold text-white" : "text-gray-700"}`}>{Number(d.slice(8))}</span>}
                  {d && (byDay.get(d) ?? []).map((it, j) => it.href ? (
                    <Link key={j} href={it.href} title={it.title ?? it.label} className={`truncate rounded px-1.5 py-0.5 text-[11px] ${KIND_STYLE[it.kind]}`}>{it.label}</Link>
                  ) : (
                    <span key={j} title={it.title ?? it.label} className={`truncate rounded px-1.5 py-0.5 text-[11px] ${KIND_STYLE[it.kind]}`}>{it.label}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 border-t border-gray-200 px-4 py-3 text-xs text-gray-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-100" />Sprint dates</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-100" />Story due</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-green-100" />Meeting (click to join)</span>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <EventForm today={today} people={people.filter((u) => u.id !== me.id).map((u) => ({ id: u.id, name: u.name }))} />
        <section className="card flex min-w-[280px] flex-[1_1_300px] flex-col gap-2 p-5">
          <h2 className="font-semibold">Meetings this month</h2>
          {[...myEvents, ...otherEvents.filter((o) => !myIds.has(o.id))].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()).map((e) => (
            <div key={e.id} className="flex items-center gap-2 border-t border-gray-100 pt-2 text-sm">
              <span className="w-24 shrink-0 text-gray-600">{Number(istDay(e.startsAt).slice(8))} {MONTHS[m - 1]!.slice(0, 3)} · {istTime(e.startsAt)}</span>
              {e.meetingUrl ? <a href={e.meetingUrl} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium text-blue-700 hover:underline">{e.title}</a> : <span className="min-w-0 flex-1 truncate font-medium">{e.title}</span>}
              {(e.createdBy === me.id || me.canAdmin) && (
                <form action={deleteEvent}><input type="hidden" name="eventId" value={e.id} /><button className="text-xs font-semibold text-gray-500 hover:text-red-700">Delete</button></form>
              )}
            </div>
          ))}
          {myEvents.length + otherEvents.length === 0 && <p className="text-sm text-gray-500">No meetings this month.</p>}
        </section>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
