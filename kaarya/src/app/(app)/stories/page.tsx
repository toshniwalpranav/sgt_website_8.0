import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getCurrentProject, getPeople, getSprints, getStoriesWithTasks, type StoryWithTasks } from "@/lib/data";
import { fmtDate, pts } from "@/lib/format";
import { startSprint, completeSprint } from "@/lib/actions/sprints";
import { setStorySprint } from "@/lib/actions/work";
import { PageHead } from "@/components/page-head";
import { NoProject } from "@/components/no-project";
import { Avatar } from "@/components/avatar";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { SprintForm } from "./sprint-form";

export const metadata = { title: "All stories" };

export default async function StoriesPage() {
  const me = await requireUser();
  const { project } = await getCurrentProject();
  if (!project) return <NoProject canAdmin={me.canAdmin} />;
  const [all, list, people] = await Promise.all([getSprints(project.id), getStoriesWithTasks({ projectId: project.id }), getPeople(true)]);
  const pmap = Object.fromEntries(people.map((p) => [p.id, p]));
  const open = all.filter((s) => s.state !== "completed");
  const active = open.find((s) => s.state === "active");
  const planned = open.filter((s) => s.state === "planned");
  const done = all.filter((s) => s.state === "completed").reverse();

  const Row = ({ s }: { s: StoryWithTasks }) => {
    const total = s.tasks.reduce((a, t) => a + t.points, 0);
    const closed = s.tasks.filter((t) => t.status === "done");
    const pct = total ? Math.round((closed.reduce((a, t) => a + t.points, 0) / total) * 100) : 0;
    return (
      <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-100 px-4 py-3 last:border-b-0">
        <Link href={`/stories/${s.key}`} className="flex min-w-[240px] flex-1 flex-col gap-0.5">
          <span className="text-xs font-semibold text-blue-700">{s.key} <span className="font-medium text-gray-500">· {s.priority}</span></span>
          <span className="text-[15px] font-semibold hover:text-blue-700">{s.title}</span>
        </Link>
        <span className="w-36 text-xs text-gray-600">
          <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} /></span>
          {s.tasks.length ? `${closed.length} of ${s.tasks.length} tasks done` : "No tasks yet"}
        </span>
        <span className="w-14 text-sm text-gray-700">{s.points != null ? pts(s.points) : "—"}</span>
        <span className="flex w-24 pl-1.5">{s.assignees.map((a, i) => <Avatar key={a} name={pmap[a]?.name} image={pmap[a]?.image} id={a} size={26} ring={i > 0} />)}</span>
        {me.canCreate && (
          <form action={setStorySprint}>
            <input type="hidden" name="storyId" value={s.id} />
            <AutoSubmitSelect name="sprintId" defaultValue={s.sprintId ?? ""} aria-label={`Sprint for ${s.key}`} className="input h-9 w-40 text-sm">
              <option value="">Backlog</option>
              {open.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}{sp.state === "active" ? " (running)" : ""}</option>)}
            </AutoSubmitSelect>
          </form>
        )}
      </li>
    );
  };

  const Section = ({ title, sub, items, actions }: { title: string; sub?: string; items: StoryWithTasks[]; actions?: React.ReactNode }) => (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
        <div>
          <h2 className="font-semibold">{title} <span className="font-normal text-gray-500">· {items.length} {items.length === 1 ? "story" : "stories"}</span></h2>
          {sub && <p className="text-sm text-gray-600">{sub}</p>}
        </div>
        {actions}
      </div>
      {items.length ? <ul>{items.map((s) => <Row key={s.id} s={s} />)}</ul> : <p className="px-4 py-6 text-center text-sm text-gray-500">No stories here.</p>}
    </section>
  );

  const dates = (a: string | null, b: string | null) => (a || b ? `${fmtDate(a)} – ${fmtDate(b)}` : undefined);

  return (
    <>
      <PageHead eyebrow={project.name} title="All stories">
        {me.canCreate && <Link href="/stories/new" className="btn-primary">+ New story</Link>}
      </PageHead>
      <div className="flex flex-col gap-5">
        {active && (
          <Section title={`${active.name} · running`} sub={[active.goal, dates(active.startDate, active.endDate)].filter(Boolean).join(" · ")}
            items={list.filter((s) => s.sprintId === active.id)}
            actions={me.canCreate && (
              <form action={completeSprint} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="sprintId" value={active.id} />
                <label className="flex items-center gap-2 text-sm text-gray-600">Unfinished stories go to
                  <select name="moveTo" className="input h-9 w-40 text-sm">
                    <option value="">Backlog</option>
                    {planned.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <button className="btn h-9">Complete sprint</button>
              </form>
            )} />
        )}
        {planned.map((sp) => (
          <Section key={sp.id} title={`${sp.name} · planned`} sub={[sp.goal, dates(sp.startDate, sp.endDate)].filter(Boolean).join(" · ")}
            items={list.filter((s) => s.sprintId === sp.id)}
            actions={me.canCreate && (active
              ? <span className="text-xs text-gray-500">Complete {active.name} before starting this one.</span>
              : <form action={startSprint}><input type="hidden" name="sprintId" value={sp.id} /><button className="btn-primary h-9">Start sprint</button></form>)} />
        ))}
        <Section title="Backlog" sub="Stories not in a sprint yet" items={list.filter((s) => !s.sprintId)} />
        {me.canCreate && <SprintForm projectId={project.id} />}
        {done.length > 0 && (
          <section className="card p-4">
            <h2 className="font-semibold">Completed sprints</h2>
            <ul className="mt-2 flex flex-col gap-1 text-sm text-gray-600">
              {done.map((sp) => <li key={sp.id}>{sp.name}{dates(sp.startDate, sp.endDate) ? ` · ${dates(sp.startDate, sp.endDate)}` : ""} · {list.filter((s) => s.sprintId === sp.id).length} stories</li>)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
