import { Attachments, Avatar, FormMsg, Submit } from "../ui.jsx";
import { useEffect, useState } from "react";
import { api, formJson, refreshAll, useForm } from "../api.js";
import { STATUS, STATUS_NAME, canEditTask, canReview, isApprover, moveError } from "../rules.js";
import { pts } from "../format.js";
const PILL = {
  inprogress: "bg-blue-50 text-blue-700 border-blue-200",
  review: "bg-amber-50 text-amber-800 border-amber-200",
  done: "bg-green-50 text-green-800 border-green-200"
};
export function PersonSection({ me, storyId, storyKey, owner, assigned, tasks, openTask, people, reviewers = [] }) {
  const canEdit = me.canCreate || owner.id === me.id;
  const [adding, setAdding] = useState(false);
  const c = STATUS.map((s) => tasks.filter((t) => t.status === s).length);
  return <section className={`card overflow-hidden ${owner.id === me.id ? "ring-2 ring-blue-200" : ""}`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-5 py-3">
        <Avatar name={owner.name} image={owner.image} id={owner.id} size={34} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{owner.name}{owner.id === me.id ? " (you)" : ""}{!owner.active ? <span className="ml-2 text-xs font-medium text-red-700">access removed</span> : !assigned ? <span className="ml-2 text-xs font-medium text-gray-500">no longer assigned</span> : null}</p>
          <p className="text-xs text-gray-600">{tasks.length} {tasks.length === 1 ? "task" : "tasks"} · {c[0]} in progress · {c[1]} in review · {c[2]} done</p>
        </div>
        {canEdit && assigned ? !adding && <button onClick={() => setAdding(true)} className="btn h-9">+ Add task</button> : !canEdit ? <span className="text-xs text-gray-500">View only</span> : null}
      </div>
      <div className="flex flex-col gap-2 p-4">
        {adding && <AddTask storyId={storyId} ownerId={owner.id} onClose={() => setAdding(false)} />}
        {tasks.length === 0 && !adding && <p className="py-2 text-center text-sm text-gray-500">{canEdit ? "No tasks yet. Break the story into small steps with + Add task." : "No tasks yet."}</p>}
        {tasks.map((t) => <TaskRow key={t.id} t={t} me={me} storyId={storyId} storyKey={storyKey} people={people} reviewers={reviewers} startOpen={openTask === t.id} />)}
      </div>
    </section>;
}
function AddTask({ storyId, ownerId, onClose }) {
  const f = useForm((fd) => api("/tasks", { method: "POST", form: fd }), { onDone: () => onClose() });
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <input type="hidden" name="storyId" value={storyId} /><input type="hidden" name="ownerId" value={ownerId} />
      <label className="label">Task<input name="title" required autoFocus placeholder="e.g. Add the Google button to the sign-in page" className="input" /></label>
      <label className="label">Details<textarea name="description" rows={3} className="input" /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="label">Points<select name="points" defaultValue="1" className="input">{[0, 1, 2, 3, 5, 8].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="label">Starts in<select name="status" className="input"><option value="inprogress">In Progress</option><option value="review">In Review (ready to approve)</option></select></label>
      </div>
      <label className="label font-medium">Files <span className="hint">optional, up to 4 MB in total</span><input type="file" name="files" multiple className="text-sm" /></label>
      <label className="label font-medium">Link <span className="hint">optional, e.g. a GitHub pull request</span><input name="links" placeholder="https://" className="input" /></label>
      <FormMsg state={f.state} />
      <div className="flex gap-2"><Submit pending={f.pending} pendingText="Adding…">Add task</Submit><button type="button" onClick={onClose} className="btn">Cancel</button></div>
    </form>;
}
function TaskRow({ t, me, storyId, storyKey, people, reviewers, startOpen }) {
  const [open, setOpen] = useState(startOpen);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [comment, setComment] = useState("");
  const start = async (fn) => { setPending(true); try { await fn(); refreshAll(); } catch (e) { setMsg(e.message); } finally { setPending(false); } };
  const edit = useForm((fd) => api(`/tasks/${t.id}`, { method: "PATCH", json: formJson(fd) }), { onDone: () => setEditing(false) });
  const editable = canEditTask(me, t);
  const approved = t.decision === "approved";
  const canDecide = t.status === "review" && !approved && canReview(me, t);
  const canPickReviewer = (editable || isApprover(me)) && t.status !== "done" && !approved;
  const by = t.decidedBy ? people[t.decidedBy]?.name ?? "a manager" : "";
  useEffect(() => {
    if (startOpen) document.getElementById(`task-${t.id}`)?.scrollIntoView({ block: "center" });
  }, [startOpen, t.id]);
  function move(to) {
    const err = moveError(me, t, to, people[t.ownerId]?.name);
    if (err) return setMsg(err);
    setMsg("");
    start(() => api(`/tasks/${t.id}/move`, { method: "POST", json: { to } }));
  }
  function decide(d) {
    start(() => api(`/tasks/${t.id}/decide`, { method: "POST", json: { decision: d, note } }));
    setAsking(false);
    setNote("");
  }
  return <div id={`task-${t.id}`} className={`rounded-xl border bg-white px-3 py-2.5 ${open ? "border-blue-300" : "border-gray-200"} ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className={`min-w-[160px] flex-1 text-left text-sm font-medium ${t.status === "done" ? "text-gray-500 line-through" : ""}`}>
          <span className="mr-2 text-xs font-semibold text-gray-400">{t.key}</span>{t.title}
        </button>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium">{pts(t.points)}</span>
        {editable ? <select value={t.status} onChange={(e) => move(e.target.value)} aria-label={`Status of ${t.key}`} className={`h-8 rounded-full border px-2.5 text-xs font-semibold ${PILL[t.status]}`}>
            {STATUS.map((s) => <option key={s} value={s}>{STATUS_NAME[s]}</option>)}
          </select> : <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${PILL[t.status]}`}>{STATUS_NAME[t.status]}</span>}
        <button onClick={() => setOpen(!open)} aria-label={open ? "Hide details" : "Show details"} className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100">{open ? "\u25B2" : "\u25BC"}</button>
      </div>
      {msg && <p role="alert" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{msg}</p>}

      {(t.status === "review" || t.status === "done" && approved || t.status === "inprogress" && t.decision === "changes") && <div className={`mt-2 flex flex-col gap-1.5 rounded-lg px-3 py-2 text-sm ${approved ? "bg-green-50 text-green-900" : t.decision === "changes" ? "bg-red-50 text-red-900" : canDecide ? "bg-blue-50 text-blue-900" : "bg-amber-50 text-amber-900"}`}>
          {approved && <span><b>Approved by {by}</b> · {t.decidedAt}{t.status === "review" ? " \xB7 can be moved to Closed" : ""}</span>}
          {t.status === "inprogress" && t.decision === "changes" && <span><b>Changes requested by {by}</b> · {t.decidedAt}{t.decisionNote ? ` \xB7 \u201C${t.decisionNote}\u201D` : ""}</span>}
          {t.status === "review" && !approved && !canDecide && <span><b>Waiting for review</b> {t.reviewerId ? `by ${people[t.reviewerId]?.name}` : "from a Manager, MD or Main Admin"}</span>}
          {canDecide && !asking && <label className="flex flex-wrap items-center gap-2 font-semibold">Review decision
              <select value="" onChange={(e) => e.target.value === "approve" ? decide("approve") : e.target.value === "changes" ? setAsking(true) : null} className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-sm font-normal">
                <option value="">Choose…</option><option value="approve">Approve</option><option value="changes">Request changes</option>
              </select>
            </label>}
          {canDecide && asking && <div className="flex flex-wrap gap-2">
              <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change?" className="input h-9 min-w-[200px] flex-1" />
              <button onClick={() => decide("changes")} className="btn-primary h-9">Send back</button>
              <button onClick={() => setAsking(false)} className="btn h-9">Cancel</button>
            </div>}
        </div>}

      {(canPickReviewer || t.reviewerId) && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
          <span className="font-semibold">Reviewer</span>
          {canPickReviewer ? <select value={t.reviewerId ?? ""} onChange={(e) => start(() => api(`/tasks/${t.id}/reviewer`, { method: "POST", json: { reviewerId: e.target.value } }))} aria-label={`Reviewer for ${t.key}`} className="h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs">
              <option value="">Any Manager, MD or Main Admin</option>
              {reviewers.filter((r) => r.id !== t.ownerId).map((r) => <option key={r.id} value={r.id}>{r.name} · {r.designation}</option>)}
            </select> : <span>{people[t.reviewerId]?.name}</span>}
          {t.changeRounds > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 font-medium text-red-800">{t.changeRounds} {t.changeRounds === 1 ? "round" : "rounds"} of changes</span>}
        </div>}
      {open && <div className="mt-3 flex flex-col gap-4 border-t border-gray-100 pt-3">
          {editing ? <form onSubmit={edit.onSubmit} className="flex flex-col gap-2">
              <label className="label">Task<input name="title" defaultValue={t.title} required className="input" /></label>
              <label className="label">Details<textarea name="description" rows={3} defaultValue={t.description ?? ""} className="input" /></label>
              <label className="label w-32">Points<input name="points" type="number" min={0} max={100} defaultValue={t.points} className="input" /></label>
              <FormMsg state={edit.state} />
              <div className="flex gap-2"><Submit pending={edit.pending} className="btn-primary h-9">Save</Submit><button type="button" onClick={() => setEditing(false)} className="btn h-9">Cancel</button></div>
            </form> : <div className="flex flex-col gap-2">
              <p className="whitespace-pre-line text-sm text-gray-800">{t.description || "No details."}</p>
              {editable && <div className="flex gap-3 text-sm">
                  <button onClick={() => setEditing(true)} className="font-semibold text-blue-700">Edit task</button>
                  {(t.status !== "done" || isApprover(me)) && <button type="button" onClick={() => start(() => api(`/tasks/${t.id}`, { method: "DELETE" }))} className="font-semibold text-gray-500 hover:text-red-700">Delete</button>}
                </div>}
            </div>}
          <div><h4 className="eyebrow mb-2">Files and links</h4>
            <Attachments storyId={storyId} taskId={t.id} files={t.files} links={t.links} canEdit={editable} emptyText="No files or links yet." />
          </div>
          <div className="flex flex-col gap-2"><h4 className="eyebrow">Comments</h4>
            {t.comments.map((c) => <div key={c.id} className="flex gap-2">
                <Avatar name={people[c.authorId]?.name} image={people[c.authorId]?.image} id={c.authorId} size={24} />
                <p className="text-sm"><b className="font-semibold">{people[c.authorId]?.name}</b> <span className="text-xs text-gray-500">{c.ago}</span><br /><span className="whitespace-pre-line text-gray-800">{c.body}</span></p>
              </div>)}
            <form onSubmit={(e) => { e.preventDefault(); start(() => api("/comments", { method: "POST", json: { storyId, taskId: t.id, body: comment } }).then(() => setComment(""))); }} className="flex gap-2">
              <input name="body" required value={comment} onChange={(e) => setComment(e.target.value)} placeholder={`Comment on ${t.key}\u2026`} aria-label={`Comment on ${t.key}`} className="input h-10" />
              <Submit className="btn h-10" pending={pending} pendingText="…">Send</Submit>
            </form>
          </div>
          <p className="text-xs text-gray-400">Story {storyKey}</p>
        </div>}
    </div>;
}
