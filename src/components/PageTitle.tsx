export function PageTitle({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <h1 className="flex items-center gap-3 text-2xl font-extrabold sm:text-3xl">
      <span aria-hidden="true" className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-2xl">{icon}</span>
      {children}
    </h1>
  );
}
