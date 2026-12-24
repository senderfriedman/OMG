import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { requireOwner } from "@/lib/auth";
import { AREAS, loadRiskItems } from "@/lib/risk";
import { addRiskItem, setRiskItemActive } from "../actions";
import { AddItemForm } from "./AddItemForm";

export const dynamic = "force-dynamic";

export default async function RiskItemsPage() {
  const user = await requireOwner();
  const items = await loadRiskItems(user.settingId);
  return (
    <div className="space-y-6">
      <PageTitle icon="🦺">Your daily check list</PageTitle>
      <Link className="btn-secondary" href="/risk">Back to today&apos;s check</Link>
      <section className="card">
        <h2 className="text-lg font-extrabold">Add an item</h2>
        <p className="mb-3 text-sm text-gray-700">Add anything particular to your home, such as pets, a pond or a busy road.</p>
        <AddItemForm action={addRiskItem} areas={AREAS} />
      </section>
      {AREAS.map((a) => {
        const rows = items.filter((i) => i.area === a.value);
        return (
          <section key={a.value} className="card">
            <h2 className="text-lg font-extrabold">{a.icon} {a.label}</h2>
            {rows.length === 0 ? <p className="text-gray-600">No items.</p> : (
              <ul className="divide-y divide-[#f3ebdf]">
                {rows.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className={`min-w-0 flex-1 break-words ${i.active ? "" : "text-gray-500 line-through"}`}>{i.label}</span>
                    <form action={setRiskItemActive.bind(null, i.id, !i.active)}>
                      <SubmitButton className={i.active ? "btn-secondary min-h-9 px-3" : "btn-primary min-h-9 px-3"}>
                        {i.active ? "Remove" : "Put back"}<span className="sr-only">: {i.label}</span>
                      </SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <p className="text-sm text-gray-600">Removing an item doesn&apos;t change checks you&apos;ve already saved.</p>
    </div>
  );
}
