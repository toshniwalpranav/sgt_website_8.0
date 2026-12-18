import { db, passwordResets } from "@/db";
import { escapeHtml, sendEmail } from "@/lib/notify";
import { appUrl, hashToken, newToken } from "@/lib/actions/helpers";

// Not a server action on purpose: only trusted server code may create reset links.
/** Creates a 1-hour reset link for a person and emails it. Returns the link (shown to admins when email is off). */
export async function createResetLink(userId: number, email: string, name: string) {
  const token = newToken();
  await db.insert(passwordResets).values({ userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3600e3) });
  const link = `${appUrl()}/reset/${token}`;
  const sent = await sendEmail(email, "Reset your Kaarya password",
    `<p>Hi ${escapeHtml(name)},</p><p><a href="${link}">Choose a new Kaarya password</a>. The link works for 1 hour and only once.</p><p>If you didn't ask for this, you can ignore this email.</p>`);
  return { link, sent };
}

