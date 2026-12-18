import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db, perfReviews, stories, tasks } from "@/db";
import { requireUser } from "@/lib/session";
import { getCurrentProject, getPeople, getSprints } from "@/lib/data";
import { fmtDate, pts } from "@/lib/format";
import { STATUS_NAME, isLeader } from "@/lib/rules";
import { Avatar } from "@/components/avatar";
import { Denied } from "@/components/denied";
import { NoProject } from "@/components/no-project";
import { PageHead } from "@/components/page-head";
import { ReviewForm } from "./review-form";

export const metadata = { title: "Team performance" };

const PILL: Record<string, string> = { inprogress: "bg-blue-50 text-blue-700", review: "bg-amber-50 text-amber-800", done: "bg-green-50 text-green-800" };

export default async function PerformancePage({ searchParams }: { searchParams: Promise<{ u?: string; s?: string }> }) {
  const [me, sp] = await Promise.all([requireUser(), searchParams]);
  if (!me.canPerf) return <Denied what="team performance" />;
  const { project } = await getCurrentProject();
  if (!project) return <NoProject canAdmin={me.canAdmin} />;
  const [all, people] = await Promise.all([getSprints(project.id), getPeople()]);
  const started = all.filter((s) => s.state !== "planned");
  const sprint = started.find((s) => String(s.id) === sp.s) ?? started.find((s) => s.state === "active") ?? started.at(-1);
  const team = people.filter((p) => !isLeader(p));
  if (!sprint) {
    return (<><PageHead eyebrow={project.name} title="Team performance" /><div className="card p-8 text-center text-sm text-gray-600">Performance appears once the first sprint has started.</div></>);
  }
  const trendSprints = started.slice(Math.max(0, started.indexOf(sprint) - 2), started.indexOf(sprint) + 1);
  const storyRows = await db.select({ id: stories.id, key: stories.key, title: stories.title, sprintId: stories.sprintId })
    .from(stories).where(inArray(stories.sprintId, trendSprints.map((s) => s.id)));
  const taskRows = storyRows.length
    ? await db.select().from(tasks).where(inArray(tasks.storyId, storyRows.map((s) => s.id)))
    : [];
  const sprintOf = new Map(storyRows.map((s) => [s.id, s.sprintId]));
  const inSprint = (sid: number) => taskRows.filter((t) => sprintOf.get(t.storyId) === sid);
  const now = inSprint(sprint.id);

  const stat = (uid: number) => {
    const ts = now.filter((t) => t.ownerId === uid);
    const done = ts.filter((t) => t.status === "done");
    const total = ts.reduce((a, t) => a + t.points, 0);
    const closed = done.reduce((a, t) => a + t.points, 0);
    const pct = total ? Math.round((closed / total) * 100) : 0;
    const review = ts.filter((t) => t.status === "review").length;
    const trend = trendSprints.map((s) => ({ name: s.name, v: inSprint(s.id).filter((t) => t.ownerId === uid && t.status === "done").reduce((a, t) => a + t.points, 0) }));
    const status = !ts.length ? "No work yet" : pct >= 40 || review > 0 || sprint.state === "completed" && pct >= 80 ? "On track" : "Needs attention";
    return { ts, done: done.length, total, closed, pct, review, trend, status };
  };
  const rows = team.map((p) => ({ p, s: stat(p.id) }));
  const maxTrend = Math.max(1, ...rows.flatMap((r) => r.s.trend.map((x) => x.v)));
  const tClosed = rows.reduce((a, r) => a + r.s.closed, 0), tTotal = rows.reduce((a, r) => a + r.s.total, 0);
  const sel = rows.find((r) => String(r.p.id) === sp.u);
  const reviews = sel ? await db.select().from(perfReviews).where(eq(perfReviews.userId, sel.p.id)).orderBy(desc(perfReviews.createdAt)).limit(5) : [];
  const pname = Object.fromEntries((await getPeople(true)).map((p) => [p.id, p.name]));
  const q = (u?: number) => `/performance?s=${sprint.id}${u ? `&u=${u}` : ""}`;

  return (
    <>
      <PageHead eyebrow={`${project.name} · ${sprint.name}${sprint.state === "active" ? " (running)" : ""}`} title="Team performance">
        {started.length > 1 && (
          <div className="flex flex-wrap gap-1">{started.slice(-4).map((s) => <Link key={s.id} href={`/performance?s=${s.id}`} className={`btn h-9 ${s.id === sprint.id ? "border-blue-600 bg-blue-50 text-blue-700" : ""}`}>{s.name}</Link>)}</div>
        )}
      </PageHead>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Story points done", `${tClosed} / ${tTotal}`, `${tTotal ? Math.round((tClosed / tTotal) * 100) : 0}% of committed points`],
          ["Tasks completed", String(rows.reduce((a, r) => a + r.s.done, 0)), `${rows.reduce((a, r) => a + r.s.review, 0)} waiting in review`],
          ["Stories in sprint", String(storyRows.filter((s) => s.sprintId === sprint.id).length), `${fmtDate(sprint.startDate)} – ${fmtDate(sprint.endDate)}`],
          ["People on the team", String(team.length), `${rows.filter((r) => r.s.status === "Needs attention").length} need attention`],
        ].map(([l, v, sub]) => (
          <div key={l} className="card flex flex-col gap-1 p-4"><span className="text-[13px] text-gray-600">{l}</span><span className="text-2xl font-bold">{v}</span><span className="text-xs text-gray-500">{sub}</span></div>
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <section className="card min-w-0 flex-[2_1_620px] overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[minmax(180px,1.5fr)_80px_minmax(140px,1.3fr)_90px_130px] gap-3 border-b border-gray-200 bg-gray-50 px-5 py-3 text-xs font-semibold text-gray-600">
              <span>Employee</span><span>Tasks done</span><span>Points closed</span><span>Last sprints</span><span>Status</span>
            </div>
            {rows.map(({ p, s }) => (
              <Link key={p.id} href={q(p.id)} className={`grid grid-cols-[minmax(180px,1.5fr)_80px_minmax(140px,1.3fr)_90px_130px] items-center gap-3 border-b border-gray-100 px-5 py-3 last:border-b-0 hover:bg-gray-50 ${sel?.p.id === p.id ? "bg-blue-50/60" : ""}`}>
                <span className="flex min-w-0 items-center gap-2.5"><Avatar name={p.name} image={p.image} id={p.id} size={34} />
                  <span className="flex min-w-0 flex-col leading-tight"><span className="truncate text-sm font-semibold">{p.name}</span><span className="truncate text-xs text-gray-500">{p.designation}{p.responsibility ? ` · ${p.responsibility}` : ""}</span></span>
                </span>
                <span className="text-sm">{s.done} of {s.ts.length}</span>
                <span className="text-xs text-gray-600">
                  <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full" style={{ width: `${s.pct}%`, background: s.status === "Needs attention" ? "#F79009" : "#17B26A" }} /></span>
                  {s.closed} / {s.total} pts · {s.pct}%
                </span>
                <span className="flex h-9 items-end gap-1" role="img" aria-label={s.trend.map((x) => `${x.name}: ${x.v} points`).join(", ")}>
                  {s.trend.map((x, i) => <span key={x.name} title={`${x.name}: ${pts(x.v)}`} className="w-3.5 rounded-t" style={{ height: Math.max(3, Math.round((x.v / maxTrend) * 34)), background: i === s.trend.length - 1 ? "#2563EB" : "#B2CCFF" }} />)}
                </span>
                <span className={`justify-self-start rounded-full px-2.5 py-1 text-xs font-semibold ${s.status === "On track" ? "bg-green-50 text-green-800" : s.status === "Needs attention" ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-gray-700"}`}>{s.status}</span>
              </Link>
            ))}
            {rows.length === 0 && <p className="p-6 text-center text-sm text-gray-500">No employees yet. Add them in the Admin portal.</p>}
          </div>
        </section>
        <aside className="card flex min-w-0 flex-[1_1_320px] flex-col gap-4 p-5 lg:max-w-[400px]">
          {!sel ? <p className="text-sm text-gray-600">Choose an employee to see their stories and tasks, and to save a review.</p> : (
            <>
              <div className="flex items-center gap-3">
                <Avatar name={sel.p.name} image={sel.p.image} id={sel.p.id} size={44} />
                <div><p className="font-semibold">{sel.p.name}</p><p className="text-xs text-gray-500">{sel.p.designation}{sel.p.responsibility ? ` · ${sel.p.responsibility}` : ""}</p></div>
                <Link href={q()} aria-label="Close" className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500">×</Link>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[["Points", `${sel.s.closed}/${sel.s.total}`], ["Tasks", `${sel.s.done}/${sel.s.ts.length}`], ["In review", String(sel.s.review)]].map(([l, v]) => (
                  <div key={l} className="rounded-xl bg-gray-50 p-2"><p className="text-lg font-bold">{v}</p><p className="text-xs text-gray-500">{l}</p></div>
                ))}
              </div>
              {[...new Set(sel.s.ts.map((t) => t.storyId))].map((sid) => {
                const st = storyRows.find((x) => x.id === sid)!;
                return (
                  <div key={sid} className="flex flex-col gap-1.5">
                    <Link href={`/stories/${st.key}`} className="text-sm font-semibold hover:text-blue-700"><span className="text-blue-700">{st.key}</span> · {st.title}</Link>
                    {sel.s.ts.filter((t) => t.storyId === sid).map((t) => (
                      <div key={t.id} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate">{t.title}</span><span className="text-xs text-gray-500">{pts(t.points)}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${PILL[t.status]}`}>{STATUS_NAME[t.status]}</span></div>
                    ))}
                  </div>
                );
              })}
              {sel.s.ts.length === 0 && <p className="text-sm text-gray-500">No tasks in this sprint.</p>}
              <ReviewForm userId={sel.p.id} sprintId={sprint.id} />
              {reviews.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-gray-100 pt-3">
                  <h3 className="eyebrow">Past reviews</h3>
                  {reviews.map((r) => <p key={r.id} className="text-sm"><b>{r.rating}</b> · by {pname[r.reviewerId]} · {fmtDate(r.createdAt)}{r.note ? <><br /><span className="text-gray-700">{r.note}</span></> : null}</p>)}
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </>
  );
}
