import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { weekStart } from "@/lib/time";
import { ActivityForm } from "../ActivityForm";
import { updateActivity } from "../actions";

export default async function EditActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const a = await db.plannedActivity.findFirst({ where: { id, settingId: user.settingId } });
  if (!a) notFound();
  const day = a.day.toISOString().slice(0, 10);
  return (
    <div className="card max-w-3xl">
      <Link className="text-violet-800 underline" href={`/planner?view=week&week=${weekStart(day)}`}>← Planner</Link>
      <h1 className="mb-4 mt-3 text-2xl font-extrabold">Edit activity</h1>
      <ActivityForm action={updateActivity.bind(null, a.id)} values={{ day, session: a.session, time: a.time, title: a.title, details: a.details, areas: a.areas }} submitLabel="Save changes" />
    </div>
  );
}
