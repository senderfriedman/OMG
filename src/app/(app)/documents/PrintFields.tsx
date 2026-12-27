import { MAX_COPIES, PRINT_COLOURS } from "@/lib/documents";

type Values = { copies?: number; printColour?: string; doubleSided?: boolean; printNotes?: string };

/** Printing instructions: how many copies, colour, sides and any notes. */
export function PrintFields({ idPrefix, values = {} }: { idPrefix: string; values?: Values }) {
  return (
    <fieldset className="grid min-w-0 gap-3 rounded-2xl border-2 border-[#f0e6d6] p-3 sm:grid-cols-3">
      <legend className="px-1 font-extrabold">🖨️ Printing instructions</legend>
      <div><label className="label" htmlFor={`${idPrefix}-copies`}>Copies</label><input className="input" id={`${idPrefix}-copies`} name="copies" type="number" inputMode="numeric" min={1} max={MAX_COPIES} defaultValue={values.copies ?? 1} required /></div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-colour`}>Colour</label>
        <select className="input" id={`${idPrefix}-colour`} name="printColour" defaultValue={values.printColour ?? "ANY"}>
          {PRINT_COLOURS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <label className="flex items-center gap-2 self-end pb-3 font-bold"><input type="checkbox" name="doubleSided" className="h-5 w-5" defaultChecked={values.doubleSided} /> Double-sided</label>
      <div className="sm:col-span-3"><label className="label" htmlFor={`${idPrefix}-notes`}>Notes (optional)</label><input className="input" id={`${idPrefix}-notes`} name="printNotes" maxLength={200} defaultValue={values.printNotes} placeholder="e.g. A3, staple top left, one per child's folder" /></div>
    </fieldset>
  );
}
