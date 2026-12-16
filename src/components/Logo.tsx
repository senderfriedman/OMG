// Building-block logo mark with the OMG name.
export function Logo({ large }: { large?: boolean }) {
  const block = large ? "h-5 w-5 rounded-md" : "h-3.5 w-3.5 rounded";
  return (
    <span className={`inline-flex items-center gap-2 font-black tracking-tight ${large ? "text-4xl" : "text-xl"}`}>
      <span aria-hidden="true" className="grid grid-cols-2 gap-0.5">
        <span className={`${block} bg-rose-400`} />
        <span className={`${block} bg-amber-400`} />
        <span className={`${block} bg-sky-400`} />
        <span className={`${block} bg-lime-500`} />
      </span>
      <span className="text-violet-700">OMG</span>
    </span>
  );
}
