import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { localDay } from "@/lib/time";
import { PermissionForm } from "./PermissionForm";

export default async function NewPermissionPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const user = await requireUser();
  const { child } = await searchParams;
  const children = await db.child.findMany({ where: { settingId: user.settingId, leftDate: null }, orderBy: [{ firstName: "asc" }, { lastName: "asc" }] });
  return (
    <div className="card max-w-3xl">
      <h1 className="mb-1 text-2xl font-extrabold">Medicine permission</h1>
      <p className="mb-6 text-sm text-gray-600">Record the parent&apos;s written permission before giving any medicine, prescribed or not.</p>
      <PermissionForm childrenList={children.map((c) => ({ id: c.id, name: `${c.firstName} ${c.lastName}` }))} childId={child} today={localDay()} />
    </div>
  );
}
