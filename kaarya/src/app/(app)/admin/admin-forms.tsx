"use client";

import { useActionState, useState } from "react";
import { createProject, inviteEmployee, resendInvite, sendResetLink, setAccess, updateEmployee } from "@/lib/actions/admin";
import { DESIG_DEFAULTS } from "@/lib/rules";
import { FormMsg, Submit } from "@/components/form-bits";

const PERMS: [string, string][] = [["canCreate", "Create and assign stories"], ["canPerf", "View team performance"], ["canAdmin", "Manage employees and roles"]];

function PermBoxes({ values, onChange }: { values: Record<string, boolean>; onChange?: (k: string, v: boolean) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-gray-700">Permissions</legend>
      <div className="flex flex-wrap gap-2">
        {PERMS.map(([k, label]) => (
          <label key={k} className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-gray-300 px-3 text-[13px] font-medium has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800">
            <input type="checkbox" name={k} checked={values[k]} onChange={(e) => onChange?.(k, e.target.checked)} className="h-4 w-4 accent-blue-600" />{label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const defaults = (d: string) => { const v = DESIG_DEFAULTS[d] ?? [false, false, false]; return { canCreate: v[0], canPerf: v[1], canAdmin: v[2] }; };

export function InviteForm({ grantable }: { grantable: string[] }) {
  const [state, action] = useActionState(inviteEmployee, null);
  const first = grantable.includes("Developer") ? "Developer" : grantable[grantable.length - 1] ?? "Developer";
  const [desig, setDesig] = useState(first);
  const [perms, setPerms] = useState<Record<string, boolean>>(defaults(first));
  return (
    <form action={action} className="card flex flex-col gap-3 p-5">
      <h2 className="font-semibold">Add employee</h2>
      <p className="-mt-2 text-sm text-gray-600">They get a 7-day invite link to set their own password.</p>
      <label className="label">Full name<input name="name" required placeholder="e.g. Neha Patil" className="input" /></label>
      <label className="label">Work email<input name="email" type="email" required placeholder="name@company.com" className="input" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Designation
          <select name="designation" value={desig} onChange={(e) => { setDesig(e.target.value); setPerms(defaults(e.target.value)); }} className="input">
            {grantable.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="label">Responsibility<input name="responsibility" placeholder="Frontend, QA lead…" className="input" /></label>
      </div>
      <PermBoxes values={perms} onChange={(k, v) => setPerms({ ...perms, [k]: v })} />
      <p className="text-xs text-gray-500">Permissions are filled in from the designation; change them if needed.</p>
      <FormMsg state={state} />
      <div><Submit pending="Adding…">Add employee and send invite</Submit></div>
    </form>
  );
}

type Emp = { id: number; designation: string; responsibility: string; phone: string; canCreate: boolean; canPerf: boolean; canAdmin: boolean };

export function EmployeeForm({ emp, grantable }: { emp: Emp; grantable: string[] }) {
  const [state, action] = useActionState(updateEmployee, null);
  const [desig, setDesig] = useState(emp.designation);
  const [perms, setPerms] = useState<Record<string, boolean>>({ canCreate: emp.canCreate, canPerf: emp.canPerf, canAdmin: emp.canAdmin });
  const options = grantable.includes(emp.designation) ? grantable : [emp.designation, ...grantable];
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="userId" value={emp.id} />
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Designation
          <select name="designation" value={desig} onChange={(e) => { setDesig(e.target.value); setPerms(defaults(e.target.value)); }} className="input">
            {options.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="label">Phone<input name="phone" defaultValue={emp.phone} className="input" /></label>
      </div>
      <label className="label">Responsibility<input name="responsibility" defaultValue={emp.responsibility} className="input" /></label>
      <PermBoxes values={perms} onChange={(k, v) => setPerms({ ...perms, [k]: v })} />
      <FormMsg state={state} />
      <div><Submit>Save changes</Submit></div>
    </form>
  );
}

export function AccessForm({ userId, active, name }: { userId: number; active: boolean; name: string }) {
  const [state, action] = useActionState(setAccess, null);
  const [sure, setSure] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="userId" value={userId} /><input type="hidden" name="active" value={active ? "0" : "1"} />
      {active && !sure ? (
        <button type="button" onClick={() => setSure(true)} className="btn-danger">Remove access</button>
      ) : active ? (
        <span className="flex flex-wrap items-center gap-2 rounded-[10px] bg-red-50 p-2 text-sm text-red-900">
          Remove {name}&apos;s access now?
          <Submit className="btn-danger h-9" pending="Removing…">Yes, remove</Submit>
          <button type="button" onClick={() => setSure(false)} className="btn h-9">Cancel</button>
        </span>
      ) : (
        <Submit className="btn-primary" pending="Granting…">Grant access</Submit>
      )}
      <FormMsg state={state} />
    </form>
  );
}

export function ResetLinkForm({ userId }: { userId: number }) {
  const [state, action] = useActionState(sendResetLink, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="userId" value={userId} />
      <Submit className="btn" pending="Creating…">Send password reset link</Submit>
      <FormMsg state={state} />
    </form>
  );
}

export function ResendInvite({ inviteId }: { inviteId: number }) {
  const [state, action] = useActionState(resendInvite, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="inviteId" value={inviteId} />
      <Submit className="btn h-9" pending="Sending…">Resend invite</Submit>
      <FormMsg state={state} />
    </form>
  );
}

export function ProjectForm() {
  const [state, action] = useActionState(createProject, null);
  return (
    <form action={action} className="flex flex-col gap-3 border-t border-gray-100 pt-3">
      <div className="grid grid-cols-[100px_1fr] gap-3">
        <label className="label">Key<input name="key" required maxLength={5} placeholder="SGT" className="input uppercase" /></label>
        <label className="label">Name<input name="name" required placeholder="SGT Website" className="input" /></label>
      </div>
      <FormMsg state={state} />
      <div><Submit className="btn">Create project</Submit></div>
    </form>
  );
}
