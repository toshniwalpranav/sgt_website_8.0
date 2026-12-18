"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { decideTask, moveTask } from "@/lib/actions/work";
import { STATUS, STATUS_NAME, canEditTask, decisionAfterMove, isApprover, moveError, type Person } from "@/lib/rules";
import { pts } from "@/lib/format";
import { Avatar } from "@/components/avatar";

type T = {
  id: number; key: string; title: string; points: number; status: string; ownerId: number; decision: string | null;
  decidedBy: number | null; decisionNote: string | null; files: number; links: number;
};
type S = { id: number; key: string; title: string; priority: string; points: number | null; assignees: number[]; files: number; tasks: T[] };
type People = Record<number, { name: string; image: string | null }>;

const PRIO: Record<string, string> = { Highest: "text-red-700", High: "text-amber-700", Medium: "text-gray-600", Low: "text-gray-500" };
const DOT: Record<string, string> = { inprogress: "#2E90FA", review: "#F79009", done: "#17B26A" };

export function BoardGrid({ me, focus, people, stories, emptyText }: { me: Person; focus: number; people: People; stories: S[]; emptyText: string }) {
  const [items, setItems] = useState(stories);
  const [toast, setToast] = useState("");
  const [, start] = useTransition();
  useEffect(() => setItems(stories), [stories]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const patchTask = (id: number, fn: (t: T) => T) => setItems((prev) => prev.map((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)) })));

  function onDragEnd(e: DragEndEvent) {
    const id = Number(e.active.id);
    const [storyId, to] = String(e.over?.id ?? "").split(":");
    if (!to) return;
    const story = items.find((s) => s.tasks.some((t) => t.id === id));
    const t = story?.tasks.find((x) => x.id === id);
    if (!story || !t || t.status === to) return;
    if (Number(storyId) !== story.id) return setToast(`A task stays with its own story. Move it within the ${story.key} row.`);
    const err = moveError(me, t, to, people[t.ownerId]?.name);
    if (err) return setToast(err);
    setToast("");
    const before = t;
    patchTask(id, (x) => ({ ...x, status: to, decision: decisionAfterMove(x, to) }));
    start(async () => {
      const r = await moveTask(id, to);
      if (r.error) { setToast(r.error); patchTask(id, () => before); }
    });
  }

  function decide(t: T, d: "approve" | "changes", note?: string) {
    patchTask(t.id, (x) => (d === "approve" ? { ...x, decision: "approved", decidedBy: me.id } : { ...x, status: "inprogress", decision: "changes", decidedBy: me.id, decisionNote: note ?? null }));
    start(async () => {
      const r = await decideTask(t.id, d, note);
      if (r.error) setToast(r.error);
    });
  }

  const counts = STATUS.map((c) => items.reduce((a, s) => a + s.tasks.filter((t) => t.status === c && (!focus || t.ownerId === focus)).length, 0));

  return (
    <div className="flex flex-col gap-3">
      {toast && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>{toast}</span>
          <button onClick={() => setToast("")} className="font-semibold text-amber-900 underline">Dismiss</button>
        </div>
      )}
      {items.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold">{emptyText}</p>
          <p className="mt-1 text-sm text-gray-600">Stories appear here once a manager assigns them to this sprint.</p>
        </div>
      ) : (
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="card overflow-x-auto">
            <div className="min-w-[1040px]">
              <div className="grid grid-cols-[300px_repeat(3,minmax(240px,1fr))] border-b border-gray-200 bg-gray-50 text-[13px] font-semibold text-gray-700">
                <div className="px-4 py-3">Story <span className="font-normal text-gray-500">· set by the manager</span></div>
                {STATUS.map((c, i) => (
                  <div key={c} className="flex items-center gap-2 border-l border-gray-200 px-4 py-3">
                    <span className="h-2 w-2 rounded-full" style={{ background: DOT[c] }} />{STATUS_NAME[c]}
                    <span className="ml-auto rounded-full bg-white px-2 text-xs font-medium text-gray-600 ring-1 ring-gray-200">{counts[i]}</span>
                  </div>
                ))}
              </div>
              {items.map((s) => {
                const all = s.tasks;
                const done = all.filter((t) => t.status === "done");
                const total = all.reduce((a, t) => a + t.points, 0);
                const pct = total ? Math.round((done.reduce((a, t) => a + t.points, 0) / total) * 100) : 0;
                return (
                  <div key={s.id} className="grid grid-cols-[300px_repeat(3,minmax(240px,1fr))] border-b border-gray-200 last:border-b-0">
                    <Link href={`/stories/${s.key}`} className="flex flex-col gap-2.5 bg-[#FAFBFC] p-4 hover:bg-blue-50/50">
                      <span className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-blue-700">{s.key}</span>
                        <span className={`font-semibold ${PRIO[s.priority] ?? "text-gray-600"}`}>{s.priority}</span>
                        {s.points != null && <span className="ml-auto rounded-full bg-white px-2 py-0.5 font-medium text-gray-700 ring-1 ring-gray-200">{pts(s.points)}</span>}
                      </span>
                      <span className="text-[15px] font-semibold leading-snug text-gray-900">{s.title}</span>
                      <span className="flex flex-col gap-1">
                        <span className="block h-1.5 overflow-hidden rounded-full bg-gray-200"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? "#17B26A" : "#2563EB" }} /></span>
                        <span className="text-xs text-gray-600">{all.length ? `${done.length} of ${all.length} tasks done · ${pct}%` : "No tasks yet"}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="flex pl-1.5">{s.assignees.map((a, i) => <Avatar key={a} name={people[a]?.name} image={people[a]?.image} id={a} size={26} ring={i > 0} />)}</span>
                        {s.files > 0 && <span className="text-xs text-gray-500">{s.files} {s.files === 1 ? "document" : "documents"}</span>}
                      </span>
                    </Link>
                    {STATUS.map((c) => (
                      <Cell key={c} id={`${s.id}:${c}`} empty={c === "inprogress" ? "No tasks in progress" : "Drop tasks here"}>
                        {all.filter((t) => t.status === c && (!focus || t.ownerId === focus)).map((t) => (
                          <Card key={t.id} t={t} storyKey={s.key} me={me} people={people} onDecide={decide} />
                        ))}
                      </Cell>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </DndContext>
      )}
    </div>
  );
}

function Cell({ id, empty, children }: { id: string; empty: string; children: React.ReactNode[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`flex min-h-[130px] flex-col gap-2 border-l border-gray-200 p-3 transition-colors ${isOver ? "bg-blue-50 outline-2 -outline-offset-4 outline-blue-500 outline-dashed" : ""}`}>
      {children.length ? children : <span className="m-auto text-xs text-gray-400">{empty}</span>}
    </div>
  );
}

function Card({ t, storyKey, me, people, onDecide }: { t: T; storyKey: string; me: Person; people: People; onDecide: (t: T, d: "approve" | "changes", note?: string) => void }) {
  const editable = canEditTask(me, t);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: String(t.id), disabled: !editable });
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const owner = people[t.ownerId];
  const approved = t.decision === "approved";
  const canDecide = t.status === "review" && !approved && isApprover(me);
  const meta = [t.files ? `${t.files} file${t.files > 1 ? "s" : ""}` : "", t.links ? `${t.links} link${t.links > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation() };

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes} aria-roledescription={editable ? "Draggable task" : "Task"}
      className={`flex flex-col gap-2 rounded-[10px] border border-gray-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(16,24,40,.06)] ${isDragging ? "z-20 opacity-80 shadow-lg" : ""} ${editable ? "cursor-grab" : "cursor-default opacity-90"}`}>
      <Link href={`/stories/${storyKey}?task=${t.id}`} {...stop} className={`text-sm font-medium leading-snug hover:text-blue-700 ${t.status === "done" ? "text-gray-500 line-through" : ""}`}>{t.title}</Link>
      <div className="flex items-center gap-2 text-xs text-gray-600">
        <Avatar name={owner?.name} image={owner?.image} id={t.ownerId} size={22} />
        <span className="truncate">{owner?.name.split(" ")[0]}</span>
        <span className="text-gray-400">{t.key}</span>
        <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 font-medium">{pts(t.points)}</span>
      </div>
      {meta && <span className="text-xs text-gray-500">{meta}</span>}
      {t.status === "review" && approved && <Badge color="green" text={`Approved by ${people[t.decidedBy!]?.name ?? "a manager"}`} sub="Can be moved to Closed" />}
      {t.status === "review" && !approved && !canDecide && <Badge color="amber" text="Waiting for approval" sub="Manager, MD or Main Admin" />}
      {t.status === "done" && approved && <Badge color="green" text={`Approved by ${people[t.decidedBy!]?.name ?? "a manager"}`} />}
      {t.status === "inprogress" && t.decision === "changes" && <Badge color="red" text={`Changes requested by ${people[t.decidedBy!]?.name ?? "a manager"}`} sub={t.decisionNote ?? undefined} />}
      {canDecide && (
        <div {...stop} className="flex flex-col gap-1.5 rounded-lg bg-blue-50 p-2">
          <label className="text-xs font-semibold text-blue-900" htmlFor={`d-${t.id}`}>Review decision</label>
          {!asking ? (
            <select id={`d-${t.id}`} value="" onChange={(e) => { if (e.target.value === "approve") onDecide(t, "approve"); else if (e.target.value === "changes") setAsking(true); }}
              className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-sm">
              <option value="">Choose…</option>
              <option value="approve">Approve</option>
              <option value="changes">Request changes</option>
            </select>
          ) : (
            <div className="flex flex-col gap-1.5">
              <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change?" className="h-9 rounded-lg border border-blue-200 bg-white px-2 text-sm" />
              <div className="flex gap-1.5">
                <button onClick={() => { onDecide(t, "changes", note); setAsking(false); setNote(""); }} className="btn-primary h-8 px-3 text-xs">Send back</button>
                <button onClick={() => setAsking(false)} className="btn h-8 px-3 text-xs">Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Badge({ color, text, sub }: { color: "green" | "amber" | "red"; text: string; sub?: string }) {
  const c = { green: ["bg-green-50", "text-green-800", "bg-green-500", "✓"], amber: ["bg-amber-50", "text-amber-800", "bg-amber-500", "…"], red: ["bg-red-50", "text-red-800", "bg-red-500", "!"] }[color];
  return (
    <div className={`flex flex-col gap-0.5 rounded-lg px-2 py-1.5 ${c[0]}`}>
      <span className={`flex items-center gap-1.5 text-xs font-semibold ${c[1]}`}>
        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${c[2]}`}>{c[3]}</span>{text}
      </span>
      {sub && <span className="pl-[22px] text-[11px] text-gray-600">{sub}</span>}
    </div>
  );
}
