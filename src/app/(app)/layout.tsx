import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "../(auth)/actions";
import { NavLinks } from "@/components/NavLinks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const links = [
    { href: "/register", label: "Register" },
    { href: "/children", label: "Children" },
    { href: "/medicines", label: "Medicines" },
    { href: "/accidents", label: "Accidents" },
    { href: "/records", label: "Daily records" },
    ...(user.role === "OWNER" ? [{ href: "/staff", label: "Staff" }] : []),
  ];
  return (
    <>
      <header className="no-print border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/register" className="text-lg font-bold text-teal-800">OMG</Link>
          <span className="text-sm text-gray-600">{user.setting.name}</span>
          <NavLinks links={links} />
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-gray-700">{user.name}</span>
            <form action={logout}>
              <button className="text-teal-800 underline" type="submit">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
