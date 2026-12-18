"use client";

import { useActionState } from "react";
import { saveReview } from "@/lib/actions/profile";
import { FormMsg, Submit } from "@/components/form-bits";

export function ReviewForm({ userId, sprintId }: { userId: number; sprintId: number }) {
  const [state, action] = useActionState(saveReview, null);
  return (
    <form action={action} className="flex flex-col gap-3 border-t border-gray-100 pt-3">
      <input type="hidden" name="userId" value={userId} /><input type="hidden" name="sprintId" value={sprintId} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-gray-700">Sprint review</legend>
        <div className="flex flex-wrap gap-2">
          {["Excellent", "Good", "Needs improvement"].map((r) => (
            <label key={r} className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-3 text-sm has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50">
              <input type="radio" name="rating" value={r} required className="accent-blue-600" />{r}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="label">Note <span className="hint">Only people who can view performance see this</span><textarea name="note" rows={3} className="input" /></label>
      <FormMsg state={state} />
      <div><Submit>Save review</Submit></div>
    </form>
  );
}
