// Small formatting helpers shared by the Kaarya screens and the server.
function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}
function fmtDate(d) {
  if (!d) return "\u2014";
  const date = typeof d === "string" ? /* @__PURE__ */ new Date(d + (d.length === 10 ? "T00:00:00+05:30" : "")) : d;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
function fmtDateTime(d) {
  if (!d) return "\u2014";
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
}
function timeAgo(d) {
  const s = Math.floor((Date.now() - d.getTime()) / 1e3);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 2) return "yesterday";
  return fmtDate(d);
}
function fmtSize(b) {
  return b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}
const pts = (n) => `${n ?? 0} ${n === 1 ? "pt" : "pts"}`;
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
function linkLabel(u) {
  const m = u.match(/github\.com\/([^/]+\/[^/?#]+)(?:\/(pull|issues|commit)\/([^/?#]+))?/);
  if (!m) return u.replace(/^https?:\/\//, "");
  const kind = m[2] ? { pull: "Pull request #", issues: "Issue #", commit: "Commit " }[m[2]] + m[3] : "";
  return `GitHub \xB7 ${m[1]}${kind ? ` \xB7 ${kind}` : ""}`;
}
const isUrl = (u) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(u);
const todayIST = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
export {
  fmtDate,
  fmtDateTime,
  fmtSize,
  initials,
  isUrl,
  linkLabel,
  plural,
  pts,
  timeAgo,
  todayIST
};
