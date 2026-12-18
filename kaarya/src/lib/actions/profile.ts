"use server";

import bcrypt from "bcryptjs";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, users, perfReviews, notifications, pushSubscriptions, notificationPrefs, events, eventAttendees } from "@/db";
import { requirePerm, requireUser } from "@/lib/session";
import { isLeader, passwordOk } from "@/lib/rules";
import { notify } from "@/lib/notify";
import { signIn, signOut } from "@/auth";
import { guard, optInt, optStr, refresh, str, type Result } from "./helpers";

/* ---------- my profile ---------- */

export async function savePhoto(dataUrl: string): Promise<{ error?: string }> {
  const me = await requireUser();
  // The browser resizes the photo to 256×256 JPEG first, so it stays small (about 20–40 KB).
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) return { error: "That file isn't a supported image." };
  if (dataUrl.length > 300_000) return { error: "The photo is too large. Try a smaller picture." };
  await db.update(users).set({ image: dataUrl }).where(eq(users.id, me.id));
  refresh();
  return {};
}

export async function removePhoto() {
  const me = await requireUser();
  await db.update(users).set({ image: null }).where(eq(users.id, me.id));
  refresh();
}

export async function saveProfile(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requireUser();
    const phone = str(form.get("phone"));
    if (phone && !/^[+()\d\s-]{7,20}$/.test(phone)) return { error: "Enter a phone number with digits only, like +91 98220 11004." };
    await db.update(users).set({ phone: phone || null, timezone: str(form.get("timezone")) || me.timezone }).where(eq(users.id, me.id));
    refresh();
    return { ok: "Profile saved." };
  });
}

export async function changePassword(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requireUser();
    const current = String(form.get("current") ?? "");
    const next = String(form.get("password") ?? "");
    if (me.passwordHash) {
      if (!current) return { error: "Enter your current password." };
      if (!(await bcrypt.compare(current, me.passwordHash))) return { error: "Your current password is wrong." };
    }
    if (!passwordOk(next)) return { error: "Choose a stronger new password: 8+ characters, upper and lower case, and a number." };
    if (next !== String(form.get("confirm") ?? "")) return { error: "The new passwords do not match." };
    if (current && current === next) return { error: "The new password must be different from the current one." };
    await db.update(users).set({ passwordHash: await bcrypt.hash(next, 10), sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, me.id));
    // Other devices are now signed out; sign this one back in with the new password.
    await signIn("credentials", { email: me.email, password: next, redirectTo: "/kaarya/profile?pw=1" });
    return null;
  });
}

export async function signOutEverywhere() {
  const me = await requireUser();
  await db.update(users).set({ sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, me.id));
  await signOut({ redirectTo: "/kaarya/login?everywhere=1" });
}

/* ---------- performance reviews ---------- */

export async function saveReview(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requirePerm("canPerf");
    const userId = Number(form.get("userId"));
    const rating = str(form.get("rating"));
    if (!["Excellent", "Good", "Needs improvement"].includes(rating)) return { error: "Pick a rating." };
    const [u] = await db.select().from(users).where(eq(users.id, userId));
    if (!u || isLeader(u)) return { error: "Employee not found." };
    await db.insert(perfReviews).values({ userId, sprintId: optInt(form.get("sprintId")), rating, note: optStr(form.get("note")), reviewerId: me.id });
    refresh();
    return { ok: `Review saved for ${u.name}.` };
  });
}

/* ---------- calendar ---------- */

export async function createEvent(_: Result, form: FormData): Promise<Result> {
  return guard(async () => {
    const me = await requireUser();
    const date = str(form.get("date"));
    const time = str(form.get("time")) || "10:00";
    const duration = Math.min(600, Math.max(15, Number(str(form.get("duration")) || "30")));
    const title = str(form.get("title"));
    if (!title) return { error: "Give the meeting a title." };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Pick a date and time." };
    const meetingUrl = optStr(form.get("meetingUrl"));
    if (meetingUrl && !/^https?:\/\//.test(meetingUrl)) return { error: "The meeting link must start with https://" };
    const startsAt = new Date(`${date}T${time}:00+05:30`); // IST
    const endsAt = new Date(startsAt.getTime() + duration * 60000);
    const [ev] = await db.insert(events).values({
      projectId: optInt(form.get("projectId")), title, description: optStr(form.get("description")),
      startsAt, endsAt, meetingUrl, createdBy: me.id,
    }).returning();
    const attendees = [...new Set(form.getAll("attendees").map(Number).filter(Boolean))];
    const all = [...new Set([...attendees, me.id])];
    await db.insert(eventAttendees).values(all.map((userId) => ({ eventId: ev.id, userId, response: userId === me.id ? "accepted" : "pending" })));
    const when = startsAt.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    await notify(attendees, { type: "event", title: `Invite: ${title}`, body: `${when} · from ${me.name}`, url: `/calendar?m=${date.slice(0, 7)}` }, me.id);
    refresh();
    return { ok: "Meeting added." };
  });
}

export async function respondEvent(form: FormData) {
  const me = await requireUser();
  const response = str(form.get("response")) === "declined" ? "declined" : "accepted";
  await db.update(eventAttendees).set({ response })
    .where(and(eq(eventAttendees.eventId, Number(form.get("eventId"))), eq(eventAttendees.userId, me.id)));
  refresh();
}

export async function deleteEvent(form: FormData) {
  const me = await requireUser();
  const [ev] = await db.select().from(events).where(eq(events.id, Number(form.get("eventId"))));
  if (ev && (ev.createdBy === me.id || me.canAdmin)) await db.delete(events).where(eq(events.id, ev.id));
  refresh();
}

/* ---------- notifications ---------- */

export async function markAllRead() {
  const me = await requireUser();
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, me.id), isNull(notifications.readAt)));
  refresh();
}

export async function savePushSubscription(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const me = await requireUser();
  if (!/^https:\/\//.test(sub.endpoint)) return;
  await db.insert(pushSubscriptions)
    .values({ userId: me.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: me.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
}

export async function removePushSubscription(endpoint: string) {
  const me = await requireUser();
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, me.id)));
}

export async function savePrefs(_: Result, form: FormData): Promise<Result> {
  const me = await requireUser();
  const triggers = ["assigned", "approval", "status", "mentioned", "commented", "sprint", "due", "event"];
  for (const t of triggers) {
    const values = { inApp: form.get(`${t}.inApp`) === "on", email: form.get(`${t}.email`) === "on", push: form.get(`${t}.push`) === "on" };
    await db.insert(notificationPrefs).values({ userId: me.id, trigger: t, ...values })
      .onConflictDoUpdate({ target: [notificationPrefs.userId, notificationPrefs.trigger], set: values });
  }
  refresh();
  return { ok: "Notification settings saved." };
}

export async function sendTestPush() {
  const me = await requireUser();
  await notify([me.id], { type: "status", title: "Test notification", body: "Push notifications are working.", url: "/settings" });
}
