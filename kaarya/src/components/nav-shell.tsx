"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Sidebar on wide screens; a collapsible menu under the logo on phones. */
export function NavShell({ brand, mobileExtra, children }: { brand: React.ReactNode; mobileExtra?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <nav aria-label="Main" className="flex w-full flex-col gap-1 border-b border-gray-200 bg-white p-3 md:sticky md:top-0 md:h-screen md:w-[248px] md:border-b-0 md:border-r md:p-4">
      <div className="flex items-center justify-between">
        {brand}
        <span className="ml-auto mr-2 md:hidden">{mobileExtra}</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="main-menu"
          className="flex h-10 items-center gap-2 rounded-[10px] border border-gray-300 px-3 text-sm font-semibold text-gray-700 md:hidden">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          Menu
        </button>
      </div>
      <div id="main-menu" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
        className={`${open ? "flex" : "hidden"} min-h-0 flex-1 flex-col gap-1 pt-3 md:flex`}>{children}</div>
    </nav>
  );
}
