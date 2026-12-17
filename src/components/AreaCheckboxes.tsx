import type { EyfsArea } from "@prisma/client";
import { AREAS } from "@/lib/eyfs";

export function AreaCheckboxes({ selected = [], legend = "Areas of learning", idPrefix }: { selected?: EyfsArea[]; legend?: string; idPrefix: string }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {AREAS.map((a) => (
          <label key={a.key} htmlFor={`${idPrefix}-${a.key}`} className="flex min-h-10 items-center gap-2 text-sm">
            <input id={`${idPrefix}-${a.key}`} type="checkbox" name="areas" value={a.key} defaultChecked={selected.includes(a.key)} className="h-5 w-5 accent-violet-600" />
            <span className={`pill ${a.chip}`}>{a.short}</span>
            <span>{a.label}{a.prime && <span className="text-gray-600"> (prime)</span>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
