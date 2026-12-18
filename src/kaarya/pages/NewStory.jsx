import { A, go } from "../router.jsx";
import { Avatar, FormMsg, Submit } from "../ui.jsx";
import { useRef, useState } from "react";
import { api, refreshAll, useData } from "../api.js";
import { Loading, NoProject, Denied } from "../ui.jsx";
import { MAX_FILE, PRIORITIES } from "../rules.js";
import { fmtSize, isUrl, linkLabel } from "../format.js";
export default function NewStory({ me }) {
  const { data } = useData(me.canCreate ? "/stories/new" : null, { poll: false });
  if (!me.canCreate) return <Denied what="creating stories" />;
  if (!data) return <Loading />;
  if (!data.project) return <NoProject canAdmin={me.canAdmin} />;
  return <StoryForm {...data} />;
}

function StoryForm({ project, people, teams = [], milestones = [], teamId = 0 }) {
  const [team, setTeam] = useState(teamId || teams[0]?.id || 0);
  const tm = teams.find((t) => t.id === Number(team));
  const sprints = tm?.sprints ?? [];
  const shown = tm ? [...people.filter((p) => tm.members.includes(p.id)), ...people.filter((p) => !tm.members.includes(p.id))] : people;
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPending(true);
    try {
      const r = await api("/stories", { method: "POST", form: fd });
      refreshAll();
      go(`/stories/${r.key}?created=1`);
    } catch (err) {
      setState({ error: err.message });
      window.scrollTo(0, 0);
    } finally {
      setPending(false);
    }
  }
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("");
  const [goal, setGoal] = useState("");
  const [benefit, setBenefit] = useState("");
  const [who, setWho] = useState([]);
  const [fileList, setFileList] = useState([]);
  const [linkList, setLinkList] = useState([]);
  const [link, setLink] = useState("");
  const [linkErr, setLinkErr] = useState("");
  const [drag, setDrag] = useState(false);
  const fileInput = useRef(null);
  const statement = role || goal || benefit ? `As a ${role || "\u2026"}, I want ${goal || "\u2026"} so that ${benefit || "\u2026"}.` : "";
  const left = 3 - [title.trim(), role.trim() && goal.trim() && benefit.trim(), who.length].filter(Boolean).length;
  const tooBig = fileList.filter((f) => f.size > MAX_FILE);
  const total = fileList.reduce((a, f) => a + f.size, 0);
  function setFiles(list) {
    setFileList(list);
    const dt = new DataTransfer();
    list.forEach((f) => dt.items.add(f));
    if (fileInput.current) fileInput.current.files = dt.files;
  }
  function addLink() {
    const u = link.trim();
    if (!isUrl(u)) return setLinkErr("Paste a full link starting with https://");
    setLinkList([...linkList, u]);
    setLink("");
    setLinkErr("");
  }
  return <form onSubmit={submit} className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <input type="hidden" name="projectId" value={project.id} />
      {linkList.map((u) => <input key={u} type="hidden" name="links" value={u} />)}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-gray-500"><A href="/stories" className="hover:underline">{project.name}</A> · will be {project.key}-{project.next}</p>
          <h1 className="text-2xl font-bold tracking-tight">New story</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-medium ${left ? "text-gray-500" : "text-green-700"}`}>{left ? `${left} required ${left === 1 ? "field" : "fields"} left` : "Ready to create"}</span>
          <A href="/stories" className="btn">Cancel</A>
          <Submit pending={pending} pendingText="Creating…">Create story</Submit>
        </div>
      </div>
      <FormMsg state={state} />

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-5">
          <section className="card flex flex-col gap-4 p-5">
            <h2 className="eyebrow">1 · The story</h2>
            <label className="label">Title <span className="hint">A short name the team will recognise</span>
              <input name="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sign in with Google" className="input text-base" />
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-gray-700">Story statement</span>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="label font-medium">As a…<input name="role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="team member" className="input" /></label>
                <label className="label font-medium">I want…<input name="goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="to sign in with Google" className="input" /></label>
                <label className="label font-medium">so that…<input name="benefit" value={benefit} onChange={(e) => setBenefit(e.target.value)} placeholder="I don't need another password" className="input" /></label>
              </div>
              <p className={`rounded-[10px] border-l-4 px-3 py-2.5 text-[15px] ${statement ? "border-blue-600 bg-blue-50 text-gray-900" : "border-gray-200 bg-gray-50 text-gray-500"}`}>
                {statement || "Your statement will appear here as you type."}
              </p>
            </div>
            <label className="label">Description <span className="hint">Details, acceptance criteria, anything the team needs to know</span>
              <textarea name="description" rows={6} placeholder={"- Add a Continue with Google button\n- Only invited people can sign in"} className="input" />
            </label>
          </section>

          <section className="card flex flex-col gap-4 p-5">
            <h2 className="eyebrow">2 · Documents and links</h2>
            <label
    onDragOver={(e) => {
      e.preventDefault();
      setDrag(true);
    }}
    onDragLeave={() => setDrag(false)}
    onDrop={(e) => {
      e.preventDefault();
      setDrag(false);
      setFiles([...fileList, ...Array.from(e.dataTransfer.files)]);
    }}
    className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-7 text-center ${drag ? "border-blue-600 bg-blue-50" : "border-gray-300 hover:bg-gray-50"}`}
  >
              <span className="text-[15px] font-semibold text-gray-800">Drop files here or <span className="text-blue-700 underline">browse</span></span>
              <span className="text-xs text-gray-500">PDF, Word, Excel, images, ZIP · up to 4 MB in total. Use a link for bigger files.</span>
              <input ref={fileInput} type="file" name="files" multiple className="sr-only" onChange={(e) => setFileList(Array.from(e.target.files ?? []))} />
            </label>
            {fileList.length > 0 && <ul className="flex flex-col gap-2">
                {fileList.map((f, i) => <li key={i} className="flex items-center gap-3 rounded-[10px] border border-gray-200 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
                    <span className={f.size > MAX_FILE ? "font-semibold text-red-700" : "text-gray-500"}>{fmtSize(f.size)}</span>
                    <button type="button" onClick={() => setFiles(fileList.filter((_, j) => j !== i))} className="text-sm font-semibold text-gray-600 hover:text-red-700">Remove</button>
                  </li>)}
                {(tooBig.length > 0 || total > MAX_FILE) && <li role="alert" className="text-sm font-medium text-red-700">Files can add up to 4 MB per upload. Remove some, or add them later from the story page.</li>}
              </ul>}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="link" className="text-sm font-semibold text-gray-700">GitHub or other links</label>
              <div className="flex gap-2">
                <input
    id="link"
    value={link}
    onChange={(e) => {
      setLink(e.target.value);
      setLinkErr("");
    }}
    onKeyDown={(e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addLink();
      }
    }}
    placeholder="https://github.com/your-org/repo/issues/12"
    className="input"
  />
                <button type="button" onClick={addLink} className="btn h-11">Add</button>
              </div>
              {linkErr && <span className="text-sm text-red-700">{linkErr}</span>}
              {linkList.map((u) => <span key={u} className="flex items-center gap-2 rounded-[10px] bg-gray-50 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{linkLabel(u)}</span>
                  <button type="button" onClick={() => setLinkList(linkList.filter((x) => x !== u))} className="font-semibold text-gray-600 hover:text-red-700">Remove</button>
                </span>)}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 lg:max-w-[380px]">
          <section className="card flex flex-col gap-3 p-5">
            <h2 className="eyebrow">3 · Assign to</h2>
            <p className="-mt-1 text-xs text-gray-500">Pick one or more people. Each adds their own tasks under the story.</p>
            {people.length === 0 && <p className="text-sm text-gray-600">No employees yet. Add them in the Admin portal.</p>}
            <div className="flex flex-col gap-2">
              {shown.map((p) => {
    const on = who.includes(p.id);
    const outside = tm && !tm.members.includes(p.id);
    return <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${on ? "border-blue-400 bg-blue-50" : "border-gray-200 hover:bg-gray-50"}`}>
                    <input type="checkbox" name="assignees" value={p.id} checked={on} onChange={() => setWho(on ? who.filter((x) => x !== p.id) : [...who, p.id])} className="h-4 w-4 accent-blue-600" />
                    <Avatar name={p.name} image={p.image} id={p.id} size={30} />
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="truncate text-sm font-semibold">{p.name}</span>
                      <span className="truncate text-xs text-gray-500">{p.designation}{p.responsibility ? ` \xB7 ${p.responsibility}` : ""}{outside ? " \xB7 other team" : ""}</span>
                    </span>
                  </label>;
  })}
            </div>
          </section>
          <section className="card grid grid-cols-2 gap-3 p-5">
            <h2 className="eyebrow col-span-2">4 · Plan</h2>
            <label className="label col-span-2">Team
              <select name="teamId" value={team} onChange={(e) => setTeam(Number(e.target.value))} className="input">{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            </label>
            <label className="label">Story points
              <select name="points" defaultValue="5" className="input">{[1, 2, 3, 5, 8, 13, 21].map((n) => <option key={n}>{n}</option>)}</select>
            </label>
            <label className="label">Priority
              <select name="priority" defaultValue="Medium" className="input">{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label className="label">Due date<input name="dueDate" type="date" className="input" /></label>
            <label className="label">Sprint
              <select key={team} name="sprintId" defaultValue={sprints.find((s) => s.active)?.id ?? ""} className="input">
                <option value="">Backlog</option>
                {sprints.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? " (running)" : ""}</option>)}
              </select>
            </label>
            <label className="label col-span-2">Milestone <span className="hint">This story is a deliverable for…</span>
              <select name="milestoneId" defaultValue="" className="input">
                <option value="">No milestone</option>
                {milestones.map((m) => <option key={m.id} value={m.id}>{m.name} · due {m.dueDate}</option>)}
              </select>
            </label>
          </section>
        </aside>
      </div>
    </form>;
}
