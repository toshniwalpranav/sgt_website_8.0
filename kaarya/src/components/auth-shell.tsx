import { KaaryaLogo } from "./logo";

const STEPS = [
  ["01 · PLAN", "Managers set stories and assign the team", "#93C5FD"],
  ["02 · APPROVE", "Every task is reviewed and signed off", "#FCD34D"],
  ["03 · DELIVER", "Track progress and team performance", "#4ADE80"],
];

/** Split sign-in layout: brand panel on the left, the form on the right (stacks on phones). */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const site = process.env.NEXT_PUBLIC_WEBSITE_URL;
  return (
    <div className="relative flex min-h-screen flex-wrap bg-white">
      <section className="relative flex min-h-[420px] flex-[1_1_520px] flex-col gap-10 overflow-hidden bg-navy px-6 pb-12 pt-[72px] text-white sm:px-14 sm:pt-12">
        <span aria-hidden="true" className="pointer-events-none absolute -right-[120px] -top-[120px] h-[420px] w-[420px] rounded-full border border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-[260px] w-[260px] rounded-full border border-white/10" />
        <a href={site || "/kaarya/login"} className="relative flex items-center gap-3 self-start rounded-[10px]">
          <KaaryaLogo size={44} />
          <span className="flex flex-col leading-tight">
            <span className="text-2xl font-extrabold tracking-tight">Kaarya</span>
            <span className="text-[13px]">by <b className="font-semibold text-[#FF4D57]">Shree Gajanan</b> Technologies Pvt Ltd</span>
          </span>
        </a>
        <div className="relative mt-auto flex flex-col gap-4">
          <h1 className="text-[44px] font-extrabold leading-[1.05] tracking-tight sm:text-[52px]">
            Plan.<br /><span className="text-[#93C5FD]">Approve.</span><br /><span className="text-[#4ADE80]">Deliver.</span>
          </h1>
          <p className="max-w-[440px] text-base leading-relaxed text-white/85">One place for your team&apos;s stories, sprints and approvals, from the first task to the final sign-off.</p>
        </div>
        <div className="relative flex flex-wrap gap-3">
          {STEPS.map(([t, d, c]) => (
            <div key={t} className="flex min-w-[180px] flex-1 flex-col gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-3">
              <span className="text-xs font-bold tracking-wider" style={{ color: c }}>{t}</span>
              <span className="text-[13px] leading-snug text-white/90">{d}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="flex flex-[1_1_440px] items-center justify-center px-6 py-12 text-gray-900 relative max-[960px]:static">
        {site && (
          <a href={site} className="absolute right-4 top-4 inline-flex h-9 items-center gap-2 rounded-[10px] border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-700 hover:bg-gray-50 sm:right-6 sm:top-6 sm:h-10 sm:px-4 sm:text-sm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></svg>
            Home
          </a>
        )}
        <div className="flex w-full max-w-[380px] flex-col gap-5">
          {children}
          <p className="text-center text-xs text-gray-500">© {new Date().getFullYear()} Shree Gajanan Technologies Pvt Ltd</p>
        </div>
      </section>
    </div>
  );
}

export function AuthHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <KaaryaLogo size={44} bg="#1E3A8A" ring="#fff" />
      <h2 className="mt-2 text-[30px] font-bold tracking-tight">{title}</h2>
      <p className="text-[15px] text-gray-600">{sub}</p>
    </div>
  );
}
