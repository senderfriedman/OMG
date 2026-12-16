import { requireOwner } from "@/lib/auth";
import { PageTitle } from "@/components/PageTitle";
import { db } from "@/lib/db";
import { setActive } from "./actions";
import { AddAssistantForm } from "./AddAssistantForm";

export default async function StaffPage() {
  const owner = await requireOwner();
  const users = await db.user.findMany({ where: { settingId: owner.settingId }, orderBy: [{ role: "asc" }, { name: "asc" }] });
  return (
    <div className="space-y-6">
      <PageTitle icon="👋">Staff</PageTitle>
      <section className="card">
        <ul className="divide-y divide-[#f3ebdf]">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-extrabold">{u.name} <span className="font-normal text-gray-600">({u.role === "OWNER" ? "Childminder" : "Assistant"})</span></p>
                <p className="text-gray-700">{u.email}{!u.active && " · Access removed"}</p>
              </div>
              {u.role === "ASSISTANT" && (
                <form action={setActive.bind(null, u.id, !u.active)}>
                  <button className={u.active ? "btn-danger" : "btn-secondary"} type="submit">{u.active ? "Remove access" : "Restore access"}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h2 className="mb-1 text-lg font-extrabold">Add an assistant</h2>
        <p className="mb-4 text-sm text-gray-600">Assistants can use the register and children&apos;s records. Only you can manage staff and correct records.</p>
        <AddAssistantForm />
      </section>
    </div>
  );
}
