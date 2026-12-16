import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDay, formatTime } from "@/lib/time";
import { correctAttendance } from "../actions";
import { CorrectForm } from "./CorrectForm";

export default async function CorrectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireOwner();
  const rec = await db.attendance.findFirst({ where: { id, settingId: user.settingId }, include: { child: true } });
  if (!rec) notFound();
  return (
    <div className="card max-w-2xl">
      <h1 className="text-2xl font-extrabold">Correct attendance record</h1>
      <p className="mb-6 text-sm text-gray-700">{rec.child.firstName} {rec.child.lastName} · {formatDay(rec.day)}. The reason is kept with the record.</p>
      <CorrectForm
        action={correctAttendance.bind(null, rec.id)}
        values={{ signIn: formatTime(rec.signInAt), signOut: formatTime(rec.signOutAt), droppedOffBy: rec.droppedOffBy, collectedBy: rec.collectedBy }}
      />
    </div>
  );
}
