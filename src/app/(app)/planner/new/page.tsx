import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isValidDay, localDay, weekStart } from "@/lib/time";
import { ActivityForm } from "../ActivityForm";
import { createActivity } from "../actions";
import { isSession } from "@/lib/sessions";

export default async function NewActivityPage({ searchParams }: { searchParams: Promise<{ day?: string; session?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const d = sp.day;
  const session = isSession(sp.session) ? sp.session : "MORNING";
  const day = isValidDay(d) ? d : localDay();
  return (
    <div className="card max-w-3xl">
      <Link className="text-violet-800 underline" href={`/planner?view=week&week=${weekStart(day)}`}>← Planner</Link>
      <h1 className="mb-4 mt-3 text-2xl font-extrabold">Plan an activity</h1>
      <ActivityForm action={createActivity} values={{ day, session }} submitLabel="Add activity" />
    </div>
  );
}
