import Link from "next/link";

// Tabs across the OMG team pages.
export function TeamTabs({ current }: { current: "cases" | "clients" | "smartsuite" }) {
  const tabs = [
    { key: "cases", href: "/omg-support", label: "Support cases" },
    { key: "clients", href: "/omg-support/clients", label: "Clients and invitations" },
    { key: "smartsuite", href: "/omg-support/smartsuite", label: "SmartSuite" },
  ] as const;
  return (
    <nav aria-label="OMG team" className="flex flex-wrap gap-2 border-b-2 border-gray-200 pb-3">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} aria-current={current === t.key ? "page" : undefined}
          className={current === t.key ? "btn-primary min-h-9 px-4" : "btn-secondary min-h-9 px-4"}>{t.label}</Link>
      ))}
    </nav>
  );
}
