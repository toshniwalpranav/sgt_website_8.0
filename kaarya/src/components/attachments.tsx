"use client";

import { useActionState, useRef, useState } from "react";
import { addAttachments, removeAttachment } from "@/lib/actions/work";
import { fmtSize, isUrl, linkLabel } from "@/lib/format";
import { withBase } from "@/lib/base";
import { FormMsg, Submit } from "./form-bits";

export type FileItem = { id: number; name: string; size: number };
export type LinkItem = { id: number; url: string };

const EXT: Record<string, [string, string]> = {
  PDF: ["#FEE4E2", "#B42318"], DOC: ["#DBEAFE", "#1E40AF"], DOCX: ["#DBEAFE", "#1E40AF"], XLS: ["#DCFAE6", "#085D3A"], XLSX: ["#DCFAE6", "#085D3A"],
  PNG: ["#F4F3FF", "#5925DC"], JPG: ["#F4F3FF", "#5925DC"], JPEG: ["#F4F3FF", "#5925DC"], ZIP: ["#FEF0C7", "#93370D"],
};

/** Lists files (download) and links, with an add form and remove buttons when `canEdit`. */
export function Attachments({ storyId, taskId, files, links, canEdit, emptyText }: {
  storyId: number; taskId?: number; files: FileItem[]; links: LinkItem[]; canEdit: boolean; emptyText: string;
}) {
  const [state, action] = useActionState(addAttachments, null);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const form = useRef<HTMLFormElement>(null);

  return (
    <div className="flex flex-col gap-2">
      {files.length === 0 && links.length === 0 && <p className="text-sm text-gray-500">{emptyText}</p>}
      {files.map((f) => {
        const ext = (f.name.split(".").pop() ?? "FILE").toUpperCase().slice(0, 4);
        const [bg, fg] = EXT[ext] ?? ["#F2F4F7", "#344054"];
        return (
          <div key={f.id} className="flex items-center gap-3 rounded-[10px] border border-gray-200 px-3 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold" style={{ background: bg, color: fg }}>{ext}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{f.name}</span>
              <span className="text-xs text-gray-500">{fmtSize(f.size)}</span>
            </span>
            <a href={withBase(`/api/files/${f.id}`)} className="btn h-9 px-3" download>Download</a>
            {canEdit && (
              <form action={removeAttachment}><input type="hidden" name="kind" value="file" /><input type="hidden" name="id" value={f.id} />
                <button aria-label={`Remove ${f.name}`} className="h-9 rounded-lg px-2 text-sm font-semibold text-gray-500 hover:text-red-700">Remove</button>
              </form>
            )}
          </div>
        );
      })}
      {links.map((l) => (
        <div key={l.id} className="flex items-center gap-3 rounded-[10px] bg-gray-50 px-3 py-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#475467" strokeWidth="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-sm font-medium text-blue-700 hover:underline">{linkLabel(l.url)}</a>
          {canEdit && (
            <form action={removeAttachment}><input type="hidden" name="kind" value="link" /><input type="hidden" name="id" value={l.id} />
              <button aria-label="Remove link" className="text-sm font-semibold text-gray-500 hover:text-red-700">Remove</button>
            </form>
          )}
        </div>
      ))}
      {canEdit && !open && <button type="button" onClick={() => setOpen(true)} className="btn h-9 self-start">+ Add file or link</button>}
      {canEdit && open && (
        <form ref={form} action={async (fd) => { await action(fd); setLink(""); form.current?.reset(); }} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
          <input type="hidden" name="storyId" value={storyId} />
          {taskId && <input type="hidden" name="taskId" value={taskId} />}
          <label className="label font-medium">Files <span className="hint">up to 4 MB in total</span>
            <input type="file" name="files" multiple className="text-sm file:mr-3 file:rounded-lg file:border file:border-gray-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-semibold" />
          </label>
          <label className="label font-medium">Link
            <input name="links" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/…/pull/14" className="input h-10" />
          </label>
          {link && !isUrl(link) && <span className="text-xs text-red-700">Start the link with https://</span>}
          <FormMsg state={state} />
          <div className="flex gap-2"><Submit className="btn-primary h-9" pending="Uploading…">Add</Submit><button type="button" onClick={() => setOpen(false)} className="btn h-9">Close</button></div>
        </form>
      )}
    </div>
  );
}
