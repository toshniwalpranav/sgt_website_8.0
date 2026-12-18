"use client";

import { useActionState } from "react";
import { savePrefs } from "@/lib/actions/profile";
import { FormMsg, Submit } from "@/components/form-bits";

const TRIGGERS: [string, string][] = [
  ["assigned", "A story or task is assigned to me"],
  ["approval", "Approvals: my task is approved or sent back, or a task waits for my approval"],
  ["status", "Someone moves my task"],
  ["mentioned", "Someone @mentions me"],
  ["commented", "Someone comments on my story or task"],
  ["sprint", "A sprint starts or completes"],
  ["due", "My story is due tomorrow"],
  ["event", "I'm invited to a meeting"],
];

type P = { trigger: string; inApp: boolean; email: boolean; push: boolean };

export function PrefsForm({ prefs }: { prefs: P[] }) {
  const [state, action] = useActionState(savePrefs, null);
  const get = (t: string) => prefs.find((p) => p.trigger === t) ?? { inApp: true, email: true, push: true };
  return (
    <form action={action} className="card flex flex-col gap-4 p-5">
      <h2 className="font-semibold">What to notify me about</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr className="text-left text-xs text-gray-500"><th className="py-2 font-medium">When</th><th className="py-2 text-center font-medium">In app</th><th className="py-2 text-center font-medium">Email</th><th className="py-2 text-center font-medium">Push</th></tr></thead>
          <tbody>
            {TRIGGERS.map(([t, label]) => {
              const p = get(t);
              return (
                <tr key={t} className="border-t border-gray-100">
                  <td className="py-2.5 pr-3">{label}</td>
                  {(["inApp", "email", "push"] as const).map((k) => (
                    <td key={k} className="text-center"><input type="checkbox" name={`${t}.${k}`} defaultChecked={p[k]} aria-label={`${label}: ${k === "inApp" ? "in app" : k}`} className="h-4 w-4 accent-blue-600" /></td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <FormMsg state={state} />
      <div><Submit>Save</Submit></div>
    </form>
  );
}
