export function PageTitle({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-[1.75rem]">
      <span aria-hidden="true" className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl shadow-sm ring-1 ring-gray-200">{icon}</span>
      {children}
    </h1>
  );
}
