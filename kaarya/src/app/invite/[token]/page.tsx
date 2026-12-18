import Link from "next/link";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, invites } from "@/db";
import { googleEnabled } from "@/auth";
import { AuthHead, AuthShell } from "@/components/auth-shell";
import { AcceptForm } from "./accept-form";

export const metadata = { title: "Join Kaarya" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv] = await db.select().from(invites)
    .where(and(eq(invites.token, token), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())));
  return (
    <AuthShell>
      {inv ? (
        <>
          <AuthHead title={`Welcome, ${inv.name.split(" ")[0]}`} sub={`Set a password for ${inv.email}`} />
          <p className="rounded-[10px] bg-blue-50 px-3 py-2.5 text-center text-sm text-blue-900">You&apos;re joining as <b>{inv.designation}</b>{inv.responsibility ? ` · ${inv.responsibility}` : ""}</p>
          <AcceptForm token={token} />
          {googleEnabled && <p className="text-center text-sm text-gray-600">Or <Link className="font-semibold text-blue-700 underline" href="/login">continue with Google</Link> using {inv.email}.</p>}
        </>
      ) : (
        <>
          <AuthHead title="Invite expired" sub="This invite has expired or was already used" />
          <p className="text-center text-sm text-gray-600">Ask your admin to resend it, or <Link href="/login" className="font-semibold text-blue-700 underline">sign in</Link> if you already set a password.</p>
        </>
      )}
    </AuthShell>
  );
}
