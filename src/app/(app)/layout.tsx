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
    { href: "/planner", label: "Planner", icon: "🗓️" },
    { href: "/risk", label: "Risk checks", icon: "🦺" },
    { href: "/documents", label: "Documents", icon: "🖨️" },
  ];
  const more = [
    { href: "/medicines", label: "Medicines", icon: "💊" },
    { href: "/accidents", label: "Accidents", icon: "🩹" },
    { href: "/development", label: "Development", icon: "🌱" },
    { href: "/menu", label: "Menu", icon: "🍎" },
    { href: "/readiness", label: "Inspection readiness", icon: "⭐" },
    ...(user.role === "OWNER" ? [{ href: "/feedback", label: "Parent feedback", icon: "💌" }, { href: "/setting", label: "Settings", icon: "⚙️" }] : []),
    ...(isSupportTeam(user.email) ? [{ href: "/omg-support", label: "OMG team", icon: "🛟" }] : []),
  ];
  return (
    <>
      {/* The setting's own colours, built from its logo (generated from a checked #rrggbb value). */}
      {theme && <style>{theme}</style>}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
          <Link href="/" className="font-display flex min-w-0 flex-1 items-center gap-2.5 text-lg font-extrabold text-violet-700 lg:max-w-64 lg:flex-initial">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/logo?v=${logo.updatedAt.getTime()}`} alt="" className="h-9 w-auto max-w-28 shrink-0 object-contain" />
            ) : (
              <span aria-hidden="true" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-sm font-bold text-white">{user.setting.name.slice(0, 1).toUpperCase()}</span>
            )}
            <span className="min-w-0 truncate">{user.setting.name}</span>
          </Link>
          <div className="order-last w-full lg:order-none lg:w-auto lg:flex-1">
            <NavLinks main={main} more={more} />
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            <span className="hidden text-gray-600 xl:inline">{user.name.split(" ")[0]}</span>
            <form action={logout}>
              <button className="btn-secondary min-h-9 px-3" type="submit">Sign out</button>
            </form>
          </div>
        </div>
        {/* Bunting */}
        <svg aria-hidden="true" className="block h-2.5 w-full" viewBox="0 0 1200 10" preserveAspectRatio="none">
          {Array.from({ length: 60 }, (_, i) => (
            <polygon key={i} points={`${i * 20},0 ${i * 20 + 20},0 ${i * 20 + 10},10`} fill={["#fda4af", "#fcd34d", "#7dd3fc", "#bef264", "#c4b5fd"][i % 5]} />
          ))}
        </svg>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8">{children}</main>
      <ReadinessBadge percent={readiness.percent} band={readiness.band} />
      <Link
        href="/help"
        className="no-print fixed bottom-4 end-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full bg-violet-600 px-5 py-2 font-semibold text-white shadow-md transition hover:bg-violet-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        <span aria-hidden="true">💬</span>
        Help
      </Link>
    </>
  );
}
