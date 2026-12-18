import webpush from "web-push";
import nodemailer from "nodemailer";
import { and, eq, inArray } from "drizzle-orm";
import { db, notifications, pushSubscriptions, users, notificationPrefs } from "@/db";

export type Trigger = "assigned" | "mentioned" | "commented" | "status" | "approval" | "sprint" | "due" | "event";

type Payload = { type: Trigger; title: string; body?: string; url?: string };

const vapidReady =
  !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;
if (vapidReady) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
}

// Email goes out through the same Gmail account the website uses (GMAIL_USER + GMAIL_APP_PASSWORD).
// Resend (RESEND_API_KEY + EMAIL_FROM) still works as an alternative if you ever prefer it.
const gmailReady = () => !!process.env.GMAIL_USER && !!process.env.GMAIL_APP_PASSWORD;
const resendReady = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;

/** True when invite and reset emails can be sent. Without it, links are shown to the admin to copy. */
export const emailReady = () => gmailReady() || resendReady();

let mailer: nodemailer.Transporter | null = null;
const getMailer = () => (mailer ??= nodemailer.createTransport({
  service: "gmail",
  auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s/g, "") },
}));

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    if (gmailReady()) {
      await getMailer().sendMail({ from: `"Kaarya · Shree Gajanan Technologies" <${process.env.GMAIL_USER}>`, to, subject, html });
      return true;
    }
    if (resendReady()) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
      });
      if (!r.ok) throw new Error(`Resend ${r.status}`);
      return true;
    }
  } catch (e) {
    console.error("email failed", e);
  }
  return false;
}

/** Sends one notification to each user: in-app always (unless turned off), plus push and email per their settings. */
export async function notify(userIds: (number | null | undefined)[], p: Payload, exceptUserId?: number) {
  const wanted = [...new Set(userIds.filter((x): x is number => !!x && x !== exceptUserId))];
  if (wanted.length === 0) return;
  const ids = (await db.select({ id: users.id }).from(users).where(and(inArray(users.id, wanted), eq(users.active, true)))).map((u) => u.id);
  if (ids.length === 0) return;

  const prefs = await db
    .select()
    .from(notificationPrefs)
    .where(and(inArray(notificationPrefs.userId, ids), eq(notificationPrefs.trigger, p.type)));
  const pref = (id: number) => prefs.find((x) => x.userId === id) ?? { inApp: true, email: true, push: true };

  const inAppIds = ids.filter((id) => pref(id).inApp);
  if (inAppIds.length) {
    await db.insert(notifications).values(
      inAppIds.map((userId) => ({ userId, type: p.type, title: p.title, body: p.body, url: p.url })),
    );
  }

  const pushIds = ids.filter((id) => pref(id).push);
  if (vapidReady && pushIds.length) {
    const subs = await db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, pushIds));
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ title: p.title, body: p.body ?? "", url: p.url ?? "/" }),
          );
        } catch (err: unknown) {
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) {
            await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
          }
        }
      }),
    );
  }

  const emailIds = ids.filter((id) => pref(id).email);
  if (emailIds.length && emailReady()) {
    const people = await db.select({ email: users.email }).from(users).where(and(inArray(users.id, emailIds), eq(users.active, true)));
    const link = p.url ? `${process.env.APP_URL ?? ""}${p.url}` : process.env.APP_URL ?? "";
    await Promise.all(
      people.map((u) =>
        sendEmail(u.email, p.title, `<p>${escapeHtml(p.body ?? "")}</p><p><a href="${link}">Open in Kaarya</a></p>`),
      ),
    );
  }
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
