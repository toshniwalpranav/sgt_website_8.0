"use client";

import Link from "next/link";
import { useState } from "react";
import { markAllRead } from "@/lib/actions/profile";

type N = { id: number; title: string; body: string | null; url: string | null; readAt: Date | null; ago: string };

export function Bell({ items, unread }: { items: N[]; unread: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button aria-label={`Notifications, ${unread} unread`} onClick={() => setOpen(!open)}
        className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread > 0 && <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && <form action={markAllRead}><button className="text-xs font-medium text-blue-600">Mark all read</button></form>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="p-4 text-sm text-gray-500">You&apos;re all caught up.</p>}
            {items.map((n) => (
              <Link key={n.id} href={n.url ?? "/"} onClick={() => setOpen(false)} className="flex gap-3 border-b border-gray-100 px-4 py-3 hover:bg-gray-50">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-blue-600"}`} />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{n.title}</span>
                  {n.body && <span className="text-[13px] text-gray-600">{n.body}</span>}
                  <span className="text-xs text-gray-500">{n.ago}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
