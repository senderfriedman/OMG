// Star rating shown in results. The number is always written out, so it doesn't rely on the stars.
export function Stars({ value, of = 5 }: { value: number | null; of?: number }) {
  if (value === null) return <span className="text-gray-500">No ratings yet</span>;
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="tracking-tight text-amber-500">{"★".repeat(full)}<span className="text-gray-300">{"★".repeat(of - full)}</span></span>
      <strong>{value.toFixed(1)}</strong><span className="text-gray-600">out of {of}</span>
    </span>
  );
}

export function Spread({ spread }: { spread: number[] }) {
  const max = Math.max(1, ...spread);
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {[5, 4, 3, 2, 1].map((s) => (
        <li key={s} className="flex items-center gap-2">
          <span className="w-14 shrink-0">{s} star{s === 1 ? "" : "s"}</span>
          <span className="h-3 flex-1 rounded-full bg-gray-100"><span className="block h-3 rounded-full bg-amber-400" style={{ width: `${(spread[s - 1] / max) * 100}%` }} /></span>
          <span className="w-8 shrink-0 text-end">{spread[s - 1]}</span>
        </li>
      ))}
    </ul>
  );
}
