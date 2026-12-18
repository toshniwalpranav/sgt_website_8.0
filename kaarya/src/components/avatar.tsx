import { initials } from "@/lib/format";

const COLORS = [
  ["#DBEAFE", "#1E40AF"], ["#FEF0C7", "#93370D"], ["#DCFAE6", "#085D3A"], ["#FCE7F6", "#9E165F"],
  ["#F4F3FF", "#5925DC"], ["#CFF9FE", "#0E7090"], ["#FFE4E8", "#C01048"], ["#F2F4F7", "#344054"],
];

export function Avatar({ name, image, id, size = 28, ring = false }: { name?: string | null; image?: string | null; id?: number | null; size?: number; ring?: boolean }) {
  const extra = ring ? { border: "2px solid #fff", marginLeft: -6 } : {};
  if (!name) {
    return <span title="Unassigned" style={{ width: size, height: size, ...extra }} className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-gray-300 text-[10px] text-gray-400">?</span>;
  }
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={name} title={name} style={{ width: size, height: size, ...extra }} className="shrink-0 rounded-full object-cover" />;
  }
  const [bg, fg] = COLORS[(id ?? 0) % COLORS.length]!;
  return (
    <span title={name} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36), background: bg, color: fg, ...extra }}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold">
      {initials(name)}
    </span>
  );
}
