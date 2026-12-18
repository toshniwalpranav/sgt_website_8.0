import { eq } from "drizzle-orm";
import { db, tasks } from "@/db";
import { requireUser } from "@/lib/session";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { isApprover } from "@/lib/rules";
import { signOutEverywhere } from "@/lib/actions/profile";
import { PageHead } from "@/components/page-head";
import { PhotoPicker, ProfileForm, PasswordForm } from "./profile-forms";

export const metadata = { title: "My profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ pw?: string }> }) {
  const [me, sp] = await Promise.all([requireUser(), searchParams]);
  const mine = await db.select({ status: tasks.status, points: tasks.points }).from(tasks).where(eq(tasks.ownerId, me.id));
  const access: [string, boolean][] = [
    ["Work on assigned stories and tasks", true],
    ["Create and assign stories", me.canCreate],
    ["View team performance", me.canPerf],
    ["Manage employees and roles", me.canAdmin],
    ["Approve tasks", isApprover(me)],
  ];
  const stats: [string, number][] = [
    ["Open tasks", mine.filter((t) => t.status !== "done").length],
    ["Waiting for approval", mine.filter((t) => t.status === "review").length],
    ["Closed", mine.filter((t) => t.status === "done").length],
    ["Story points closed", mine.filter((t) => t.status === "done").reduce((a, t) => a + t.points, 0)],
  ];
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHead title="My profile" />
      {sp.pw && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">Password updated. You were signed out on your other devices.</p>}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
          <section className="card flex flex-col gap-5 p-6">
            <h2 className="text-base font-semibold">Your profile</h2>
            <PhotoPicker name={me.name} image={me.image} id={me.id} />
            <ProfileForm name={me.name} email={me.email} phone={me.phone ?? ""} designation={me.designation} responsibility={me.responsibility ?? ""} />
          </section>
          <section className="card flex flex-col gap-4 p-6">
            <h2 className="text-base font-semibold">{me.passwordHash ? "Change password" : "Set a password"}</h2>
            {!me.passwordHash && <p className="-mt-2 text-sm text-gray-600">You sign in with Google. Set a password to also sign in with your email.</p>}
            <PasswordForm hasPassword={!!me.passwordHash} />
          </section>
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-5 lg:max-w-[380px]">
          <section className="card flex flex-col gap-3 p-5">
            <h2 className="text-base font-semibold">Your access</h2>
            {access.map(([label, on]) => (
              <span key={label} className="flex items-center gap-2.5 text-sm text-gray-700">
                <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${on ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{on ? "✓" : "–"}</span>{label}
              </span>
            ))}
            <p className="text-xs text-gray-500">Ask a Manager, MD or Main Admin to change your access.</p>
          </section>
          <section className="card flex flex-col gap-2.5 p-5">
            <h2 className="text-base font-semibold">Your work</h2>
            {stats.map(([l, v]) => <div key={l} className="flex justify-between text-sm"><span className="text-gray-600">{l}</span><span className="font-semibold">{v}</span></div>)}
          </section>
          <section className="card flex flex-col gap-2.5 p-5">
            <h2 className="text-base font-semibold">Sign-in activity</h2>
            <p className="text-sm text-gray-600">Last sign-in: {fmtDateTime(me.lastLoginAt)}<br />Member since: {fmtDate(me.createdAt)}</p>
            <form action={signOutEverywhere}><button className="btn">Sign out of all devices</button></form>
          </section>
        </div>
      </div>
    </div>
  );
}
