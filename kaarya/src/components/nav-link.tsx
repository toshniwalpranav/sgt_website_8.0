"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, exact = false }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link href={href}
      className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm ${active ? "bg-blue-50 font-semibold text-blue-700" : "font-medium text-gray-700 hover:bg-gray-100"}`}>
      {children}
    </Link>
  );
}

export function TabLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = path === href;
  return (
    <Link href={href}
      className={`border-b-2 px-1 pb-2.5 text-sm ${active ? "border-blue-600 font-semibold text-blue-700" : "border-transparent font-medium text-gray-600 hover:text-gray-900"}`}>
      {children}
    </Link>
  );
}
