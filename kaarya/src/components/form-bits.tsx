"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import type { Result } from "@/lib/actions/helpers";

export function Submit({ children, className = "btn-primary", pending: pendingText }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending ? pendingText ?? "Saving…" : children}</button>;
}

/** Shows the result of a form: green for success (with an optional link to copy), red for an error. */
export function FormMsg({ state }: { state: Result }) {
  const [copied, setCopied] = useState(false);
  if (!state || (!state.ok && !state.error)) return null;
  if (state.error) return <p role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{state.error}</p>;
  return (
    <div role="status" className="flex flex-col gap-2 rounded-[10px] bg-green-50 px-3 py-2.5 text-sm text-green-800">
      <span className="font-medium">{state.ok}</span>
      {state.link && (
        <span className="flex flex-wrap items-center gap-2">
          <input readOnly value={state.link} aria-label="Link to copy" onFocus={(e) => e.currentTarget.select()} className="input h-9 min-w-0 flex-1 text-xs" />
          <button type="button" className="btn h-9" onClick={async () => { try { await navigator.clipboard.writeText(state.link!); setCopied(true); } catch {} }}>
            {copied ? "Copied" : "Copy link"}
          </button>
        </span>
      )}
    </div>
  );
}
