"use client";

import { useActionState } from "react";
import { acceptInvite } from "@/lib/actions/auth";
import { FormMsg, Submit } from "@/components/form-bits";
import { PasswordFields } from "@/components/password-fields";

export function AcceptForm({ token }: { token: string }) {
  const [state, action] = useActionState(acceptInvite, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <PasswordFields big newLabel="Choose a password" />
      <FormMsg state={state} />
      <Submit className="h-12 w-full rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-[#1A3278]" pending="Creating your account…">Create my account</Submit>
    </form>
  );
}
