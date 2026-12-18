import { eq } from "drizzle-orm";
import { db, notificationPrefs } from "@/db";
import { requireUser } from "@/lib/session";
import { PushToggle } from "@/components/push-toggle";
import { PageHead } from "@/components/page-head";
import { PrefsForm } from "./prefs-form";

export const metadata = { title: "Notifications" };

export default async function SettingsPage() {
  const me = await requireUser();
  const prefs = await db.select().from(notificationPrefs).where(eq(notificationPrefs.userId, me.id));
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHead title="Notifications" />
      <section className="card p-5">
        <h2 className="font-semibold">Push notifications on this device</h2>
        <p className="mb-3 mt-1 text-sm text-gray-600">Get alerts from your browser even when Kaarya isn&apos;t open. Turn this on separately on each device.</p>
        <PushToggle />
      </section>
      <PrefsForm prefs={prefs.map((p) => ({ trigger: p.trigger, inApp: p.inApp, email: p.email, push: p.push }))} />
    </div>
  );
}
