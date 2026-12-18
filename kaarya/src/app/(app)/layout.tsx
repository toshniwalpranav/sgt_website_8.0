import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getCurrentProject, getNotifications } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { logout } from "@/lib/actions/auth";
import { switchProject } from "@/lib/actions/admin";
import { Avatar } from "@/components/avatar";
import { Bell } from "@/components/bell";
import { KaaryaLogo } from "@/components/logo";
import { NavLink } from "@/components/nav-link";
import { NavShell } from "@/components/nav-shell";
import { AutoRefresh } from "@/components/auto-refresh";
import { AutoSubmitSelect } from "@/components/auto-submit-select";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const { list, project } = await getCurrentProject();
  const { list: notes, unread } = await getNotifications(me.id);

  const bell = <Bell unread={unread} items={notes.map((n) => ({ id: n.id, title: n.title, body: n.body, url: n.url, readAt: n.readAt, ago: timeAgo(n.createdAt) }))} />;
  return (
    <div className="flex min-h-screen flex-wrap content-start">
      <AutoRefresh />
      <NavShell mobileExtra={bell} brand={
        <Link href="/board" className="flex items-center gap-2.5 rounded-[10px] px-1.5 py-1">
          <KaaryaLogo size={36} bg="#1E3A8A" ring="#fff" />
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-bold tracking-tight">Kaarya</span>
            <span className="text-[11px] text-gray-500">Plan. Approve. Deliver.</span>
          </span>
        </Link>
      }>
        {project && (
          <div className="mb-3 rounded-xl border border-gray-200 px-3 py-2">
            <span className="text-[11px] text-gray-500">Project</span>
            {list.length > 1 ? (
              <form action={switchProject}>
                <AutoSubmitSelect name="key" defaultValue={project.key} aria-label="Switch project" className="w-full bg-transparent text-sm font-semibold outline-none">
                  {list.map((p) => <option key={p.id} value={p.key}>{p.name}</option>)}
                </AutoSubmitSelect>
              </form>
            ) : (
              <p className="flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full bg-blue-600" />{project.name}</p>
            )}
          </div>
        )}
        <NavLink href="/board">Sprint board</NavLink>
        <NavLink href="/stories">All stories</NavLink>
        <NavLink href="/calendar">Calendar</NavLink>
        <NavLink href="/profile">My profile</NavLink>
        {me.canPerf && <NavLink href="/performance">Team performance</NavLink>}
        {me.canAdmin && <NavLink href="/admin">Admin portal</NavLink>}
        <NavLink href="/settings">Notifications</NavLink>
        <div className="mt-auto flex items-center gap-2.5 border-t border-gray-200 pt-3">
          <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] p-1 hover:bg-gray-50">
            <Avatar name={me.name} image={me.image} id={me.id} size={34} />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-semibold">{me.name}</span>
              <span className="truncate text-xs text-gray-500">{me.designation}</span>
            </span>
          </Link>
          <form action={logout}>
            <button aria-label="Sign out" title="Sign out" className="flex h-9 w-9 items-center justify-center rounded-[10px] text-gray-500 hover:bg-gray-100 hover:text-gray-800">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
            </button>
          </form>
        </div>
      </NavShell>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <header className="hidden h-16 items-center justify-end md:flex gap-3 border-b border-gray-200 bg-white px-4 md:px-6">
          {bell}
        </header>
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
