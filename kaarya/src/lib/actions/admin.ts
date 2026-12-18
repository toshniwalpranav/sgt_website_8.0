"use server";

import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, users, invites, projects } from "@/db";
import { requirePerm, requireUser } from "@/lib/session";
import { DESIG_DEFAULTS, canManage, grantableDesignations } from "@/lib/rules";
import { emailReady, escapeHtml, sendEmail } from "@/lib/notify";
import { createResetLink } from "@/lib/reset";
import { appUrl, guard, newToken, optStr, refresh, str, type Result } from "./helpers";

/** Why a link is shown instead of emailed. */
const noEmail = () => (emailReady()
  ? "The email could not be sent (check GMAIL_USER and GMAIL_APP_PASSWORD in Vercel)."
  : "Email isn't set up yet.");

async function inviteEmail(email: string, name: string, from: string, token: string) {
  const link = `${appUrl()}/invite/${token}`;
  const sent = await sendEmail(email, `${from} added you to Kaarya`,
    `<p>Hi ${escapeHtml(name)},</p><p>${escapeHtml(from)} added you to Kaarya, the Shree Gajanan Technologies work portal.</p>` +
    `<p><a href="${link}">Set your password and sign in</a>. The link works for 7 days.</p>`);
  return { link, sent };
}

export async function inviteEmployee(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requirePerm("canAdmin");
    const name = str(form.get("name"));
    const email = str(form.get("email")).toLowerCase();
    const designation = str(form.get("designation"));
    if (name.length < 2) return { error: "Enter the employee's full name." };
    if (!z.string().email().safeParse(email).success) return { error: "Enter a valid work email." };
    if (!grantableDesignations(me).includes(designation as never)) return { error: "You can't give that designation." };
    const [exists] = await db.select().from(users).where(eq(users.email, email));
    if (exists) return { error: "Someone with that email already has an account." };
    const [pending] = await db.select().from(invites)
      .where(and(eq(invites.email, email), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())));
    if (pending) return { error: "That email already has an invite waiting. Use Resend in the invite list." };
    const token = newToken();
    await db.insert(invites).values({
      email, name, designation, responsibility: optStr(form.get("responsibility")),
      canCreate: form.get("canCreate") === "on", canPerf: form.get("canPerf") === "on", canAdmin: form.get("canAdmin") === "on",
      token, invitedBy: me.id, expiresAt: new Date(Date.now() + 7 * 864e5),
    });
    const { link, sent } = await inviteEmail(email, name, me.name, token);
    refresh();
    return sent
      ? { ok: `Invite emailed to ${email}. The link works for 7 days.` }
      : { ok: `${name} was added. ${noEmail()} Copy this invite link and send it to them (works for 7 days):`, link };
  });
}

export async function resendInvite(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requirePerm("canAdmin");
    const [inv] = await db.select().from(invites).where(and(eq(invites.id, Number(form.get("inviteId"))), isNull(invites.acceptedAt)));
    if (!inv) return { error: "That invite was already used." };
    const token = newToken();
    await db.update(invites).set({ token, expiresAt: new Date(Date.now() + 7 * 864e5) }).where(eq(invites.id, inv.id));
    const { link, sent } = await inviteEmail(inv.email, inv.name, me.name, token);
    refresh();
    return sent ? { ok: `A new 7-day invite was emailed to ${inv.email}.` } : { ok: `${noEmail()} New invite link for ${inv.name} (works for 7 days):`, link };
  });
}

export async function cancelInvite(form: FormData) {
  await requirePerm("canAdmin");
  await db.delete(invites).where(and(eq(invites.id, Number(form.get("inviteId"))), isNull(invites.acceptedAt)));
  refresh();
}

async function managed(form: FormData) {
  const me = await requirePerm("canAdmin");
  const [other] = await db.select().from(users).where(eq(users.id, Number(form.get("userId"))));
  if (!other) throw new Error("Employee not found.");
  if (!canManage(me, other)) throw new Error(other.id === me.id ? "Another admin must change your own access." : "This person is senior to you.");
  return { me, other };
}

export async function updateEmployee(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const { me, other } = await managed(form);
    const designation = str(form.get("designation")) || other.designation;
    if (designation !== other.designation && !grantableDesignations(me).includes(designation as never)) {
      return { error: "You can't give that designation." };
    }
    const d = DESIG_DEFAULTS[designation] ?? [false, false, false];
    const changedDesig = designation !== other.designation;
    await db.update(users).set({
      designation,
      responsibility: optStr(form.get("responsibility")),
      phone: optStr(form.get("phone")),
      // A new designation brings its default permissions; otherwise keep the boxes as ticked.
      canCreate: changedDesig ? d[0] : form.get("canCreate") === "on",
      canPerf: changedDesig ? d[1] : form.get("canPerf") === "on",
      canAdmin: changedDesig ? d[2] : form.get("canAdmin") === "on",
    }).where(eq(users.id, other.id));
    refresh();
    return { ok: changedDesig ? `${other.name} is now ${designation}, with that designation's default permissions.` : "Changes saved." };
  });
}

export async function setAccess(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const { other } = await managed(form);
    const on = str(form.get("active")) === "1";
    await db.update(users).set({ active: on, ...(on ? {} : { sessionVersion: sql`${users.sessionVersion} + 1` }) })
      .where(eq(users.id, other.id));
    refresh();
    return { ok: on ? `${other.name} can sign in again.` : `${other.name} was signed out and can no longer sign in. Their work stays.` };
  });
}

export async function sendResetLink(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const { other } = await managed(form);
    if (!other.active) return { error: "Grant access first." };
    const { link, sent } = await createResetLink(other.id, other.email, other.name);
    return sent
      ? { ok: `A password reset link was emailed to ${other.email}. It works for 1 hour.` }
      : { ok: `${noEmail()} Send this reset link to ${other.name} yourself (works for 1 hour, once):`, link };
  });
}

/* ---------- projects ---------- */

export async function createProject(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    await requirePerm("canAdmin");
    const key = str(form.get("key")).toUpperCase();
    const name = str(form.get("name"));
    if (!/^[A-Z]{2,5}$/.test(key)) return { error: "Key must be 2–5 letters, like SGT." };
    if (!name) return { error: "Enter a project name." };
    const [dupe] = await db.select().from(projects).where(eq(projects.key, key));
    if (dupe) return { error: "That key is already used." };
    await db.insert(projects).values({ key, name, description: optStr(form.get("description")) });
    (await cookies()).set("kaarya_project", key, { path: "/", maxAge: 365 * 864e2, sameSite: "lax" });
    refresh();
    return { ok: `Project ${name} created.` };
  });
}

export async function switchProject(form: FormData) {
  await requireUser();
  const key = str(form.get("key")).toUpperCase();
  (await cookies()).set("kaarya_project", key, { path: "/", maxAge: 365 * 864e2, sameSite: "lax" });
  redirect("/board");
}
