import { and, eq, gt, isNull } from "drizzle-orm";
import Link from "next/link";
import { db, passwordResets } from "@/db";
import { hashToken } from "@/lib/actions/helpers";
import { AuthHead, AuthShell } from "@/components/auth-shell";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [r] = await db.select({ id: passwordResets.id }).from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, hashToken(token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())));
  return (
    <AuthShell>
      {r ? (
        <>
          <AuthHead title="Choose a new password" sub="You'll be signed out on your other devices" />
          <ResetForm token={token} />
        </>
      ) : (
        <>
          <AuthHead title="Link expired" sub="This reset link has expired or was already used" />
          <Link href="/forgot" className="flex h-12 items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white">Get a new link</Link>
        </>
      )}
    </AuthShell>
  );
}
