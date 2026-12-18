import { api, formJson, useData, useForm } from "../api.js";
import { A } from "../router.jsx";
import { fmtDate, pts } from "../format.js";
import { STATUS_NAME } from "../rules.js";
import { Avatar, Denied, FormMsg, Loading, NoProject, PageHead, Submit } from "../ui.jsx";
import { VelocityBars } from "./Overview.jsx";

const pctTxt = (v) => (v == null ? "\u2014" : `${Math.round(v * 100)}%`);
const hrsTxt = (v) => (v == null ? "\u2014" : v < 24 ? `${Math.round(v)} h` : `${(v / 24).toFixed(1)} days`);

function TeamMetrics({ teams, teamId }) {
  const list = teamId ? teams.filter((t) => t.id === teamId) : teams;
  if (!list.length) return null;
  return <section className="mb-5 flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Team delivery <span className="text-sm font-normal text-gray-500">· over finished sprints</span></h2>
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((t) => <div key={t.id} className="card flex flex-wrap gap-5 p-5" style={{ borderLeft: `4px solid ${t.color}` }}>
            <div className="flex min-w-[240px] flex-1 flex-col gap-3">
              <p className="font-semibold">{t.name} <span className="text-xs font-normal text-gray-500">· {t.members} people</span></p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                <div><dt className="text-xs text-gray-500">Velocity</dt><dd className="font-semibold">{t.avgVelocity == null ? "\u2014" : `${Math.round(t.avgVelocity)} points / sprint`}</dd></div>
                <div><dt className="text-xs text-gray-500">Planned work delivered</dt><dd className="font-semibold">{pctTxt(t.predictability)}</dd></div>
                <div><dt className="text-xs text-gray-500">Review turnaround</dt><dd className="font-semibold">{hrsTxt(t.turnaround)}</dd></div>
                <div><dt className="text-xs text-gray-500">Approved first time</dt><dd className="font-semibold">{pctTxt(t.firstPass)}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-gray-500">Milestones met on time</dt><dd className="font-semibold">{t.milestonesDue ? `${t.milestonesOnTime} of ${t.milestonesDue}` : "None due yet"}</dd></div>
              </dl>
            </div>
            <div className="flex flex-col gap-2"><p className="text-xs font-semibold text-gray-600">Planned vs done, by sprint</p>{t.sprints.length ? <VelocityBars data={t.sprints.slice(-5)} color={t.color} height={72} /> : <p className="text-xs text-gray-500">No sprints yet.</p>}
              <p className="flex items-center gap-3 text-[11px] text-gray-500"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-gray-200" />Planned</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ background: t.color }} />Done</span></p></div>
          </div>)}
      </div>
    </section>;
}

const PILL = { inprogress: "bg-blue-50 text-blue-700", review: "bg-amber-50 text-amber-800", done: "bg-green-50 text-green-800" };

