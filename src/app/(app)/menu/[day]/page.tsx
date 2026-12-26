import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatDay, isValidDay, weekStart } from "@/lib/time";
import { saveMenuDay } from "../actions";
import { MenuForm } from "./MenuForm";

export default async function MenuDayPage({ params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  if (!isValidDay(day)) notFound();
  const user = await requireUser();
  const [m, children] = await Promise.all([
    db.menuDay.findUnique({ where: { settingId_day: { settingId: user.settingId, day: dayToDate(day) } } }),
    db.child.findMany({ where: { settingId: user.settingId, leftDate: null, allergies: { not: "" } }, orderBy: { firstName: "asc" } }),
  ]);
  return (
    <div className="card max-w-2xl">
      <Link className="text-violet-800 underline" href={`/menu?week=${weekStart(day)}`}>← Menu</Link>
      <h1 className="mb-4 mt-3 text-2xl font-extrabold">Menu for {formatDay(day)}</h1>
      {children.length > 0 && (
        <p className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <strong>Allergies:</strong> {children.map((c) => `${c.firstName} (${c.allergies})`).join(" · ")}
        </p>
      )}
      <MenuForm action={saveMenuDay.bind(null, day)} values={{ breakfast: m?.breakfast ?? "", morningSnack: m?.morningSnack ?? "", lunch: m?.lunch ?? "", afternoonSnack: m?.afternoonSnack ?? "", tea: m?.tea ?? "", fruitVeg: m?.fruitVeg ?? "", notes: m?.notes ?? "" }} />
    </div>
  );
}
