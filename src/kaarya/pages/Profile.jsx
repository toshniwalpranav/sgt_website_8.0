import { useRef, useState, useTransition } from "react";
import { api, formJson, refreshAll, useData, useForm } from "../api.js";
import { fmtDate, fmtDateTime } from "../format.js";
import { isApprover } from "../rules.js";
import { Avatar, FormMsg, Loading, PageHead, PasswordFields, Submit } from "../ui.jsx";

export default function Profile({ query: sp }) {
  const { data } = useData("/profile");
  if (!data) return <Loading />;
  const me = data.me;
  const mine = data.tasks;
  const signOutEverywhere = async () => { await api("/auth/signout-all", { method: "POST" }); window.location.hash = "#/login?everywhere=1"; window.location.reload(); };
  const access = [
    ["Work on assigned stories and tasks", true],
    ["Create and assign stories", me.canCreate],
    ["View team performance", me.canPerf],
    ["Manage employees and roles", me.canAdmin],
    ["Approve tasks", isApprover(me)]
  ];
  const stats = [
    ["Open tasks", mine.filter((t) => t.status !== "done").length],
    ["Waiting for approval", mine.filter((t) => t.status === "review").length],
    ["Closed", mine.filter((t) => t.status === "done").length],
    ["Story points closed", mine.filter((t) => t.status === "done").reduce((a, t) => a + t.points, 0)]
  ];
  return <div className="mx-auto max-w-[1100px]">
      <PageHead title="My profile" />
      
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
          <section className="card flex flex-col gap-5 p-6">
            <h2 className="text-base font-semibold">Your profile</h2>
            <PhotoPicker name={me.name} image={me.image} id={me.id} />
            <ProfileForm name={me.name} email={me.email} phone={me.phone ?? ""} designation={me.designation} responsibility={me.responsibility ?? ""} />
          </section>
          <section className="card flex flex-col gap-4 p-6">
            <h2 className="text-base font-semibold">{me.hasPassword ? "Change password" : "Set a password"}</h2>
            {!me.hasPassword && <p className="-mt-2 text-sm text-gray-600">You sign in with Google. Set a password to also sign in with your email.</p>}
            <PasswordForm hasPassword={!!me.hasPassword} />
          </section>
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-5 lg:max-w-[380px]">
          <section className="card flex flex-col gap-3 p-5">
            <h2 className="text-base font-semibold">Your access</h2>
            {access.map(([label, on]) => <span key={label} className="flex items-center gap-2.5 text-sm text-gray-700">
                <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${on ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{on ? "\u2713" : "\u2013"}</span>{label}
              </span>)}
            <p className="text-xs text-gray-500">Ask a Manager, MD or Main Admin to change your access.</p>
          </section>
          <section className="card flex flex-col gap-2.5 p-5">
            <h2 className="text-base font-semibold">Your work</h2>
            {stats.map(([l, v]) => <div key={l} className="flex justify-between text-sm"><span className="text-gray-600">{l}</span><span className="font-semibold">{v}</span></div>)}
          </section>
          <section className="card flex flex-col gap-2.5 p-5">
            <h2 className="text-base font-semibold">Sign-in activity</h2>
            <p className="text-sm text-gray-600">Last sign-in: {me.lastLoginAt ? fmtDateTime(new Date(me.lastLoginAt)) : "—"}<br />Member since: {fmtDate(new Date(me.createdAt))}</p>
            <button onClick={signOutEverywhere} className="btn self-start">Sign out of all devices</button>
          </section>
        </div>
      </div>
    </div>;
}

async function toSquareJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    c.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function PhotoPicker({ name, image, id }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const input = useRef(null);
  return <div className="flex flex-wrap items-center gap-4">
      <Avatar name={name} image={image} id={id} size={88} />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => input.current?.click()} className="btn-primary">{pending ? "Uploading\u2026" : image ? "Change photo" : "Upload photo"}</button>
          {image && <button type="button" disabled={pending} onClick={() => start(async () => {
    await api("/profile/photo", { method: "DELETE" });
    refreshAll();
    setMsg("");
  })} className="btn">Remove</button>}
        </div>
        <span className="text-xs text-gray-500">JPG or PNG. We crop it to a square.</span>
        {msg && <span role="alert" className="text-sm text-red-700">{msg}</span>}
        <input
    ref={input}
    type="file"
    accept="image/png,image/jpeg,image/webp"
    className="sr-only"
    aria-label="Choose a photo"
    onChange={(e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      if (!f.type.startsWith("image/")) return setMsg("Choose a JPG or PNG picture.");
      start(async () => {
        try {
          await api("/profile/photo", { method: "POST", json: { image: await toSquareJpeg(f) } });
          refreshAll();
          const r = {};
          setMsg(r.error ?? "");
        } catch {
          setMsg("That picture couldn't be read. Try another one.");
        }
      });
    }}
  />
      </div>
    </div>;
}
export function ProfileForm({ name, email, phone, designation, responsibility }) {
  const fm = useForm((fd) => api("/profile", { method: "PATCH", json: formJson(fd) }));
  const state = fm.state;
  return <form onSubmit={fm.onSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">Full name<input value={name} disabled className="input" /></label>
        <label className="label">Work email<input value={email} disabled className="input" /></label>
        <label className="label">Phone<input name="phone" defaultValue={phone} inputMode="tel" placeholder="+91 …" className="input" /></label>
        <label className="label">Designation<input value={designation + (responsibility ? ` \xB7 ${responsibility}` : "")} disabled className="input" /></label>
      </div>
      <p className="text-xs text-gray-500">Name, email and designation are managed by your admin.</p>
      <FormMsg state={state} />
      <div><Submit pending={fm.pending}>Save profile</Submit></div>
    </form>;
}
export function PasswordForm({ hasPassword }) {
  const fm = useForm((fd) => api("/profile/password", { method: "POST", json: formJson(fd) }), { reset: true });
  const state = fm.state;
  return <form onSubmit={fm.onSubmit} className="flex flex-col gap-4">
      {hasPassword && <label className="label">Current password<input name="current" type="password" autoComplete="current-password" required className="input" /></label>}
      <PasswordFields />
      <FormMsg state={state} />
      <div><Submit pending={fm.pending} pendingText="Updating…">Update password</Submit></div>
    </form>;
}
