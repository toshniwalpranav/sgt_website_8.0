import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, sprints } from "@/db";
import { requireUser } from "@/lib/session";
import { getCurrentProject, getPeople, getStoriesWithTasks } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { isApprover, isLeader } from "@/lib/rules";
import { PageHead } from "@/components/page-head";
import { NoProject } from "@/components/no-project";
import { BoardGrid } from "./board-grid";
import { BoardFilter } from "./board-filter";

export const metadata = { title: "Sprint board" };

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ person?: string; mine?: string }> }) {
  const sp = await searchParams;
  const me = await requireUser();
  const { project } = await getCurrentProject();
  if (!project) return <NoProject canAdmin={me.canAdmin} />;
  const [sprint] = await db.select().from(sprints).where(and(eq(sprints.projectId, project.id), eq(sprints.state, "active")));
  const people = await getPeople(true);

  if (!sprint) {
    return (
      <>
        <PageHead eyebrow={project.name} title="Sprint board" />
        <div className="card mx-auto max-w-xl p-8 text-center">
          <h2 className="text-lg font-semibold">No sprint is running</h2>
          <p className="mt-1 text-sm text-gray-600">
            {me.canCreate ? "Create a sprint, move stories into it and start it from All stories." : "The board fills up when a manager starts a sprint."}
          </p>
          <Link href="/stories" className="btn-primary mt-4">Go to All stories</Link>
        </div>
      </>
    );
  }

  const focus = me.canCreate ? Number(sp.person) || 0 : sp.mine ? me.id : 0;
  const list = await getStoriesWithTasks({ projectId: project.id, sprintId: sprint.id });
  const visible = list.filter((s) => !focus || s.assignees.includes(focus));
  const assignable = people.filter((p) => p.active && !isLeader(p));

  return (
    <>
      <PageHead eyebrow={`${project.name} · ${sprint.name}${sprint.endDate ? ` · ends ${fmtDate(sprint.endDate)}` : ""}`} title="Sprint board">
        <BoardFilter isManager={me.canCreate} focus={focus} people={assignable.map((p) => ({ id: p.id, name: p.name }))} />
        {me.canCreate && <Link href="/stories/new" className="btn-primary">+ New story</Link>}
      </PageHead>
      {sprint.goal && <p className="-mt-3 mb-4 text-sm text-gray-600"><b className="font-semibold text-gray-800">Goal:</b> {sprint.goal}</p>}
      <p className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
        {me.canCreate
          ? isApprover(me)
            ? "Tasks in In Review wait for your approval: use the decision menu on the card. Only approved tasks can be moved to Closed."
            : "Main stories stay fixed. Only approved tasks can be moved to Closed."
          : "Main stories stay fixed. Drag your tasks to In Review when ready; after a Manager, MD or Main Admin approves, drag them to Closed."}
      </p>
      <BoardGrid
        me={{ id: me.id, designation: me.designation, canCreate: me.canCreate, canPerf: me.canPerf, canAdmin: me.canAdmin }}
        focus={focus}
        people={Object.fromEntries(people.map((p) => [p.id, { name: p.name, image: p.image }]))}
        stories={visible.map((s) => ({
          id: s.id, key: s.key, title: s.title, priority: s.priority, points: s.points, assignees: s.assignees, files: s.files,
          tasks: s.tasks.map((t) => ({
            id: t.id, key: t.key, title: t.title, points: t.points, status: t.status, ownerId: t.ownerId, decision: t.decision,
            decidedBy: t.decidedBy, decisionNote: t.decisionNote, files: t.files, links: t.links,
          })),
        }))}
        emptyText={focus ? (focus === me.id ? "You have no stories in this sprint." : "This person has no stories in this sprint.") : "No stories in this sprint yet."}
      />
    </>
  );
}
