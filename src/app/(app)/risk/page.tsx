import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatDay, formatTime, localDay } from "@/lib/time";
import { areaLabel, loadRiskItems } from "@/lib/risk";
import { saveRiskCheck } from "./actions";
import { RiskForm } from "./RiskForm";

export const dynamic = "force-dynamic";

export default async function RiskPage() {
  const user = await requireUser();
  const today = localDay();
  const [items, done] = await Promise.all([
    loadRiskItems(user.settingId),
    db.riskAssessment.findUnique({ where: { settingId_day: { settingId: user.settingId, day: dayToDate(today) } }, include: { entries: true } }),
  ]);
  const active = items.filter((i) => i.active);
  // Fill in today's answers again when the check is reopened (matched by the item's words).
  const previous = new Map(done?.entries.map((e) => [`${e.area}|${e.label}`, e]) ?? []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <PageTitle icon="🦺">Daily risk check</PageTitle>
        <p className="text-gray-700">{formatDay(today)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link className="btn-secondary" href="/risk/history">Past checks</Link>
        {user.role === "OWNER" && <Link className="btn-secondary" href="/risk/items">Change the check list</Link>}
      </div>

      <section className="card">
        {done ? (
          <p role="status" className="mb-4 rounded-xl bg-lime-50 px-3 py-2 text-lime-900">
            ✅ Done today by <strong>{done.completedByName}</strong> at {formatTime(done.completedAt)}. You can still change it today.
          </p>
        ) : (
          <p className="mb-4 text-gray-700">Walk round before the children arrive and check each item. If something isn&apos;t safe, put it right and note what you did.</p>
        )}
        {active.length === 0 ? (
          <p>Your check list is empty. {user.role === "OWNER" && <Link className="text-violet-800 underline" href="/risk/items">Add items</Link>}</p>
        ) : (
          <RiskForm
            key={done?.completedAt.toISOString() ?? "new"}
            action={saveRiskCheck}
            done={!!done}
            notes={done?.notes ?? ""}
            items={active.map((i) => {
              const p = previous.get(`${i.area}|${i.label}`);
              return { id: i.id, label: i.label, area: i.area, areaLabel: areaLabel(i.area), result: p?.result, action: p?.action };
            })}
          />
        )}
      </section>
      <p className="text-sm text-gray-600">
        The EYFS asks you to take all reasonable steps to keep children safe and to decide which risk assessments to write down. A quick daily check like this is good practice; your full written risk assessments (outings, the home, pets and so on) can be kept under Print documents.
      </p>
    </div>
  );
}
