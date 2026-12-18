import type { NextAuthConfig } from "next-auth";

// Edge-safe part of the auth config, used by middleware (no database here).
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      const isPublic =
        path.startsWith("/login") ||
        path.startsWith("/invite") ||
        path.startsWith("/forgot") ||
        path.startsWith("/reset") ||
        path.startsWith("/api/auth") ||
        path.startsWith("/api/cron");
      if (isPublic) return true;
      return !!auth?.user;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.uid ?? "");
        session.user.sv = Number(token.sv ?? 1);
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
