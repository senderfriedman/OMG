import type { EyfsArea } from "@prisma/client";
import { areaInfo } from "@/lib/eyfs";

export function AreaChips({ areas }: { areas: EyfsArea[] }) {
  if (areas.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {areas.map((a) => {
        const info = areaInfo(a);
        return <span key={a} className={`pill ${info.chip}`} title={info.label}>{info.short}</span>;
      })}
    </span>
  );
}
