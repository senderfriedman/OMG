import Link from "next/link";
import type { Band } from "@/lib/readiness";

const COLOURS: Record<Band["key"], string> = {
  good: "bg-lime-600 shadow-[0_4px_0_#3f6212] hover:bg-lime-700",
  work: "bg-amber-500 text-amber-950 shadow-[0_4px_0_#b45309] hover:bg-amber-400",
  attention: "bg-rose-600 shadow-[0_4px_0_#9f1239] hover:bg-rose-700",
};

// Floating bottom-left link to the readiness page.
export function ReadinessBadge({ percent, band }: { percent: number; band: Band }) {
  return (
    <Link
      href="/readiness"
      aria-label={`Inspection readiness ${percent}%, ${band.label}. Guide only, not an Ofsted score.`}
      className={`no-print fixed bottom-4 start-4 z-40 inline-flex min-h-12 flex-col justify-center rounded-2xl px-4 py-1.5 text-white transition focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${COLOURS[band.key]}`}
    >
      <span aria-hidden="true" className="text-sm font-extrabold leading-tight">
        🏅 <span className="sm:hidden">Readiness</span><span className="hidden sm:inline">Inspection readiness</span> {percent}%
      </span>
      <span aria-hidden="true" className="text-xs font-bold leading-tight opacity-90">
        <span className="hidden sm:inline">{band.label} · guide only, not an Ofsted score</span><span className="sm:hidden">Guide only</span>
      </span>
    </Link>
  );
}
