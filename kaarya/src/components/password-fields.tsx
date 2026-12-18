"use client";

import { useState } from "react";
import { passwordScore } from "@/lib/rules";

const HINT = ["Too short", "Weak: add upper and lower case letters", "Fair: add a number", "Good: a symbol or 12+ characters makes it strong", "Strong password"];
const COLOR = ["#F04438", "#F04438", "#F79009", "#2E90FA", "#17B26A"];

/** New password + confirm, with a live strength bar. */
export function PasswordFields({ big = false, newLabel = "New password" }: { big?: boolean; newLabel?: string }) {
  const [pw, setPw] = useState("");
  const score = passwordScore(pw);
  const h = big ? "input h-12" : "input";
  return (
    <>
      <label className="label">{newLabel}
        <input name="password" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} className={h} />
      </label>
      <div className="-mt-2 flex flex-col gap-1.5" aria-live="polite">
        <span className="block h-1.5 overflow-hidden rounded-full bg-gray-100">
          <span className="block h-full rounded-full transition-all" style={{ width: `${score * 25}%`, background: COLOR[score] }} />
        </span>
        <span className="text-xs text-gray-600">{pw ? HINT[score] : "Use at least 8 characters with upper and lower case letters and a number."}</span>
      </div>
      <label className="label">Confirm new password
        <input name="confirm" type="password" autoComplete="new-password" required className={h} />
      </label>
    </>
  );
}
