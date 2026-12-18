import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db, users, type User } from "@/db";

/**
 * The signed-in person, read fresh from the database on every request.
 * Removing someone's access or signing them out everywhere takes effect at once,
 * because their session must match the current `active` flag and session version.
 */
export async function currentUser(): Promise<User | null> {
  const session = await auth();
  const id = Number(session?.user?.id);
  if (!id) return null;
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (!u || !u.active) return null;
  if ((session?.user?.sv ?? 1) !== u.sessionVersion) return null;
  return u;
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login?signedout=1");
  return u;
}

export class Denied extends Error {}

export async function requirePerm(perm: "canCreate" | "canPerf" | "canAdmin"): Promise<User> {
  const u = await requireUser();
  if (!u[perm]) throw new Denied("You don't have permission to do that.");
  return u;
}
