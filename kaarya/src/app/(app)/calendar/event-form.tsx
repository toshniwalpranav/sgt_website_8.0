"use client";

import { useActionState } from "react";
import { createEvent } from "@/lib/actions/profile";
import { FormMsg, Submit } from "@/components/form-bits";

export function EventForm({ today, people }: { today: string; people: { id: number; name: string }[] }) {
  const [state, action] = useActionState(createEvent, null);
  return (
    <form action={action} className="card grid min-w-0 flex-[2_1_520px] gap-4 p-5 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">New meeting</h2>
      <label className="label sm:col-span-2">Title<input name="title" required className="input" placeholder="Sprint review" /></label>
      <label className="label">Date<input name="date" type="date" required defaultValue={today} className="input" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Time (IST)<input name="time" type="time" defaultValue="10:00" className="input" /></label>
        <label className="label">Minutes<input name="duration" type="number" min={15} step={15} defaultValue={30} className="input" /></label>
      </div>
      <label className="label sm:col-span-2">Meeting link <span className="hint">Google Meet, Zoom or Teams</span><input name="meetingUrl" type="url" className="input" placeholder="https://meet.google.com/…" /></label>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-semibold text-gray-700">Invite</legend>
        <div className="flex flex-wrap gap-2">
          {people.map((u) => (
            <label key={u.id} className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-3 text-sm has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50">
              <input type="checkbox" name="attendees" value={u.id} className="h-4 w-4 accent-blue-600" />{u.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="label sm:col-span-2">Notes<textarea name="description" rows={2} className="input" /></label>
      <div className="sm:col-span-2"><FormMsg state={state} /></div>
      <div><Submit>Add meeting</Submit></div>
    </form>
  );
}
