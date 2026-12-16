import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ChildForm } from "../ChildForm";
import { createChild } from "../actions";

export default async function NewChildPage() {
  const user = await requireUser();
  const staff = await db.user.findMany({ where: { settingId: user.settingId, active: true }, orderBy: { name: "asc" } });
  return (
    <div className="card max-w-3xl">
      <h1 className="mb-1 text-2xl font-extrabold">Add child</h1>
      <p className="mb-6 text-sm text-gray-600">You can add parents, emergency contacts and people allowed to collect on the next page.</p>
      <ChildForm action={createChild} staff={staff.map(({ id, name }) => ({ id, name }))} submitLabel="Save and add contacts" />
    </div>
  );
}
