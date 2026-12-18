import { FormMsg, Submit } from "../ui.jsx";
import { useState } from "react";
import { api, formJson, useForm } from "../api.js";
import { DESIG_DEFAULTS } from "../rules.js";
const PERMS = [["canCreate", "Create and assign stories"], ["canPerf", "View team performance"], ["canAdmin", "Manage employees and roles"]];
function PermBoxes({ values, onChange }) {
  return <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-gray-700">Permissions</legend>
      <div className="flex flex-wrap gap-2">
        {PERMS.map(([k, label]) => <label key={k} className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-gray-300 px-3 text-[13px] font-medium has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800">
            <input type="checkbox" name={k} checked={values[k]} onChange={(e) => onChange?.(k, e.target.checked)} className="h-4 w-4 accent-blue-600" />{label}
          </label>)}
      </div>
    </fieldset>;
}
const defaults = (d) => {
  const v = DESIG_DEFAULTS[d] ?? [false, false, false];
  return { canCreate: v[0], canPerf: v[1], canAdmin: v[2] };
};
function InviteForm({ grantable }) {
  const f = useForm((fd) => api("/admin/invites", { method: "POST", json: formJson(fd, { checks: ["canCreate", "canPerf", "canAdmin"] }) }), { reset: true });
  const state = f.state;
  const first = grantable.includes("Developer") ? "Developer" : grantable[grantable.length - 1] ?? "Developer";
  const [desig, setDesig] = useState(first);
  const [perms, setPerms] = useState(defaults(first));
  return <form onSubmit={f.onSubmit} className="card flex flex-col gap-3 p-5">
      <h2 className="font-semibold">Add employee</h2>
      <p className="-mt-2 text-sm text-gray-600">They get a 7-day invite link to set their own password.</p>
      <label className="label">Full name<input name="name" required placeholder="e.g. Neha Patil" className="input" /></label>
      <label className="label">Work email<input name="email" type="email" required placeholder="name@company.com" className="input" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Designation
          <select name="designation" value={desig} onChange={(e) => {
    setDesig(e.target.value);
    setPerms(defaults(e.target.value));
  }} className="input">
            {grantable.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="label">Responsibility<input name="responsibility" placeholder="Frontend, QA lead…" className="input" /></label>
      </div>
      <PermBoxes values={perms} onChange={(k, v) => setPerms({ ...perms, [k]: v })} />
      <p className="text-xs text-gray-500">Permissions are filled in from the designation; change them if needed.</p>
      <FormMsg state={state} />
      <div><Submit pending={f.pending} pendingText="Adding…">Add employee and send invite</Submit></div>
    </form>;
}
function EmployeeForm({ emp, grantable }) {
  const f = useForm((fd) => api(`/admin/users/${emp.id}`, { method: "PATCH", json: formJson(fd, { checks: ["canCreate", "canPerf", "canAdmin"] }) }));
  const state = f.state;
  const [desig, setDesig] = useState(emp.designation);
  const [perms, setPerms] = useState({ canCreate: emp.canCreate, canPerf: emp.canPerf, canAdmin: emp.canAdmin });
  const options = grantable.includes(emp.designation) ? grantable : [emp.designation, ...grantable];
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="userId" value={emp.id} />
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Designation
          <select name="designation" value={desig} onChange={(e) => {
    setDesig(e.target.value);
    setPerms(defaults(e.target.value));
  }} className="input">
            {options.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="label">Phone<input name="phone" defaultValue={emp.phone} className="input" /></label>
      </div>
      <label className="label">Responsibility<input name="responsibility" defaultValue={emp.responsibility} className="input" /></label>
      <PermBoxes values={perms} onChange={(k, v) => setPerms({ ...perms, [k]: v })} />
      <FormMsg state={state} />
      <div><Submit pending={f.pending}>Save changes</Submit></div>
    </form>;
}
function AccessForm({ userId, active, name }) {
  const f = useForm(() => api(`/admin/users/${userId}/access`, { method: "POST", json: { active: !active } }));
  const state = f.state;
  const [sure, setSure] = useState(false);
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="userId" value={userId} /><input type="hidden" name="active" value={active ? "0" : "1"} />
      {active && !sure ? <button type="button" onClick={() => setSure(true)} className="btn-danger">Remove access</button> : active ? <span className="flex flex-wrap items-center gap-2 rounded-[10px] bg-red-50 p-2 text-sm text-red-900">
          Remove {name}&apos;s access now?
          <Submit className="btn-danger h-9" pending={f.pending} pendingText="Removing…">Yes, remove</Submit>
          <button type="button" onClick={() => setSure(false)} className="btn h-9">Cancel</button>
        </span> : <Submit className="btn-primary" pending={f.pending} pendingText="Granting…">Grant access</Submit>}
      <FormMsg state={state} />
    </form>;
}
function ResetLinkForm({ userId }) {
  const f = useForm(() => api(`/admin/users/${userId}/reset`, { method: "POST" }));
  const state = f.state;
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="userId" value={userId} />
      <Submit className="btn" pending={f.pending} pendingText="Creating…">Send password reset link</Submit>
      <FormMsg state={state} />
    </form>;
}
function ResendInvite({ inviteId }) {
  const f = useForm(() => api(`/admin/invites/${inviteId}/resend`, { method: "POST" }));
  const state = f.state;
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="inviteId" value={inviteId} />
      <Submit className="btn h-9" pending={f.pending} pendingText="Sending…">Resend invite</Submit>
      <FormMsg state={state} />
    </form>;
}
function ProjectForm() {
  const f = useForm((fd) => api("/projects", { method: "POST", json: formJson(fd) }), { reset: true });
  const state = f.state;
  return <form onSubmit={f.onSubmit} className="flex flex-col gap-3 border-t border-gray-100 pt-3">
      <div className="grid grid-cols-[100px_1fr] gap-3">
        <label className="label">Key<input name="key" required maxLength={5} placeholder="SGT" className="input uppercase" /></label>
        <label className="label">Name<input name="name" required placeholder="SGT Website" className="input" /></label>
      </div>
      <FormMsg state={state} />
      <div><Submit className="btn" pending={f.pending}>Create project</Submit></div>
    </form>;
}
export {
  AccessForm,
  EmployeeForm,
  InviteForm,
  ProjectForm,
  ResendInvite,
  ResetLinkForm
};
