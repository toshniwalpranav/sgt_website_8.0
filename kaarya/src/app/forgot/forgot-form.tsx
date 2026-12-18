"use client";

import { useActionState } from "react";
import { requestReset } from "@/lib/actions/auth";
import { FormMsg, Submit } from "@/components/form-bits";

export function ForgotForm() {
  const [state, action] = useActionState(requestReset, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="label">Work email
        <input name="email" type="email" autoComplete="username" required placeholder="name@company.com" className="input h-12" />
      </label>
      <FormMsg state={state} />
      <Submit className="h-12 w-full rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-[#1A3278]" pending="Sending…">Send reset link</Submit>
    </form>
  );
}