export default function Performance({ me, query }) {
  const qs = new URLSearchParams(Object.entries({ s: query.s, u: query.u }).filter(([, v]) => v)).toString();
  const { data } = useData(me.canPerf ? `/performance${qs ? "?" + qs : ""}` : null);
  if (!me.canPerf) return <Denied what="team performance" />;
  if (!data) return <Loading />;
  if (!data.project) return <NoProject canAdmin={me.canAdmin} />;
  const { project, sprint } = data;
  if (!sprint) return <><PageHead eyebrow={project.name} title="Team performance" /><TeamMetrics teams={data.teams} teamId={data.teamId} /><div className="card p-8 text-center text-sm text-gray-600">People's numbers appear once a sprint has started.</div></>;
  const started = data.started;
  const rows = data.rows.map((r) => ({ p: r.person, s: { ...r, ts: r.tasks } }));
  const team = rows;
  const maxTrend = Math.max(1, ...rows.flatMap((r) => r.s.trend.map((x) => x.v)));
  const tClosed = rows.reduce((a, r) => a + r.s.closed, 0), tTotal = rows.reduce((a, r) => a + r.s.total, 0);
  const sel = rows.find((r) => r.p.id === data.selected);
  const reviews = data.reviews;
  const q = (u) => `/performance?s=${sprint.id}${u ? `&u=${u}` : ""}`;
  return <>
      <PageHead eyebrow={`${project.name} \xB7 ${data.teams.find((t) => t.id === data.teamId)?.name ?? "All teams"} \xB7 ${sprint.name}${sprint.state === "active" && sprint.id ? " (running)" : ""}`} title="Team performance">
        {started.length > 1 && <div className="flex flex-wrap gap-1">{started.slice(-4).map((s) => <A key={s.id} href={`/performance?s=${s.id}`} className={`btn h-9 ${s.id === sprint.id ? "border-blue-600 bg-blue-50 text-blue-700" : ""}`}>{s.name}</A>)}</div>}
      </PageHead>
      <TeamMetrics teams={data.teams} teamId={data.teamId} />
      <h2 className="mb-3 text-lg font-semibold">{data.teamId ? "This sprint" : "Running sprints"}</h2>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
    ["Story points done", `${tClosed} / ${tTotal}`, `${tTotal ? Math.round(tClosed / tTotal * 100) : 0}% of committed points`],
    ["Tasks completed", String(rows.reduce((a, r) => a + r.s.done, 0)), `${rows.reduce((a, r) => a + r.s.review, 0)} waiting in review`],
    ["Stories in sprint", String(data.storyCount), sprint.startDate ? `${fmtDate(sprint.startDate)} \u2013 ${fmtDate(sprint.endDate)}` : "Across all teams"],
    ["People on the team", String(team.length), `${rows.filter((r) => r.s.status === "Needs attention").length} need attention`]
  ].map(([l, v, sub]) => <div key={l} className="card flex flex-col gap-1 p-4"><span className="text-[13px] text-gray-600">{l}</span><span className="text-2xl font-bold">{v}</span><span className="text-xs text-gray-500">{sub}</span></div>)}
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <section className="card min-w-0 flex-[2_1_620px] overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[minmax(180px,1.5fr)_80px_minmax(140px,1.3fr)_90px_130px] gap-3 border-b border-gray-200 bg-gray-50 px-5 py-3 text-xs font-semibold text-gray-600">
              <span>Employee</span><span>Tasks done</span><span>Points closed</span><span>Last sprints</span><span>Status</span>
            </div>
            {rows.map(({ p, s }) => <A key={p.id} href={q(p.id)} className={`grid grid-cols-[minmax(180px,1.5fr)_80px_minmax(140px,1.3fr)_90px_130px] items-center gap-3 border-b border-gray-100 px-5 py-3 last:border-b-0 hover:bg-gray-50 ${sel?.p.id === p.id ? "bg-blue-50/60" : ""}`}>
                <span className="flex min-w-0 items-center gap-2.5"><Avatar name={p.name} image={p.image} id={p.id} size={34} />
                  <span className="flex min-w-0 flex-col leading-tight"><span className="truncate text-sm font-semibold">{p.name}</span><span className="truncate text-xs text-gray-500">{p.designation}{p.responsibility ? ` \xB7 ${p.responsibility}` : ""}</span></span>
                </span>
                <span className="text-sm">{s.done} of {s.ts.length}</span>
                <span className="text-xs text-gray-600">
                  <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full" style={{ width: `${s.pct}%`, background: s.status === "Needs attention" ? "#F79009" : "#17B26A" }} /></span>
                  {s.closed} / {s.total} pts · {s.pct}%
                </span>
                <span className="flex h-9 items-end gap-1" role="img" aria-label={s.trend.map((x) => `${x.name}: ${x.v} points`).join(", ")}>
                  {s.trend.map((x, i) => <span key={x.name} title={`${x.name}: ${pts(x.v)}`} className="w-3.5 rounded-t" style={{ height: Math.max(3, Math.round(x.v / maxTrend * 34)), background: i === s.trend.length - 1 ? "#2563EB" : "#B2CCFF" }} />)}
                </span>
                <span className={`justify-self-start rounded-full px-2.5 py-1 text-xs font-semibold ${s.status === "On track" ? "bg-green-50 text-green-800" : s.status === "Needs attention" ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-gray-700"}`}>{s.status}</span>
              </A>)}
            {rows.length === 0 && <p className="p-6 text-center text-sm text-gray-500">No employees yet. Add them in the Admin portal.</p>}
          </div>
        </section>
        <aside className="card flex min-w-0 flex-[1_1_320px] flex-col gap-4 p-5 lg:max-w-[400px]">
          {!sel ? <p className="text-sm text-gray-600">Choose an employee to see their stories and tasks, and to save a review.</p> : <>
              <div className="flex items-center gap-3">
                <Avatar name={sel.p.name} image={sel.p.image} id={sel.p.id} size={44} />
                <div><p className="font-semibold">{sel.p.name}</p><p className="text-xs text-gray-500">{sel.p.designation}{sel.p.responsibility ? ` \xB7 ${sel.p.responsibility}` : ""}</p></div>
                <A href={q()} aria-label="Close" className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500">×</A>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[["Points", `${sel.s.closed}/${sel.s.total}`], ["Tasks", `${sel.s.done}/${sel.s.ts.length}`], ["In review", String(sel.s.review)]].map(([l, v]) => <div key={l} className="rounded-xl bg-gray-50 p-2"><p className="text-lg font-bold">{v}</p><p className="text-xs text-gray-500">{l}</p></div>)}
              </div>
              {[...new Set(sel.s.ts.map((t) => t.storyId))].map((sid) => {
    const st = data.stories.find((x) => x.id === sid) ?? { key: "", title: "" };
    return <div key={sid} className="flex flex-col gap-1.5">
                    <A href={`/stories/${st.key}`} className="text-sm font-semibold hover:text-blue-700"><span className="text-blue-700">{st.key}</span> · {st.title}</A>
                    {sel.s.ts.filter((t) => t.storyId === sid).map((t) => <div key={t.id} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate">{t.title}</span><span className="text-xs text-gray-500">{pts(t.points)}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${PILL[t.status]}`}>{STATUS_NAME[t.status]}</span></div>)}
                  </div>;
  })}
              {sel.s.ts.length === 0 && <p className="text-sm text-gray-500">No tasks in this sprint.</p>}
              <ReviewForm userId={sel.p.id} sprintId={sprint.id} />
              {reviews.length > 0 && <div className="flex flex-col gap-2 border-t border-gray-100 pt-3">
                  <h3 className="eyebrow">Past reviews</h3>
                  {reviews.map((r) => <p key={r.id} className="text-sm"><b>{r.rating}</b> · by {r.by} · {fmtDate(new Date(r.at))}{r.note ? <><br /><span className="text-gray-700">{r.note}</span></> : null}</p>)}
                </div>}
            </>}
        </aside>
      </div>
    </>;
}

function ReviewForm({ userId, sprintId }) {
  const f = useForm((fd) => api("/reviews", { method: "POST", json: { ...formJson(fd), userId, sprintId } }), { reset: true });
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-3 border-t border-gray-100 pt-3">
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-gray-700">Sprint review</legend>
        <div className="flex flex-wrap gap-2">
          {["Excellent", "Good", "Needs improvement"].map((r) => <label key={r} className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-3 text-sm has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50">
              <input type="radio" name="rating" value={r} required className="accent-blue-600" />{r}
            </label>)}
        </div>
      </fieldset>
      <label className="label">Note <span className="hint">Only people who can view performance see this</span><textarea name="note" rows={3} className="input" /></label>
      <FormMsg state={f.state} />
      <div><Submit pending={f.pending}>Save review</Submit></div>
    </form>;
}
