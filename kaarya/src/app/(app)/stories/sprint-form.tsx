"use client";

import { useActionState } from "react";
import { createSprint } from "@/lib/actions/sprints";
import { FormMsg, Submit } from "@/components/form-bits";

export function SprintForm({ projectId }: { projectId: number }) {
  const [state, action] = useActionState(createSprint, null);
  return (
    <form action={action} className="card flex flex-col gap-3 p-4">
      <h2 className="font-semibold">Plan a new sprint</h2>
      <input type="hidden" name="projectId" value={projectId} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="label">Name<input name="name" placeholder="Sprint 15" className="input" /></label>
        <label className="label">Goal<input name="goal" placeholder="What should be done" className="input" /></label>
        <label className="label">Start date<input name="startDate" type="date" className="input" /></label>
        <label className="label">End date<input name="endDate" type="date" className="input" /></label>
      </div>
      <FormMsg state={state} />
      <div><Submit>Create sprint</Submit></div>
    </form>
  );
}
