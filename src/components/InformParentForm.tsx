import { INFORM_METHODS } from "@/lib/inform";

/** Small inline form: record that the parent has been told. */
export function InformParentForm({ action, id }: { action: (data: FormData) => Promise<void>; id: string }) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <div>
        <label className="label" htmlFor={`how-${id}`}>How the parent was told</label>
        <select className="input" id={`how-${id}`} name="how" required defaultValue="">
          <option value="" disabled>Choose…</option>
          {INFORM_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </div>
      <button className="btn-primary" type="submit">Mark parent informed</button>
    </form>
  );
}
