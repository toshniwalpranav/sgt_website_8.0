import { A, go } from "../router.jsx";
import { Attachments, Avatar, Submit } from "../ui.jsx";
import { useState } from "react";
import { api, refreshAll, useData } from "../api.js";
import { Loading } from "../ui.jsx";
import { fmtDate, fmtDateTime, pts, timeAgo } from "../format.js";
import { StoryEdit, DeleteStory } from "./StoryEdit.jsx";
import { PersonSection } from "./PersonSection.jsx";

export default function StoryPage({ me, storyKey, query: sp }) {
  const { data: d, error } = useData(`/stories/${encodeURIComponent(storyKey)}`);
  const [msg, setMsg] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  if (error && !d) return <div className="card mx-auto mt-10 max-w-lg p-8 text-center"><h1 className="text-lg font-semibold">{error}</h1><A href="/stories" className="btn mt-4">All stories</A></div>;
  if (!d) return <Loading />;
  const pmap = d.people;
  const act = async (fn) => { setMsg(""); try { await fn(); refreshAll(); } catch (e) { setMsg(e.message); } };
  const send = async (e) => { e.preventDefault(); setSending(true); await act(() => api("/comments", { method: "POST", json: { storyId: s.id, body } }).then(() => setBody(""))); setSending(false); };
  const { story: s } = d;
  const total = d.tasks.reduce((a, t) => a + t.points, 0);
  const donePts = d.tasks.filter((t) => t.status === "done").reduce((a, t) => a + t.points, 0);
  const pct = total ? Math.round(donePts / total * 100) : 0;
  const isBoss = me.canCreate;
  const openTask = Number(sp.task) || null;
  const meLite = { id: me.id, designation: me.designation, canCreate: me.canCreate, canPerf: me.canPerf, canAdmin: me.canAdmin };
  const chips = isBoss ? [...Object.entries(pmap).filter(([, p]) => p.active && !p.leader).map(([id]) => Number(id)), ...d.assignees].filter((v, i, a) => a.indexOf(v) === i) : d.assignees;
  return <div className="mx-auto flex max-w-[1240px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-gray-500">
            <A href="/stories" className="hover:underline">{d.project.name}</A> · <span className="font-semibold text-blue-700">{s.key}</span> · {d.team ? `${d.team.name} \xB7 ` : ""}{d.sprint ? d.sprint.name : "Backlog"}{d.milestone ? ` \xB7 \u25C6 ${d.milestone.name}` : ""}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">{s.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <A href="/board" className="btn">Back to board</A>
          {isBoss && !sp.edit && <A href={`/stories/${s.key}?edit=1`} className="btn-primary">Edit story</A>}
        </div>
      </div>
      {msg && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{msg}</p>}
      {sp.created && <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">Story created. The people you assigned have been notified and can now add their tasks.</p>}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_620px] flex-col gap-5">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-[#F5F8FF] px-5 py-3">
              <span className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                Main story · set by {pmap[s.createdBy]?.name ?? "a manager"}
              </span>
              <span className="text-xs text-blue-900">{isBoss ? "You can edit this section" : "View and download only"}</span>
            </div>
            <div className="flex flex-col gap-4 p-5">
              {sp.edit && isBoss ? <StoryEdit story={{ id: s.id, key: s.key, title: s.title, statement: s.statement, description: s.description, points: s.points, priority: s.priority, dueDate: s.dueDate }} /> : <>
                  {s.statement && <p className="rounded-[10px] border-l-4 border-blue-600 bg-blue-50 px-4 py-3 text-[15px] leading-relaxed">{s.statement}</p>}
                  <div>
                    <h2 className="eyebrow mb-1.5">Description</h2>
                    <p className="whitespace-pre-line text-[15px] leading-relaxed text-gray-800">{s.description || "No description."}</p>
                  </div>
                </>}
              <div>
                <h2 className="eyebrow mb-2">Documents and links</h2>
                <Attachments
    storyId={s.id}
    canEdit={isBoss}
    emptyText="No documents yet."
    files={d.files.map((f) => ({ id: f.id, name: f.name, size: f.size }))}
    links={d.links.map((l) => ({ id: l.id, url: l.url }))}
  />
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Team tasks</h2>
                <p className="text-sm text-gray-600">Each person adds and updates their own tasks. {isBoss ? "As a manager you can edit every section." : "You can edit only your own section."}</p>
              </div>
              <span className="text-sm text-gray-600">{d.tasks.filter((t) => t.status === "done").length} of {d.tasks.length} tasks done · {pct}%</span>
            </div>
            {[...d.assignees, ...d.tasks.map((t) => t.ownerId)].filter((v, i, a) => a.indexOf(v) === i).map((uid) => <PersonSection
    key={uid}
    me={meLite}
    storyId={s.id}
    storyKey={s.key}
    owner={{ id: uid, ...pmap[uid] }}
    assigned={d.assignees.includes(uid)}
    openTask={openTask}
    people={pmap}
    reviewers={d.reviewers}
    tasks={d.tasks.filter((t) => t.ownerId === uid).map((t) => ({
      id: t.id,
      key: t.key,
      title: t.title,
      description: t.description,
      points: t.points,
      status: t.status,
      ownerId: t.ownerId,
      decision: t.decision,
      decidedBy: t.decidedBy,
      decidedAt: t.decidedAt ? fmtDateTime(new Date(t.decidedAt)) : null,
      decisionNote: t.decisionNote,
      reviewerId: t.reviewerId,
      changeRounds: t.changeRounds,
      files: t.files.map((f) => ({ id: f.id, name: f.name, size: f.size })),
      links: t.links.map((l) => ({ id: l.id, url: l.url })),
      comments: t.comments.map((c) => ({ id: c.id, authorId: c.authorId, body: c.body, ago: timeAgo(new Date(c.createdAt)) }))
    }))}
  />)}
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5 lg:max-w-[360px]">
          <section className="card flex flex-col gap-3 p-5">
            <h2 className="eyebrow">Details</h2>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
              <div><dt className="text-xs text-gray-500">Story points</dt><dd className="font-semibold">{s.points != null ? pts(s.points) : "\u2014"}</dd></div>
              <div><dt className="text-xs text-gray-500">Priority</dt><dd className="font-semibold">{s.priority}</dd></div>
              <div><dt className="text-xs text-gray-500">Due date</dt><dd className="font-semibold">{fmtDate(s.dueDate)}</dd></div>
              <div><dt className="text-xs text-gray-500">Sprint</dt><dd className="font-semibold">{d.sprint?.name ?? "Backlog"}</dd></div>
              <div><dt className="text-xs text-gray-500">Team</dt><dd className="font-semibold">{d.team?.name ?? "\u2014"}</dd></div>
              <div><dt className="text-xs text-gray-500">Milestone</dt><dd>{isBoss ? <select value={s.milestoneId ?? ""} aria-label="Milestone" onChange={async (e) => { await api(`/stories/${s.id}`, { method: "PATCH", json: { milestoneId: e.target.value } }); refreshAll(); }} className="w-full rounded-lg border border-gray-200 bg-white px-1.5 py-1 text-sm font-semibold">
                <option value="">None</option>{d.milestones.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select> : <span className="font-semibold">{d.milestone?.name ?? "\u2014"}</span>}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-gray-500">Progress</dt>
                <dd className="mt-1"><span className="block h-2 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? "#17B26A" : "#2563EB" }} /></span>
                  <span className="text-xs text-gray-600">{donePts} of {total} task points closed</span></dd></div>
            </dl>
          </section>

          <section className="card flex flex-col gap-3 p-5">
            <h2 className="eyebrow">Assigned to</h2>
            {isBoss && <p className="-mt-1 text-xs text-gray-500">Tap a name to add or remove them. A story keeps at least one person.</p>}
            <div className="flex flex-wrap gap-2">
              {chips.map((uid) => {
    const on = d.assignees.includes(uid);
    const chip = <span className={`inline-flex h-9 items-center gap-2 rounded-full pl-1.5 pr-3 text-[13px] font-medium ${on ? "border border-blue-300 bg-blue-50 text-gray-900" : "border border-dashed border-gray-300 bg-white text-gray-500"}`}>
                    <Avatar name={pmap[uid]?.name} image={pmap[uid]?.image} id={uid} size={24} />{pmap[uid]?.name}{on && isBoss ? " \u2713" : ""}
                  </span>;
    return isBoss ? <button key={uid} type="button" onClick={() => act(() => api(`/stories/${s.id}/assignees/${uid}`, { method: "POST" }))} aria-pressed={on} title={on ? `Remove ${pmap[uid]?.name}` : `Assign ${pmap[uid]?.name}`}>{chip}</button> : <span key={uid}>{chip}</span>;
  })}
            </div>
          </section>

          <section className="card flex flex-col gap-3 p-5">
            <h2 className="eyebrow">Discussion</h2>
            {d.comments.length === 0 && <p className="text-sm text-gray-500">No messages yet. Ask a question or share an update.</p>}
            {d.comments.map((c) => <div key={c.id} className="flex gap-2.5">
                <Avatar name={pmap[c.authorId]?.name} image={pmap[c.authorId]?.image} id={c.authorId} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><b className="font-semibold">{pmap[c.authorId]?.name}</b> <span className="text-xs text-gray-500">{timeAgo(new Date(c.createdAt))}</span></p>
                  <p className="whitespace-pre-line break-words text-sm text-gray-800">{c.body}</p>
                  {(c.authorId === me.id || me.canAdmin) && <button type="button" onClick={() => act(() => api(`/comments/${c.id}`, { method: "DELETE" }))} className="text-xs font-medium text-gray-500 hover:text-red-700">Delete</button>}
                </div>
              </div>)}
            <form onSubmit={send} className="flex flex-col gap-2">
              <textarea name="body" rows={2} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message… use @Name to mention someone" aria-label="Message" className="input" />
              <Submit className="btn-primary h-9 self-start" pending={sending} pendingText="Sending…">Send</Submit>
            </form>
          </section>

          <section className="card flex flex-col gap-2 p-5">
            <h2 className="eyebrow">Activity</h2>
            {d.activity.map((a) => <p key={a.id} className="text-sm text-gray-700"><b className="font-semibold">{pmap[a.actorId]?.name}</b> {a.text} <span className="text-xs text-gray-500">· {timeAgo(new Date(a.createdAt))}</span></p>)}
          </section>
          {isBoss && <DeleteStory storyId={s.id} storyKey={s.key} />}
        </aside>
      </div>
    </div>;
}
