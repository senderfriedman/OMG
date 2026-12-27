"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string; icon: string; also?: string[] };

const isActive = (path: string, l: NavLink) =>
  [l.href, ...(l.also ?? [])].some((h) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/")));

function Item({ l, active, compact }: { l: NavLink; active: boolean; compact?: boolean }) {
  return (
    <Link
      href={l.href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-extrabold transition ${
        active ? "bg-violet-600 text-white shadow-[0_3px_0_var(--color-violet-800)]" : "text-[#4a4560] hover:bg-amber-100"
      }`}
    >
      <span aria-hidden="true" className={compact ? "xl:inline hidden" : ""}>{l.icon}</span>
      {l.label}
    </Link>
  );
}

/**
 * The main menu: one row on wide screens, with less-used pages under "More".
 * On narrow screens everything sits behind a single "Menu" button.
 * Native <details> menus work without JavaScript; keying them on the path closes them after navigation.
 */
export function NavLinks({ main, more }: { main: NavLink[]; more: NavLink[] }) {
  const path = usePathname();
  const moreActive = more.some((l) => isActive(path, l));
  const current = [...main, ...more].find((l) => isActive(path, l));
  return (
    <nav aria-label="Main">
      {/* Wide screens */}
      <div className="hidden items-center gap-1 lg:flex">
        {main.map((l) => <Item key={l.href} l={l} active={isActive(path, l)} compact />)}
        {more.length > 0 && (
          <details key={path} className="relative ml-auto">
            <summary className={`inline-flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-full px-3 py-1.5 text-sm font-extrabold [&::-webkit-details-marker]:hidden ${moreActive ? "bg-violet-600 text-white shadow-[0_3px_0_var(--color-violet-800)]" : "text-[#4a4560] hover:bg-amber-100"}`}>
              More <span aria-hidden="true">▾</span>
            </summary>
            <ul className="absolute end-0 z-50 mt-2 w-56 space-y-1 rounded-2xl border-2 border-[#f0e6d6] bg-white p-2 shadow-lg">
              {more.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} aria-current={isActive(path, l) ? "page" : undefined} className={`flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold ${isActive(path, l) ? "bg-violet-100 text-violet-900" : "text-[#4a4560] hover:bg-amber-100"}`}>
                    <span aria-hidden="true">{l.icon}</span>{l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {/* Narrow screens */}
      <details key={`m-${path}`} className="lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-2xl bg-amber-50 px-4 py-2 font-extrabold text-[#4a4560] [&::-webkit-details-marker]:hidden">
          <span>{current ? <><span aria-hidden="true">{current.icon} </span>{current.label}</> : "Menu"}</span>
          <span className="inline-flex items-center gap-1 text-sm">☰ Menu</span>
        </summary>
        <ul className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
          {[...main, ...more].map((l) => (
            <li key={l.href}><Item l={l} active={isActive(path, l)} /></li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
