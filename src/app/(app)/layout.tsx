import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "../(auth)/actions";
import { NavLinks } from "@/components/NavLinks";
import { isSupportTeam } from "@/lib/support";
import { loadReadiness } from "@/lib/readiness-data";
import { ReadinessBadge } from "@/components/ReadinessBadge";
import { db } from "@/lib/db";
import { themeCss } from "@/lib/images";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [readiness, logo] = await Promise.all([
    loadReadiness(user.settingId),
    db.settingLogo.findUnique({ where: { settingId: user.settingId }, select: { updatedAt: true } }),
  ]);
  const theme = themeCss(user.setting.brandColor);
  const main = [
    { href: "/", label: "Dashboard", icon: "🏠" },
    { href: "/register", label: "Register", icon: "📋", also: ["/records", "/diary"] },
    { href: "/children", label: "Child profiles", icon: "🧸" },
    { href: "/medicines", label: "Medicines", icon: "💊" },
    { href: "/accidents", label: "Accidents", icon: "🩹" },
    { href: "/development", label: "Development", icon: "🌱" },
    { href: "/menu", label: "Menu", icon: "🍎" },
    { href: "/planner", label: "Planner", icon: "🗓️" },
  ];
  const more = [
    { href: "/risk", label: "Risk checks", icon: "🦺" },
    { href: "/documents", label: "Documents", icon: "🖨️" },
    { href: "/readiness", label: "Inspection readiness", icon: "⭐" },
    ...(user.role === "OWNER" ? [{ href: "/setting", label: "Settings", icon: "⚙️" }] : []),
    ...(isSupportTeam(user.email) ? [{ href: "/omg-support", label: "OMG team", icon: "🛟" }] : []),
  ];
  return (
    <>
      {/* The setting's own colours, built from its logo (generated from a checked #rrggbb value). */}
      {theme && <style>{theme}</style>}
      <header className="no-print px-3 pt-3">
        <div className="mx-auto max-w-6xl rounded-3xl border-2 border-[#f0e6d6] bg-white px-4 py-3 shadow-[0_4px_0_#f0e6d6]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/" className="flex min-w-0 flex-1 items-center gap-3 break-words text-lg font-black tracking-tight text-violet-700 sm:text-2xl">
              {logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/logo?v=${logo.updatedAt.getTime()}`} alt="" className="h-11 w-auto max-w-36 shrink-0 object-contain sm:h-12" />
              )}
              <span className="min-w-0">{user.setting.name}</span>
            </Link>
            <div className="ml-auto flex shrink-0 items-center gap-3 text-sm">
              <span className="hidden font-bold text-[#4a4560] sm:inline">Hi, {user.name.split(" ")[0]}!</span>
              <form action={logout}>
                <button className="btn-secondary min-h-9 px-4" type="submit">Sign out</button>
              </form>
            </div>
            <div className="w-full border-t-2 border-[#f3ebdf] pt-2">
              <NavLinks main={main} more={more} />
            </div>
          </div>
        </div>
        <svg aria-hidden="true" className="mx-auto mt-1 block h-4 w-full max-w-6xl" viewBox="0 0 600 16" preserveAspectRatio="none">
          {Array.from({ length: 20 }, (_, i) => (
            <polygon key={i} points={`${i * 30 + 3},0 ${i * 30 + 27},0 ${i * 30 + 15},14`} fill={["#fb7185", "#fbbf24", "#38bdf8", "#84cc16", "#a78bfa"][i % 5]} />
          ))}
        </svg>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6">{children}</main>
      <ReadinessBadge percent={readiness.percent} band={readiness.band} />
      <Link
        href="/help"
        className="no-print fixed bottom-4 end-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 font-extrabold text-white shadow-[0_4px_0_var(--color-violet-800)] transition hover:bg-violet-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        <span aria-hidden="true">💬</span>
        Help
      </Link>
    </>
  );
}
