import { FormMsg, Submit } from "../ui.jsx";
import { useEffect, useState } from "react";
import { api, useData, useForm } from "../api.js";
import { Loading, PageHead } from "../ui.jsx";
const TRIGGERS = [
  ["assigned", "A story or task is assigned to me"],
  ["approval", "Approvals: my task is approved or sent back, or a task waits for my approval"],
  ["status", "Someone moves my task"],
  ["mentioned", "Someone @mentions me"],
  ["commented", "Someone comments on my story or task"],
  ["sprint", "A sprint starts or completes"],
  ["due", "My story is due tomorrow"],
  ["event", "I'm invited to a meeting"]
];
function PrefsForm({ prefs }) {
  const fm = useForm((fd) => api("/prefs", { method: "PUT", json: TRIGGERS.map(([t]) => ({ trigger: t, inApp: fd.get(`${t}.inApp`) === "on", email: fd.get(`${t}.email`) === "on", push: fd.get(`${t}.push`) === "on" })) }));
  const state = fm.state;
  const get = (t) => prefs.find((p) => p.trigger === t) ?? { inApp: true, email: true, push: true };
  return <form onSubmit={fm.onSubmit} className="card flex flex-col gap-4 p-5">
      <h2 className="font-semibold">What to notify me about</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr className="text-left text-xs text-gray-500"><th className="py-2 font-medium">When</th><th className="py-2 text-center font-medium">In app</th><th className="py-2 text-center font-medium">Email</th><th className="py-2 text-center font-medium">Push</th></tr></thead>
          <tbody>
            {TRIGGERS.map(([t, label]) => {
    const p = get(t);
    return <tr key={t} className="border-t border-gray-100">
                  <td className="py-2.5 pr-3">{label}</td>
                  {["inApp", "email", "push"].map((k) => <td key={k} className="text-center"><input type="checkbox" name={`${t}.${k}`} defaultChecked={p[k]} aria-label={`${label}: ${k === "inApp" ? "in app" : k}`} className="h-4 w-4 accent-blue-600" /></td>)}
                </tr>;
  })}
          </tbody>
        </table>
      </div>
      <FormMsg state={state} />
      <div><Submit pending={fm.pending}>Save</Submit></div>
    </form>;
}

function urlB64(base64) {
  const padding = "=".repeat((4 - base64.length % 4) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
const SW = "/kaarya/sw.js";

function PushToggle({ vapidKey }) {
  const [state, setState] = useState("loading");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    (async () => {
      try {
        if (!("serviceWorker" in navigator) || !("PushManager" in window) || !vapidKey) return setState("unsupported");
        if (Notification.permission === "denied") return setState("denied");
        const reg = await navigator.serviceWorker.register(SW, { scope: "/kaarya/" });
        setState((await reg.pushManager.getSubscription()) ? "on" : "off");
      } catch { setState("unsupported"); }
    })();
  }, [vapidKey]);
  async function enable() {
    setMsg("");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
    const reg = await navigator.serviceWorker.register(SW, { scope: "/kaarya/" });
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(vapidKey) });
    await api("/push", { method: "POST", json: sub.toJSON() });
    setState("on");
  }
  async function disable() {
    const reg = await navigator.serviceWorker.getRegistration("/kaarya/");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await api("/push/remove", { method: "POST", json: { endpoint: sub.endpoint } }); await sub.unsubscribe(); }
    setState("off");
  }
  if (state === "loading") return <p className="text-sm text-gray-500">Checking this browser…</p>;
  if (state === "unsupported") return <p className="text-sm text-gray-600">This browser doesn&apos;t support push notifications, or push isn&apos;t set up on the server yet. On iPhone, first add Kaarya to your Home Screen.</p>;
  if (state === "denied") return <p className="text-sm text-gray-600">Notifications are blocked for this site. Allow them in your browser&apos;s site settings, then reload.</p>;
  return <div className="flex flex-wrap items-center gap-3">
      {state === "on" ? <>
          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">On for this device</span>
          <button className="btn h-9" onClick={async () => { await api("/push/test", { method: "POST" }); setMsg("Test sent. It should appear in a few seconds."); }}>Send a test</button>
          <button className="btn h-9" onClick={disable}>Turn off</button>
        </> : <button className="btn-primary" onClick={enable}>Turn on push notifications</button>}
      {msg && <span className="text-sm text-gray-600">{msg}</span>}
    </div>;
}

export default function Settings({ vapidKey }) {
  const { data } = useData("/prefs", { poll: false });
  return <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHead title="Notifications" />
      <section className="card p-5">
        <h2 className="font-semibold">Push notifications on this device</h2>
        <p className="mb-3 mt-1 text-sm text-gray-600">Get alerts from your browser even when Kaarya isn&apos;t open. Turn this on separately on each device.</p>
        <PushToggle vapidKey={vapidKey} />
      </section>
      {data ? <PrefsForm prefs={data} /> : <Loading />}
    </div>;
}
