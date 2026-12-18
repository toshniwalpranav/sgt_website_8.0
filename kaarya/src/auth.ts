import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { authConfig } from "./auth.config";
import { db, users, invites } from "./db";

declare module "next-auth" {
  interface Session {
    user: { id: string; sv: number; name?: string | null; email?: string | null; image?: string | null };
  }
}

// Google sign-in turns on only when both keys are set, so the app works without them.
export const googleEnabled = !!process.env.AUTH_GOOGLE_ID && !!process.env.AUTH_GOOGLE_SECRET;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...(googleEnabled ? [Google] : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const email = String(raw?.email ?? "").trim().toLowerCase();
        const password = String(raw?.password ?? "");
        if (!email || !password) return null;
        const [u] = await db.select().from(users).where(eq(users.email, email));
        if (!u || !u.active || !u.passwordHash) return null;
        const ok = await bcrypt.compare(password, u.passwordHash);
        return ok ? { id: String(u.id), name: u.name, email: u.email } : null;
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    // Google sign-in is allowed only for existing people or people with a valid invite.
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;
      const email = user.email?.toLowerCase();
      if (!email) return false;
      const [existing] = await db.select().from(users).where(eq(users.email, email));
      if (existing) return existing.active ? true : "/login?error=inactive";
      const [inv] = await db.select().from(invites)
        .where(and(eq(invites.email, email), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())));
      if (!inv) return "/login?error=no-account";
      await db.insert(users).values({
        name: inv.name || user.name || email, email,
        designation: inv.designation, responsibility: inv.responsibility,
        canCreate: inv.canCreate, canPerf: inv.canPerf, canAdmin: inv.canAdmin,
      });
      await db.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, inv.id));
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const [u] = await db.select().from(users).where(eq(users.email, user.email.toLowerCase()));
        if (u) {
          token.uid = u.id;
          token.sv = u.sessionVersion;
          token.name = u.name;
          token.picture = null; // photos can be large; read them from the database instead
          await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
        }
      }
      return token;
    },
  },
});
