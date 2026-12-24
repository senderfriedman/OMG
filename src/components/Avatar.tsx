// A child's photo, or coloured initials if there isn't one. Decorative: the name is always shown next to it.
const COLOURS = [
  "bg-rose-200 text-rose-900",
  "bg-amber-200 text-amber-900",
  "bg-lime-200 text-lime-900",
  "bg-sky-200 text-sky-900",
  "bg-violet-200 text-violet-900",
  "bg-pink-200 text-pink-900",
  "bg-emerald-200 text-emerald-900",
  "bg-orange-200 text-orange-900",
];

const DIMS = { sm: "h-8 w-8 text-xs", md: "h-11 w-11 text-base", lg: "h-24 w-24 text-3xl" };
const PX = { sm: 32, md: 44, lg: 96 };

export function Avatar({ id, name, size = "md", photo }: { id: string; name: string; size?: "sm" | "md" | "lg"; photo?: { updatedAt: Date } | null }) {
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/children/${id}/photo?v=${photo.updatedAt.getTime()}`} alt="" width={PX[size]} height={PX[size]} loading="lazy"
        className={`shrink-0 rounded-2xl border-2 border-white object-cover shadow-sm ${DIMS[size]}`} />
    );
  }
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-2xl font-extrabold ${DIMS[size]} ${COLOURS[h % COLOURS.length]}`}>
      {initials}
    </span>
  );
}
