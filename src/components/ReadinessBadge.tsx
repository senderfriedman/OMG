import Link from "next/link";
import type { Band } from "@/lib/readiness";

const DOT: Record<Band["key"], string> = { good: "bg-lime-500", work: "bg-amber-400", attention: "bg-rose-500" };

// Floating bottom-left link to the readiness page.
export function ReadinessBadge({ percent, band }: { percent: number; band: Band }) {
  return (
    <Link
      href="/readiness"
      aria-label={`Inspection readiness ${percent}%, ${band.label}. Guide only, not an Ofsted score.`}
      className="no-print fixed bottom-4 start-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-200 bg-white/95 px-4 py-1.5 shadow-md backdrop-blur transition hover:bg-white focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
    >
      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT[band.key]}`} />
      <span aria-hidden="true" className="text-sm font-semibold text-gray-800">
        <span className="sm:hidden">Readiness</span><span className="hidden sm:inline">Inspection readiness</span> {percent}%
      </span>
      <span aria-hidden="true" className="hidden text-xs text-gray-500 md:inline">· {band.label} · guide only</span>
    </Link>
  );
}
