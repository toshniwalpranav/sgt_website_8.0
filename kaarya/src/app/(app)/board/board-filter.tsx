"use client";

import { useRouter } from "next/navigation";

export function BoardFilter({ isManager, focus, people }: { isManager: boolean; focus: number; people: { id: number; name: string }[] }) {
  const router = useRouter();
  if (isManager) {
    return (
      <label className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-gray-600">Show work of
        <select value={focus || ""} onChange={(e) => router.push(e.target.value ? `/board?person=${e.target.value}` : "/board")} className="input h-10 w-48">
          <option value="">Everyone</option>
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
    );
  }
  return (
    <button type="button" aria-pressed={!!focus} onClick={() => router.push(focus ? "/board" : "/board?mine=1")}
      className={`btn ${focus ? "border-blue-600 bg-blue-50 text-blue-700" : ""}`}>
      <span className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${focus ? "border-blue-600 bg-blue-600 text-white" : "border-gray-400"}`}>{focus ? "✓" : ""}</span>
      Only my work
    </button>
  );
}
