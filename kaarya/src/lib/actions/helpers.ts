import { createHash, randomBytes } from "crypto";
import { revalidatePath } from "next/cache";

export type Result = { ok?: string; error?: string; link?: string } | null;

export const refresh = () => revalidatePath("/", "layout");
export const str = (v: FormDataEntryValue | null | undefined) => (v == null || typeof v !== "string" ? "" : v.trim());
export const optStr = (v: FormDataEntryValue | null | undefined) => str(v) || null;
export const optInt = (v: FormDataEntryValue | null | undefined) => {
  const n = Number(str(v));
  return str(v) && Number.isFinite(n) ? Math.trunc(n) : null;
};

export const newToken = () => randomBytes(32).toString("hex");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const appUrl = () => (process.env.APP_URL ?? process.env.AUTH_URL ?? "").replace(/\/$/, "");

/** Turns a thrown permission error into a message for the form. */
export async function guard(fn: () => Promise<Result>): Promise<Result> {
  try {
    return await fn();
  } catch (e) {
    const err = e as { digest?: string; message?: string };
    if (err.digest?.startsWith("NEXT_REDIRECT") || err.digest?.startsWith("NEXT_NOT_FOUND")) throw e;
    return { error: err.message || "Something went wrong. Try again." };
  }
}
