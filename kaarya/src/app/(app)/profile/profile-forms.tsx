"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { changePassword, removePhoto, savePhoto, saveProfile } from "@/lib/actions/profile";
import { Avatar } from "@/components/avatar";
import { FormMsg, Submit } from "@/components/form-bits";
import { PasswordFields } from "@/components/password-fields";

/** Crops the picked image to a centred square and shrinks it to 256×256 JPEG before upload. */
async function toSquareJpeg(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    c.getContext("2d")!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PhotoPicker({ name, image, id }: { name: string; image: string | null; id: number }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={name} image={image} id={id} size={88} />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => input.current?.click()} className="btn-primary">{pending ? "Uploading…" : image ? "Change photo" : "Upload photo"}</button>
          {image && <button type="button" disabled={pending} onClick={() => start(async () => { await removePhoto(); setMsg(""); })} className="btn">Remove</button>}
        </div>
        <span className="text-xs text-gray-500">JPG or PNG. We crop it to a square.</span>
        {msg && <span role="alert" className="text-sm text-red-700">{msg}</span>}
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Choose a photo"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (!f.type.startsWith("image/")) return setMsg("Choose a JPG or PNG picture.");
            start(async () => {
              try {
                const r = await savePhoto(await toSquareJpeg(f));
                setMsg(r.error ?? "");
              } catch { setMsg("That picture couldn't be read. Try another one."); }
            });
          }} />
      </div>
    </div>
  );
}

export function ProfileForm({ name, email, phone, designation, responsibility }: { name: string; email: string; phone: string; designation: string; responsibility: string }) {
  const [state, action] = useActionState(saveProfile, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">Full name<input value={name} disabled className="input" /></label>
        <label className="label">Work email<input value={email} disabled className="input" /></label>
        <label className="label">Phone<input name="phone" defaultValue={phone} inputMode="tel" placeholder="+91 …" className="input" /></label>
        <label className="label">Designation<input value={designation + (responsibility ? ` · ${responsibility}` : "")} disabled className="input" /></label>
      </div>
      <p className="text-xs text-gray-500">Name, email and designation are managed by your admin.</p>
      <FormMsg state={state} />
      <div><Submit>Save profile</Submit></div>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action] = useActionState(changePassword, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      {hasPassword && <label className="label">Current password<input name="current" type="password" autoComplete="current-password" required className="input" /></label>}
      <PasswordFields />
      <FormMsg state={state} />
      <div><Submit pending="Updating…">Update password</Submit></div>
    </form>
  );
}
