import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { nowLocalInput } from "@/lib/time";
import { AccidentForm } from "./AccidentForm";

export default async function NewAccidentPage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const user = await requireUser();
  const { child } = await searchParams;
  const children = await db.child.findMany({ where: { settingId: user.settingId, leftDate: null }, orderBy: [{ firstName: "asc" }, { lastName: "asc" }] });
  return (
    <div className="card max-w-3xl">
      <h1 className="mb-6 text-2xl font-extrabold">Record an accident or injury</h1>
      <AccidentForm childrenList={children.map((c) => ({ id: c.id, name: `${c.firstName} ${c.lastName}` }))} childId={child} now={nowLocalInput()} />
    </div>
  );
}
