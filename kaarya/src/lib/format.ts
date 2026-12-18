export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

export function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00+05:30" : "")) : d;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

export function fmtDateTime(d: Date | null | undefined) {
  if (!d) return "—";
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

export function timeAgo(d: Date) {
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 2) return "yesterday";
  return fmtDate(d);
}

export function fmtSize(b: number) {
  return b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

export const pts = (n: number | null | undefined) => `${n ?? 0} ${n === 1 ? "pt" : "pts"}`;
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** Readable label for a link, e.g. "GitHub · sgt/kaarya · Pull request #14". */
export function linkLabel(u: string) {
  const m = u.match(/github\.com\/([^/]+\/[^/?#]+)(?:\/(pull|issues|commit)\/([^/?#]+))?/);
  if (!m) return u.replace(/^https?:\/\//, "");
  const kind = m[2] ? { pull: "Pull request #", issues: "Issue #", commit: "Commit " }[m[2]]! + m[3] : "";
  return `GitHub · ${m[1]}${kind ? ` · ${kind}` : ""}`;
}

export const isUrl = (u: string) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(u);

/** Today's date in India as YYYY-MM-DD. */
export const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
