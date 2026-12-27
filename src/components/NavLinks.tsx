"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string; icon: string; also?: string[] };

const isActive = (path: string, l: NavLink) =>
  [l.href, ...(l.also ?? [])].some((h) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/")));

const item = (active: boolean) =>
  `inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition ${
    active ? "bg-violet-100 text-violet-800" : "text-gray-600 hover:bg-amber-50 hover:text-gray-900"
  }`;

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
      <div className="hidden items-center gap-0.5 lg:flex">
        {main.map((l) => (
          <Link key={l.href} href={l.href} aria-current={isActive(path, l) ? "page" : undefined} className={item(isActive(path, l))}><span aria-hidden="true" className="hidden 2xl:inline">{l.icon}</span>{l.label}</Link>
        ))}
        {more.length > 0 && (
          <details key={path} className="relative">
            <summary className={`${item(moreActive)} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              More <span aria-hidden="true" className="text-xs">▾</span>
            </summary>
            <ul className="absolute start-0 z-50 mt-2 w-60 space-y-0.5 rounded-2xl border border-[#f1e6d6] bg-white p-1.5 shadow-lg">
              {more.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} aria-current={isActive(path, l) ? "page" : undefined} className={`${item(isActive(path, l))} flex w-full`}>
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
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-gray-800 [&::-webkit-details-marker]:hidden">
          <span>{current ? <><span aria-hidden="true">{current.icon} </span>{current.label}</> : "Menu"}</span>
          <span>☰ Menu</span>
        </summary>
        <ul className="mt-2 grid grid-cols-2 gap-1 pb-1 sm:grid-cols-3">
          {[...main, ...more].map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={isActive(path, l) ? "page" : undefined} className={`${item(isActive(path, l))} flex w-full`}>
                <span aria-hidden="true">{l.icon}</span>{l.label}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
