import Link from "next/link";
import { and, asc, desc, eq, isNull, ne } from "drizzle-orm";
import { db, users, invites, projects, tasks } from "@/db";
import { requireUser } from "@/lib/session";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { canManage, grantableDesignations } from "@/lib/rules";
import { emailReady } from "@/lib/notify";
import { cancelInvite } from "@/lib/actions/admin";
import { Avatar } from "@/components/avatar";
import { Denied } from "@/components/denied";
import { PageHead } from "@/components/page-head";
import { AccessForm, EmployeeForm, InviteForm, ProjectForm, ResendInvite, ResetLinkForm } from "./admin-forms";

export const metadata = { title: "Admin portal" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ emp?: string }> }) {
  const [me, sp] = await Promise.all([requireUser(), searchParams]);
  if (!me.canAdmin) return <Denied what="the Admin portal" />;
  const [staff, pending, projectList] = await Promise.all([
    db.select().from(users).orderBy(desc(users.active), asc(users.name)),
    db.select().from(invites).where(isNull(invites.acceptedAt)).orderBy(desc(invites.createdAt)),
    db.select().from(projects).orderBy(asc(projects.name)),
  ]);
  const emp = staff.find((u) => String(u.id) === sp.emp);
  const openTasks = emp ? (await db.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.ownerId, emp.id), ne(tasks.status, "done")))).length : 0;
  const grantable = grantableDesignations(me);
  const perms = (u: typeof staff[number]) => [u.canCreate && "Stories", u.canPerf && "Performance", u.canAdmin && "Admin"].filter(Boolean).join(" · ") || "Own work only";

  return (
    <>
      <PageHead title="Admin portal" eyebrow="Employees, roles and access" />
      {!emailReady() && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Email isn&apos;t set up yet, so invites and reset links are shown here for you to copy and send. Add <code>GMAIL_USER</code> and <code>GMAIL_APP_PASSWORD</code> (the same Gmail account as the website) to send them automatically.
        </p>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Employees", staff.length], ["With access", staff.filter((u) => u.active).length],
          ["Can create stories", staff.filter((u) => u.active && u.canCreate).length], ["Admins", staff.filter((u) => u.active && u.canAdmin).length],
        ].map(([l, v]) => <div key={l} className="card p-4"><p className="text-[13px] text-gray-600">{l}</p><p className="text-2xl font-bold">{v}</p></div>)}
      </div>

      {emp && (() => {
        const mg = canManage(me, emp);
        const inv = pending.find((i) => i.email === emp.email);
        return (
          <section id="employee" className="card mb-5 overflow-hidden border-2 border-blue-300">
            <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 px-5 py-4">
              <Avatar name={emp.name} image={emp.image} id={emp.id} size={56} />
              <div><p className="text-lg font-semibold">{emp.name}{emp.id === me.id ? " (you)" : ""}</p><p className="text-sm text-gray-600">{emp.designation}{emp.responsibility ? ` · ${emp.responsibility}` : ""}</p></div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${emp.active ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{emp.active ? "Access on" : "Access removed"}</span>
              <Link href="/admin" aria-label="Close employee details" className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">×</Link>
            </div>
            <div className="flex flex-wrap">
              <dl className="grid flex-[1_1_420px] grid-cols-2 content-start gap-x-5 gap-y-4 p-5">
                {[
                  ["Work email", emp.email], ["Phone", emp.phone || "—"], ["Designation", emp.designation], ["Responsibility", emp.responsibility || "—"],
                  ["Joined", fmtDate(emp.createdAt)], ["Last sign-in", emp.lastLoginAt ? fmtDateTime(emp.lastLoginAt) : "Never signed in"],
                  ["Sign-in", emp.passwordHash ? "Email and password" : "Google only"], ["Open tasks", String(openTasks)],
                ].map(([l, v]) => <div key={l}><dt className="text-xs text-gray-500">{l}</dt><dd className="break-words text-sm font-medium">{v}</dd></div>)}
              </dl>
              <div className="flex flex-[1_1_360px] flex-col gap-4 border-gray-100 p-5 md:border-l">
                {mg ? (
                  <>
                    <EmployeeForm emp={{ id: emp.id, designation: emp.designation, responsibility: emp.responsibility ?? "", phone: emp.phone ?? "", canCreate: emp.canCreate, canPerf: emp.canPerf, canAdmin: emp.canAdmin }} grantable={grantable} />
                    <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                      <AccessForm userId={emp.id} active={emp.active} name={emp.name} />
                      {emp.active && <ResetLinkForm userId={emp.id} />}
                      {inv && <ResendInvite inviteId={inv.id} />}
                    </div>
                    <p className="text-xs leading-relaxed text-gray-500">Removing access signs them out everywhere and blocks sign-in. Their stories, tasks and history stay. Admins never see passwords: a reset link lets the employee choose a new one.</p>
                  </>
                ) : (
                  <p className="text-sm text-gray-600">{emp.id === me.id ? "This is you. Another admin must change your designation or access. Change your password on My profile." : "This person is senior to you, so you can view but not change their access."}</p>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_640px] flex-col gap-5">
          <section className="card overflow-hidden">
            <div className="border-b border-gray-200 px-5 py-3"><h2 className="font-semibold">Employees</h2><p className="text-sm text-gray-600">Click a name to see details, change access or send a password reset link.</p></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-gray-50 text-left text-xs text-gray-600"><tr><th className="px-5 py-2.5 font-semibold">Name</th><th className="px-3 py-2.5 font-semibold">Designation</th><th className="px-3 py-2.5 font-semibold">Permissions</th><th className="px-3 py-2.5 font-semibold">Last sign-in</th><th className="px-3 py-2.5 font-semibold">Access</th></tr></thead>
                <tbody>
                  {staff.map((u) => (
                    <tr key={u.id} className={`border-t border-gray-100 ${u.active ? "" : "bg-gray-50 text-gray-500"} ${emp?.id === u.id ? "bg-blue-50/60" : ""}`}>
                      <td className="px-5 py-2.5">
                        <Link href={`/admin?emp=${u.id}#employee`} className="flex items-center gap-2.5">
                          <Avatar name={u.name} image={u.image} id={u.id} size={32} />
                          <span className="flex min-w-0 flex-col leading-tight"><span className="font-semibold text-blue-700 hover:underline">{u.name}{u.id === me.id ? " (you)" : ""}</span><span className="text-xs text-gray-500">{u.email}</span></span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">{u.designation}{u.responsibility ? <span className="block text-xs text-gray-500">{u.responsibility}</span> : null}</td>
                      <td className="px-3 py-2.5 text-xs">{perms(u)}</td>
                      <td className="px-3 py-2.5 text-xs">{u.lastLoginAt ? fmtDate(u.lastLoginAt) : "Never"}</td>
                      <td className="px-3 py-2.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.active ? "bg-green-50 text-green-800" : "bg-gray-200 text-gray-700"}`}>{u.active ? "Active" : "Removed"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {pending.length > 0 && (
            <section className="card flex flex-col gap-2 p-5">
              <h2 className="font-semibold">Invites not accepted yet</h2>
              {pending.map((i) => (
                <div key={i.id} className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-2 text-sm">
                  <span className="min-w-[200px] flex-1"><b className="font-semibold">{i.name}</b> · {i.email} · {i.designation}<br />
                    <span className="text-xs text-gray-500">{i.expiresAt > new Date() ? `Link works until ${fmtDate(i.expiresAt)}` : "Link expired"}</span></span>
                  <ResendInvite inviteId={i.id} />
                  <form action={cancelInvite}><input type="hidden" name="inviteId" value={i.id} /><button className="text-sm font-semibold text-gray-500 hover:text-red-700">Cancel invite</button></form>
                </div>
              ))}
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 lg:max-w-[420px]">
          <InviteForm grantable={grantable} />
          <section id="projects" className="card flex flex-col gap-3 p-5">
            <h2 className="font-semibold">Projects</h2>
            {projectList.map((p) => <p key={p.id} className="text-sm"><b className="font-semibold">{p.key}</b> · {p.name}</p>)}
            {projectList.length === 0 && <p className="text-sm text-gray-500">No projects yet.</p>}
            <ProjectForm />
          </section>
        </div>
      </div>
    </>
  );
}
