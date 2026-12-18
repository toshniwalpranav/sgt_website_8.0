"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { deleteStory, updateStory } from "@/lib/actions/work";
import { PRIORITIES } from "@/lib/rules";
import { FormMsg, Submit } from "@/components/form-bits";

type S = { id: number; key: string; title: string; statement: string | null; description: string | null; points: number | null; priority: string; dueDate: string | null };

export function StoryEdit({ story: s }: { story: S }) {
  const [state, action] = useActionState(updateStory, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="storyId" value={s.id} />
      <label className="label">Title<input name="title" defaultValue={s.title} required className="input" /></label>
      <label className="label">Story statement<textarea name="statement" rows={2} defaultValue={s.statement ?? ""} className="input" /></label>
      <label className="label">Description<textarea name="description" rows={6} defaultValue={s.description ?? ""} className="input" /></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="label">Story points<input name="points" type="number" min={0} max={100} defaultValue={s.points ?? ""} className="input" /></label>
        <label className="label">Priority<select name="priority" defaultValue={s.priority} className="input">{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="label">Due date<input name="dueDate" type="date" defaultValue={s.dueDate ?? ""} className="input" /></label>
      </div>
      <FormMsg state={state} />
      <div className="flex gap-2"><Submit>Save story</Submit><Link href={`/stories/${s.key}`} className="btn">Done</Link></div>
    </form>
  );
}

export function DeleteStory({ storyId, storyKey }: { storyId: number; storyKey: string }) {
  const [sure, setSure] = useState(false);
  return (
    <section className="card flex flex-col gap-2 p-5">
      <h2 className="eyebrow">Delete story</h2>
      {!sure ? (
        <button onClick={() => setSure(true)} className="btn-danger self-start">Delete {storyKey}…</button>
      ) : (
        <form action={deleteStory} className="flex flex-col gap-2">
          <input type="hidden" name="storyId" value={storyId} />
          <p className="text-sm text-red-800">This deletes the story with all its tasks, files and messages. It can&apos;t be undone.</p>
          <div className="flex gap-2"><Submit className="btn-danger" pending="Deleting…">Yes, delete</Submit><button type="button" onClick={() => setSure(false)} className="btn">Keep it</button></div>
        </form>
      )}
    </section>
  );
}
