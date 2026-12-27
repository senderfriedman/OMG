import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ChildForm } from "../../ChildForm";
import { updateChild } from "../../actions";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export default async function EditChildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id, settingId: user.settingId } });
  if (!child) notFound();
  const staff = await db.user.findMany({ where: { settingId: user.settingId, active: true }, orderBy: { name: "asc" } });
  return (
    <div className="card max-w-3xl">
      <h1 className="mb-6 text-2xl font-extrabold">Edit {child.firstName} {child.lastName}</h1>
      <ChildForm
        action={updateChild.bind(null, child.id)}
        staff={staff.map(({ id, name }) => ({ id, name }))}
        submitLabel="Save changes"
        fromSmartSuite={!!child.smartsuiteId}
        values={{ ...child, keyPersonId: child.keyPersonId ?? "", dateOfBirth: iso(child.dateOfBirth), startDate: iso(child.startDate), leftDate: iso(child.leftDate) }}
      />
    </div>
  );
}
