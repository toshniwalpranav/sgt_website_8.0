/** The Kaarya mark: a blue rounded square with a white K and a green dot. */
export function KaaryaLogo({ size = 44, bg = "#2563EB", ring = "#0F1E46" }: { size?: number; bg?: string; ring?: string }) {
  const dot = Math.round(size * 0.27);
  return (
    <span aria-hidden="true" className="relative inline-flex shrink-0 items-center justify-center font-extrabold text-white"
      style={{ width: size, height: size, borderRadius: size * 0.25, background: bg, fontSize: size * 0.55, lineHeight: 1 }}>
      K
      <span className="absolute rounded-full bg-[#22C55E]"
        style={{ width: dot, height: dot, top: size * 0.12, right: size * 0.12, border: `${Math.max(2, size * 0.05)}px solid ${ring}` }} />
    </span>
  );
}
