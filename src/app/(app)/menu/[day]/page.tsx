import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDay, isValidDay, weekStart } from "@/lib/time";
import { menuFor } from "@/lib/menu";
import { SubmitButton } from "@/components/SubmitButton";
import { resetMenuDay, saveMenuDay } from "../actions";
import { MenuForm } from "./MenuForm";

export const dynamic = "force-dynamic";

export default async function MenuDayPage({ params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  if (!isValidDay(day)) notFound();
  const user = await requireUser();
  const [m, children] = await Promise.all([
    menuFor(user.settingId, day),
    db.child.findMany({ where: { settingId: user.settingId, leftDate: null, allergies: { not: "" } }, orderBy: { firstName: "asc" } }),
  ]);
  return (
    <div className="card max-w-2xl">
      <Link className="text-violet-800 underline" href={`/menu?week=${weekStart(day)}`}>← Menu</Link>
      <h1 className="mb-1 mt-3 text-2xl font-extrabold">Menu for {formatDay(day)}</h1>
      <p className="mb-4 text-sm text-gray-700">Changes here are for this date only. The weekly menu stays the same for other weeks.</p>
      {children.length > 0 && (
        <p className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <strong>Allergies:</strong> {children.map((c) => `${c.firstName} (${c.allergies})`).join(" · ")}
        </p>
      )}
      <MenuForm action={saveMenuDay.bind(null, day)} values={m} />
      {m.changed && (
        <form action={resetMenuDay.bind(null, day)} className="mt-4 border-t-2 border-[#f3ebdf] pt-4">
          <SubmitButton className="btn-secondary">Go back to the weekly menu for this day</SubmitButton>
        </form>
      )}
    </div>
  );
}
