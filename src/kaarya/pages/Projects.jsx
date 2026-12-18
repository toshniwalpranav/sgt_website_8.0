import { useState } from "react";
import { api, formJson, refreshAll, useData, useForm } from "../api.js";
import { go } from "../router.jsx";
import { canManageProjects } from "../rules.js";
import { Avatar, Denied, FormMsg, Loading, PageHead, Submit } from "../ui.jsx";

/** Projects and their teams. Main Admin, MD and Team Leads (and Admin rights) only. */
export default function Projects({ me }) {
  const allowed = canManageProjects(me);
  const { data } = useData(allowed ? "/projects" : null);
  if (!allowed) return <Denied what="creating projects and teams" />;
  if (!data) return <Loading />;
  const switchTo = async (key) => { await api("/projects/switch", { method: "POST", json: { key } }); refreshAll(); };
  return <>
      <PageHead title="Projects and teams" eyebrow="Create projects, split them into teams, choose team leads" />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-5">
          <section className="card overflow-hidden">
            <h2 className="border-b border-gray-200 bg-gray-50 px-5 py-3 font-semibold">All projects</h2>
            {data.projects.map((p) => <div key={p.id} className={`flex flex-wrap items-center gap-3 border-b border-gray-100 px-5 py-3 last:border-b-0 ${p.id === data.project.id ? "bg-blue-50/60" : ""}`}>
                <span className="rounded-md bg-gray-900 px-2 py-0.5 text-xs font-bold text-white">{p.key}</span>
                <span className="min-w-[160px] flex-1"><b className="font-semibold">{p.name}</b>{p.description && <span className="block text-xs text-gray-500">{p.description}</span>}</span>
                <span className="text-xs text-gray-600">{p.teams} {p.teams === 1 ? "team" : "teams"} · {p.stories} stories</span>
                {p.id === data.project.id ? <span className="text-xs font-semibold text-blue-700">Selected</span> : <button onClick={() => switchTo(p.key)} className="btn h-8 text-xs">Open</button>}
              </div>)}
          </section>
          <Teams data={data} />
        </div>
        <NewProject />
      </div>
    </>;
}

function NewProject() {
  const f = useForm(async (fd) => { const r = await api("/projects", { method: "POST", json: formJson(fd) }); refreshAll(); return r; }, { reset: true });
  return <form onSubmit={f.onSubmit} className="card flex min-w-0 flex-[1_1_300px] flex-col gap-3 p-5 lg:max-w-[380px]">
      <h2 className="font-semibold">New project</h2>
      <div className="grid grid-cols-[96px_1fr] gap-3">
        <label className="label">Key<input name="key" required maxLength={5} placeholder="CRM" className="input uppercase" /></label>
        <label className="label">Name<input name="name" required placeholder="Client CRM" className="input" /></label>
      </div>
      <label className="label">About the project<input name="description" placeholder="Optional, one line" className="input" /></label>
      <label className="label">First team<input name="team" placeholder="e.g. CRM Team" className="input" /></label>
      <p className="text-xs text-gray-500">The key starts every story number (CRM-101). You become the first team's lead; change it below.</p>
      <FormMsg state={f.state} />
      <div><Submit pending={f.pending}>Create project</Submit></div>
    </form>;
}

function Teams({ data }) {
  const { teams, people, project } = data;
  const [open, setOpen] = useState(teams[0]?.id ?? null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [lead, setLead] = useState("");
  const pmap = Object.fromEntries(people.map((p) => [p.id, p]));
  const act = async (fn) => { setErr(""); try { await fn(); refreshAll(); } catch (e) { setErr(e.message); } };
  const leads = people.filter((p) => ["Team Lead", "Manager", "MD", "Main Admin"].includes(p.designation));
  return <section id="teams" className="card flex flex-col gap-3 p-5">
      <h2 className="font-semibold">Teams in {project.name}</h2>
      <p className="-mt-2 text-xs text-gray-500">Each team runs its own sprints. A person can be in more than one team.</p>
      {err && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {teams.map((t) => <div key={t.id} className="rounded-xl border border-gray-200">
          <button onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
            <span className="flex-1 text-sm font-semibold">{t.name} <span className="font-normal text-gray-500">· lead {pmap[t.leadId]?.name ?? "not set"}</span></span>
            <span className="flex pl-1.5">{t.members.slice(0, 6).map((id, i) => <Avatar key={id} name={pmap[id]?.name} image={pmap[id]?.image} id={id} size={22} ring={i > 0} />)}</span>
            <span className="text-xs text-gray-500">{t.members.length}</span>
          </button>
          {open === t.id && <div className="flex flex-col gap-2 border-t border-gray-100 px-3 py-3">
              <label className="label text-xs">Team lead
                <select value={t.leadId ?? ""} onChange={(e) => act(() => api(`/teams/${t.id}`, { method: "PATCH", json: { leadId: e.target.value } }))} className="input h-9">
                  <option value="">Not set</option>{leads.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.designation}</option>)}
                </select>
              </label>
              <p className="text-xs font-semibold text-gray-600">Members <span className="font-normal text-gray-500">· tap to add or remove</span></p>
              <div className="flex flex-wrap gap-1.5">
                {people.map((p) => { const on = t.members.includes(p.id); return <button key={p.id} onClick={() => act(() => api(`/teams/${t.id}/members/${p.id}`, { method: "POST" }))} aria-pressed={on} className={`rounded-full border px-2.5 py-1 text-xs font-medium ${on ? "border-blue-400 bg-blue-50 text-blue-800" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>{on ? "\u2713 " : "+ "}{p.name}</button>; })}
              </div>
            </div>}
        </div>)}
      <form onSubmit={(e) => { e.preventDefault(); act(async () => { await api("/teams", { method: "POST", json: { name, leadId: lead } }); setName(""); setLead(""); }); }} className="flex flex-wrap items-end gap-2 border-t border-gray-100 pt-3">
        <label className="label min-w-[160px] flex-1">New team<input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. QA Team" className="input" /></label>
        <label className="label min-w-[160px] flex-1">Lead<select value={lead} onChange={(e) => setLead(e.target.value)} className="input"><option value="">Optional</option>{leads.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button className="btn-primary">Create team</button>
      </form>
    </section>;
}
