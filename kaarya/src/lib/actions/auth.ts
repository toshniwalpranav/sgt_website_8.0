"use server";

import bcrypt from "bcryptjs";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { signIn, signOut, googleEnabled } from "@/auth";
import { db, users, invites, passwordResets } from "@/db";
import { passwordOk } from "@/lib/rules";
import { createResetLink } from "@/lib/reset";
import { hashToken, str, type Result } from "./helpers";

export async function loginWithGoogle() {
  if (!googleEnabled) redirect("/login");
  await signIn("google", { redirectTo: "/kaarya/board" });
}

export async function loginWithPassword(_: { error: string; email: string } | null, form: FormData) {
  const email = str(form.get("email")).toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your work email and password.", email };
  try {
    await signIn("credentials", { email, password, redirectTo: "/kaarya/board" });
    return null;
  } catch (e) {
    if ((e as { type?: string }).type === "CredentialsSignin") {
      return { error: "Wrong email or password, or your access has been removed.", email };
    }
    throw e; // successful sign-in redirects by throwing
  }
}

export async function logout() {
  await signOut({ redirectTo: "/kaarya/login" });
}

export async function acceptInvite(_: Result, form: FormData): Promise<Result> {
  const token = str(form.get("token"));
  const password = String(form.get("password") ?? "");
  if (!passwordOk(password)) return { error: "Use 8+ characters with upper and lower case letters and a number." };
  if (password !== String(form.get("confirm") ?? "")) return { error: "The passwords do not match." };
  const [inv] = await db.select().from(invites)
    .where(and(eq(invites.token, token), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())));
  if (!inv) return { error: "This invite has expired or was already used. Ask your admin for a new one." };
  const [exists] = await db.select().from(users).where(eq(users.email, inv.email));
  if (exists) return { error: "An account with this email already exists. Sign in instead." };
  await db.insert(users).values({
    name: inv.name, email: inv.email, passwordHash: await bcrypt.hash(password, 10),
    designation: inv.designation, responsibility: inv.responsibility,
    canCreate: inv.canCreate, canPerf: inv.canPerf, canAdmin: inv.canAdmin,
  });
  await db.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, inv.id));
  redirect(`/login?welcome=1&email=${encodeURIComponent(inv.email)}`);
}

export async function requestReset(_: Result, form: FormData): Promise<Result> {
  const email = str(form.get("email")).toLowerCase();
  if (!email.includes("@")) return { error: "Enter your work email." };
  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (u && u.active) await createResetLink(u.id, u.email, u.name);
  // Same answer either way, so nobody can find out which emails have accounts.
  return { ok: "If that email has a Kaarya account, a reset link is on its way. It works for 1 hour. No email? Ask your admin for a reset link." };
}

export async function resetPassword(_: Result, form: FormData): Promise<Result> {
  const token = str(form.get("token"));
  const password = String(form.get("password") ?? "");
  if (!passwordOk(password)) return { error: "Use 8+ characters with upper and lower case letters and a number." };
  if (password !== String(form.get("confirm") ?? "")) return { error: "The passwords do not match." };
  const [r] = await db.select().from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, hashToken(token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())));
  if (!r) return { error: "This link has expired or was already used. Ask for a new one." };
  const [u] = await db.select().from(users).where(eq(users.id, r.userId));
  if (!u || !u.active) return { error: "This account can't sign in. Contact your admin." };
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 10), sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, u.id));
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.userId, u.id));
  redirect(`/login?reset=1&email=${encodeURIComponent(u.email)}`);
}
