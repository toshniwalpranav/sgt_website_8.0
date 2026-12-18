import { redirect } from "next/navigation";
import { googleEnabled } from "@/auth";
import { loginWithGoogle } from "@/lib/actions/auth";
import { AuthHead, AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  "no-account": "No Kaarya account for that Google email. Ask your admin to add you.",
  inactive: "Your access has been removed. Contact your admin.",
};

type SP = { error?: string; welcome?: string; reset?: string; email?: string; signedout?: string; everywhere?: string; forgot?: string };

export default async function LoginPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  if (sp.forgot) redirect("/forgot"); // older website links
  const note = sp.welcome ? "Your account is ready. Sign in with your new password."
    : sp.reset ? "Password changed. Sign in with your new password."
    : sp.everywhere ? "You were signed out on all devices."
    : "";
  return (
    <AuthShell>
      <AuthHead title="Welcome back" sub="Sign in to your Kaarya workspace" />
      {note && <p role="status" className="rounded-[10px] bg-green-50 px-3 py-2.5 text-sm font-medium text-green-800">{note}</p>}
      {sp.error && <p role="alert" className="rounded-[10px] bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{ERRORS[sp.error] ?? "Sign-in failed. Try again."}</p>}
      {googleEnabled && (
        <>
          <form action={loginWithGoogle}>
            <button className="flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] border border-gray-300 bg-white text-[15px] font-semibold text-gray-800 hover:bg-gray-50">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Continue with Google
            </button>
          </form>
          <div className="flex items-center gap-3 text-[13px] text-gray-500"><span className="h-px flex-1 bg-gray-200" />or sign in with email<span className="h-px flex-1 bg-gray-200" /></div>
        </>
      )}
      <LoginForm email={sp.email ?? ""} />
      <p className="text-center text-sm text-gray-600">New to the team? Ask your admin for an invite.</p>
    </AuthShell>
  );
}
