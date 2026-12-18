"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { addComment, createTask, decideTask, deleteTask, moveTask, updateTask } from "@/lib/actions/work";
import { STATUS, STATUS_NAME, canEditTask, isApprover, moveError, type Person } from "@/lib/rules";
import { pts } from "@/lib/format";
import { Avatar } from "@/components/avatar";
import { Attachments, type FileItem, type LinkItem } from "@/components/attachments";
import { FormMsg, Submit } from "@/components/form-bits";

type PMap = Record<number, { name: string; image: string | null }>;
export type TaskView = {
  id: number; key: string; title: string; description: string | null; points: number; status: string; ownerId: number;
  decision: string | null; decidedBy: number | null; decidedAt: string | null; decisionNote: string | null;
  files: FileItem[]; links: LinkItem[]; comments: { id: number; authorId: number; body: string; ago: string }[];
};

const PILL: Record<string, string> = {
  inprogress: "bg-blue-50 text-blue-700 border-blue-200", review: "bg-amber-50 text-amber-800 border-amber-200", done: "bg-green-50 text-green-800 border-green-200",
};

export function PersonSection({ me, storyId, storyKey, owner, assigned, tasks, openTask, people }: {
  me: Person; storyId: number; storyKey: string; owner: { id: number; name: string; image: string | null; designation: string; active: boolean }; assigned: boolean;
  tasks: TaskView[]; openTask: number | null; people: PMap;
}) {
  const canEdit = me.canCreate || owner.id === me.id;
  const [adding, setAdding] = useState(false);
  const c = STATUS.map((s) => tasks.filter((t) => t.status === s).length);
  return (
    <section className={`card overflow-hidden ${owner.id === me.id ? "ring-2 ring-blue-200" : ""}`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-5 py-3">
        <Avatar name={owner.name} image={owner.image} id={owner.id} size={34} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{owner.name}{owner.id === me.id ? " (you)" : ""}{!owner.active ? <span className="ml-2 text-xs font-medium text-red-700">access removed</span> : !assigned ? <span className="ml-2 text-xs font-medium text-gray-500">no longer assigned</span> : null}</p>
          <p className="text-xs text-gray-600">{tasks.length} {tasks.length === 1 ? "task" : "tasks"} · {c[0]} in progress · {c[1]} in review · {c[2]} done</p>
        </div>
        {canEdit && assigned ? (!adding && <button onClick={() => setAdding(true)} className="btn h-9">+ Add task</button>)
          : !canEdit ? <span className="text-xs text-gray-500">View only</span> : null}
      </div>
      <div className="flex flex-col gap-2 p-4">
        {adding && <AddTask storyId={storyId} ownerId={owner.id} onClose={() => setAdding(false)} />}
        {tasks.length === 0 && !adding && <p className="py-2 text-center text-sm text-gray-500">{canEdit ? "No tasks yet. Break the story into small steps with + Add task." : "No tasks yet."}</p>}
        {tasks.map((t) => <TaskRow key={t.id} t={t} me={me} storyId={storyId} storyKey={storyKey} people={people} startOpen={openTask === t.id} />)}
      </div>
    </section>
  );
}

function AddTask({ storyId, ownerId, onClose }: { storyId: number; ownerId: number; onClose: () => void }) {
  const [state, action] = useActionState(createTask, null);
  useEffect(() => { if (state?.ok) onClose(); }, [state, onClose]);
  return (
    <form action={action} className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <input type="hidden" name="storyId" value={storyId} /><input type="hidden" name="ownerId" value={ownerId} />
      <label className="label">Task<input name="title" required autoFocus placeholder="e.g. Add the Google button to the sign-in page" className="input" /></label>
      <label className="label">Details<textarea name="description" rows={3} className="input" /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">Points<select name="points" defaultValue="1" className="input">{[0, 1, 2, 3, 5, 8].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="label">Starts in<select name="status" className="input"><option value="inprogress">In Progress</option><option value="review">In Review (ready to approve)</option></select></label>
      </div>
      <label className="label font-medium">Files <span className="hint">optional, up to 4 MB in total</span><input type="file" name="files" multiple className="text-sm" /></label>
      <label className="label font-medium">Link <span className="hint">optional, e.g. a GitHub pull request</span><input name="links" placeholder="https://" className="input" /></label>
      <FormMsg state={state} />
      <div className="flex gap-2"><Submit pending="Adding…">Add task</Submit><button type="button" onClick={onClose} className="btn">Cancel</button></div>
    </form>
  );
}

function TaskRow({ t, me, storyId, storyKey, people, startOpen }: { t: TaskView; me: Person; storyId: number; storyKey: string; people: PMap; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  const [editState, editAction] = useActionState(updateTask, null);
  const editable = canEditTask(me, t);
  const approved = t.decision === "approved";
  const canDecide = t.status === "review" && !approved && isApprover(me);
  const by = t.decidedBy ? people[t.decidedBy]?.name ?? "a manager" : "";
  useEffect(() => { if (startOpen) document.getElementById(`task-${t.id}`)?.scrollIntoView({ block: "center" }); }, [startOpen, t.id]);
  useEffect(() => { if (editState?.ok) setEditing(false); }, [editState]);

  function move(to: string) {
    const err = moveError(me, t, to, people[t.ownerId]?.name);
    if (err) return setMsg(err);
    setMsg("");
    start(async () => { const r = await moveTask(t.id, to); if (r.error) setMsg(r.error); });
  }
  function decide(d: "approve" | "changes") {
    start(async () => { const r = await decideTask(t.id, d, note); if (r.error) setMsg(r.error); setAsking(false); setNote(""); });
  }

  return (
    <div id={`task-${t.id}`} className={`rounded-xl border bg-white px-3 py-2.5 ${open ? "border-blue-300" : "border-gray-200"} ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className={`min-w-[160px] flex-1 text-left text-sm font-medium ${t.status === "done" ? "text-gray-500 line-through" : ""}`}>
          <span className="mr-2 text-xs font-semibold text-gray-400">{t.key}</span>{t.title}
        </button>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium">{pts(t.points)}</span>
        {editable ? (
          <select value={t.status} onChange={(e) => move(e.target.value)} aria-label={`Status of ${t.key}`} className={`h-8 rounded-full border px-2.5 text-xs font-semibold ${PILL[t.status]}`}>
            {STATUS.map((s) => <option key={s} value={s}>{STATUS_NAME[s]}</option>)}
          </select>
        ) : <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${PILL[t.status]}`}>{STATUS_NAME[t.status]}</span>}
        <button onClick={() => setOpen(!open)} aria-label={open ? "Hide details" : "Show details"} className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100">{open ? "▲" : "▼"}</button>
      </div>
      {msg && <p role="alert" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{msg}</p>}

      {(t.status === "review" || (t.status === "done" && approved) || (t.status === "inprogress" && t.decision === "changes")) && (
        <div className={`mt-2 flex flex-col gap-1.5 rounded-lg px-3 py-2 text-sm ${approved ? "bg-green-50 text-green-900" : t.decision === "changes" ? "bg-red-50 text-red-900" : canDecide ? "bg-blue-50 text-blue-900" : "bg-amber-50 text-amber-900"}`}>
          {approved && <span><b>Approved by {by}</b> · {t.decidedAt}{t.status === "review" ? " · can be moved to Closed" : ""}</span>}
          {t.status === "inprogress" && t.decision === "changes" && <span><b>Changes requested by {by}</b> · {t.decidedAt}{t.decisionNote ? ` · “${t.decisionNote}”` : ""}</span>}
          {t.status === "review" && !approved && !canDecide && <span><b>Waiting for approval</b> from a Manager, MD or Main Admin</span>}
          {canDecide && !asking && (
            <label className="flex flex-wrap items-center gap-2 font-semibold">Review decision
              <select value="" onChange={(e) => (e.target.value === "approve" ? decide("approve") : e.target.value === "changes" ? setAsking(true) : null)} className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-sm font-normal">
                <option value="">Choose…</option><option value="approve">Approve</option><option value="changes">Request changes</option>
              </select>
            </label>
          )}
          {canDecide && asking && (
            <div className="flex flex-wrap gap-2">
              <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change?" className="input h-9 min-w-[200px] flex-1" />
              <button onClick={() => decide("changes")} className="btn-primary h-9">Send back</button>
              <button onClick={() => setAsking(false)} className="btn h-9">Cancel</button>
            </div>
          )}
        </div>
      )}

      {open && (
        <div className="mt-3 flex flex-col gap-4 border-t border-gray-100 pt-3">
          {editing ? (
            <form action={editAction} className="flex flex-col gap-2">
              <input type="hidden" name="taskId" value={t.id} />
              <label className="label">Task<input name="title" defaultValue={t.title} required className="input" /></label>
              <label className="label">Details<textarea name="description" rows={3} defaultValue={t.description ?? ""} className="input" /></label>
              <label className="label w-32">Points<input name="points" type="number" min={0} max={100} defaultValue={t.points} className="input" /></label>
              <FormMsg state={editState} />
              <div className="flex gap-2"><Submit className="btn-primary h-9">Save</Submit><button type="button" onClick={() => setEditing(false)} className="btn h-9">Cancel</button></div>
            </form>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="whitespace-pre-line text-sm text-gray-800">{t.description || "No details."}</p>
              {editable && (
                <div className="flex gap-3 text-sm">
                  <button onClick={() => setEditing(true)} className="font-semibold text-blue-700">Edit task</button>
                  {(t.status !== "done" || isApprover(me)) && (
                    <form action={deleteTask}><input type="hidden" name="taskId" value={t.id} /><button className="font-semibold text-gray-500 hover:text-red-700">Delete</button></form>
                  )}
                </div>
              )}
            </div>
          )}
          <div><h4 className="eyebrow mb-2">Files and links</h4>
            <Attachments storyId={storyId} taskId={t.id} files={t.files} links={t.links} canEdit={editable} emptyText="No files or links yet." />
          </div>
          <div className="flex flex-col gap-2"><h4 className="eyebrow">Comments</h4>
            {t.comments.map((c) => (
              <div key={c.id} className="flex gap-2">
                <Avatar name={people[c.authorId]?.name} image={people[c.authorId]?.image} id={c.authorId} size={24} />
                <p className="text-sm"><b className="font-semibold">{people[c.authorId]?.name}</b> <span className="text-xs text-gray-500">{c.ago}</span><br /><span className="whitespace-pre-line text-gray-800">{c.body}</span></p>
              </div>
            ))}
            <form action={addComment} className="flex gap-2">
              <input type="hidden" name="storyId" value={storyId} /><input type="hidden" name="taskId" value={t.id} />
              <input name="body" required placeholder={`Comment on ${t.key}…`} aria-label={`Comment on ${t.key}`} className="input h-10" />
              <Submit className="btn h-10" pending="…">Send</Submit>
            </form>
          </div>
          <p className="text-xs text-gray-400">Story {storyKey}</p>
        </div>
      )}
    </div>
  );
}
