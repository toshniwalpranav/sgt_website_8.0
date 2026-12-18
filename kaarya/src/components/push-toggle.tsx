"use client";

import { useEffect, useState } from "react";
import { withBase } from "@/lib/base";
import { savePushSubscription, removePushSubscription, sendTestPush } from "@/lib/actions/profile";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function PushToggle() {
  const [state, setState] = useState<"loading" | "unsupported" | "denied" | "off" | "on">("loading");
  const [msg, setMsg] = useState("");
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !key) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.register(withBase("/sw.js"), { scope: withBase("/") });
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })();
  }, [key]);

  async function enable() {
    setMsg("");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
    const reg = await navigator.serviceWorker.register(withBase("/sw.js"), { scope: withBase("/") });
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key!) });
    const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
    await savePushSubscription({ endpoint: json.endpoint, keys: json.keys });
    setState("on");
  }

  async function disable() {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await removePushSubscription(sub.endpoint); await sub.unsubscribe(); }
    setState("off");
  }

  if (state === "loading") return <p className="text-sm text-gray-500">Checking this browser…</p>;
  if (state === "unsupported") return <p className="text-sm text-gray-600">This browser doesn&apos;t support push notifications, or push isn&apos;t configured on the server. On iPhone, first add Kaarya to your Home Screen.</p>;
  if (state === "denied") return <p className="text-sm text-gray-600">Notifications are blocked for this site. Allow them in your browser&apos;s site settings, then reload.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {state === "on" ? (
        <>
          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">On for this device</span>
          <button className="btn h-9" onClick={async () => { await sendTestPush(); setMsg("Test sent. It should appear in a few seconds."); }}>Send a test</button>
          <button className="btn h-9" onClick={disable}>Turn off</button>
        </>
      ) : (
        <button className="btn-primary" onClick={enable}>Turn on push notifications</button>
      )}
      {msg && <span className="text-sm text-gray-600">{msg}</span>}
    </div>
  );
}
