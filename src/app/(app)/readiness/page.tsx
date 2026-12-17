import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { ReadinessDisclaimer } from "@/components/ReadinessDisclaimer";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CHECKLIST, type Area, type Item } from "@/lib/readiness";
import { loadReadiness } from "@/lib/readiness-data";
import { ChecklistForm } from "./ChecklistForm";
import { saveChecklist } from "./actions";

export const dynamic = "force-dynamic";

const AREAS: Area[] = ["Safeguarding", "Children's welfare and wellbeing", "Curriculum and teaching", "Inclusion", "Leadership and governance"];

const STATUS = {
  ok: { icon: "✅", text: "Done", cls: "text-lime-800" },
  gap: { icon: "⚠️", text: "To do", cls: "text-rose-800" },
  na: { icon: "➖", text: "Not needed yet", cls: "text-gray-600" },
} as const;

const BAND_CLS = { good: "text-lime-700", work: "text-amber-700", attention: "text-rose-700" } as const;

function ItemRow({ item }: { item: Item }) {
  const s = STATUS[item.status];
  return (
    <li className="flex gap-3 py-2.5">
      <span aria-hidden="true">{s.icon}</span>
      <div className="min-w-0">
        <p className="font-bold">
          {item.title} <span className={`text-sm font-extrabold ${s.cls}`}>({s.text})</span>
          <span className="ms-2 text-xs font-normal text-gray-600">{item.source === "records" ? "from your records" : "from your checklist"}</span>
        </p>
        {item.detail && <p className="break-words text-sm text-gray-700">{item.detail}</p>}
        {item.status === "gap" && item.href && item.source === "records" && (
          <Link className="text-sm text-violet-800 underline" href={item.href}>Go and fix this<span className="sr-only">: {item.title}</span></Link>
        )}
      </div>
    </li>
  );
}

export default async function ReadinessPage() {
  const user = await requireUser();
  const [r, saved] = await Promise.all([
    loadReadiness(user.settingId),
    db.readinessCheck.findMany({ where: { settingId: user.settingId } }),
  ]);
  const gaps = r.items.filter((i) => i.status === "gap").sort((a, b) => Number(b.area === "Safeguarding") - Number(a.area === "Safeguarding") || b.weight - a.weight);
  const savedMap = Object.fromEntries(saved.map((s) => [s.key, { done: s.done, date: s.date ? s.date.toISOString().slice(0, 10) : "" }]));

  return (
    <div className="space-y-6">
      <PageTitle icon="🏅">Inspection readiness</PageTitle>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <p className={`text-5xl font-black ${BAND_CLS[r.band.key]}`}>{r.percent}%</p>
          <div>
            <p className={`text-xl font-extrabold ${BAND_CLS[r.band.key]}`}>{r.band.label}</p>
            <p className="text-sm font-bold">
              {r.safeguardingMet
                ? "Safeguarding: nothing missing from what OMG can check."
                : "Safeguarding: something needs sorting. Ofsted judges safeguarding as met or not met, so this comes first."}
            </p>
          </div>
        </div>
        <p className="text-gray-700">
          This shows what an inspector may ask to see or talk about, and what you could improve. It covers records kept in OMG and a checklist
          of things OMG can&apos;t see. Children&apos;s achievement and their behaviour, attitudes and routines are judged by watching children,
          so they aren&apos;t part of this score.
        </p>
        <ReadinessDisclaimer />
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">What to work on</h2>
        {gaps.length === 0 ? <p className="mt-2 text-gray-700">Nothing to do right now. Keep your records and checklist up to date.</p> : <ul className="divide-y divide-[#f3ebdf]">{gaps.map((i) => <ItemRow key={i.key} item={i} />)}</ul>}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">By inspection area</h2>
        {AREAS.map((a) => (
          <div key={a} className="mt-4">
            <h3 className="font-extrabold text-violet-800">{a}</h3>
            <ul className="divide-y divide-[#f3ebdf]">{r.items.filter((i) => i.area === a).map((i) => <ItemRow key={i.key} item={i} />)}</ul>
          </div>
        ))}
      </section>

      <section id="checklist" className="card scroll-mt-4">
        <h2 className="text-lg font-extrabold">Your checklist</h2>
        <p className="mb-2 text-sm text-gray-700">Tick each one that is true for your setting today. Be honest: this is to help you prepare.</p>
        <ChecklistForm action={saveChecklist} items={CHECKLIST} saved={savedMap} canEdit={user.role === "OWNER"} />
      </section>
    </div>
  );
}
