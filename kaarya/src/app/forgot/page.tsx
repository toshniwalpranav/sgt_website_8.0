import Link from "next/link";
import { AuthHead, AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "./forgot-form";

export const metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <AuthShell>
      <AuthHead title="Forgot password?" sub="We'll email you a link to choose a new one" />
      <ForgotForm />
      <p className="text-center text-sm text-gray-600"><Link href="/login" className="font-semibold text-blue-700 underline">Back to sign in</Link></p>
    </AuthShell>
  );
}
