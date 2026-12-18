"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginWithPassword } from "@/lib/actions/auth";
import { Submit } from "@/components/form-bits";

export function LoginForm({ email }: { email: string }) {
  const [state, action] = useActionState(loginWithPassword, null);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <label className="label">Work email
        <input name="email" type="email" autoComplete="username" required defaultValue={state?.email ?? email} placeholder="name@company.com" className="input h-12" />
      </label>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="text-sm font-semibold text-gray-700">Password</label>
          <Link href="/forgot" className="text-[13px] font-medium text-blue-700 underline">Forgot password?</Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Your password" className="input h-12" />
      </div>
      {state?.error && <p role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{state.error}</p>}
      <Submit className="h-12 w-full rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-[#1A3278] disabled:opacity-60" pending="Signing in…">Sign in</Submit>
    </form>
  );
}
