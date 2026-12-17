import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/time";
import { STATUS_CLASS, STATUS_LABEL, TYPE_LABEL } from "@/lib/support";

export const dynamic = "force-dynamic";

const FAQS = [
  { q: "How do I add my assistant?", a: "The childminder can add assistants on the Staff page. Each assistant gets their own sign-in." },
  { q: "I made a mistake on the register. Can I fix it?", a: "Yes. The childminder can correct a sign-in or sign-out time from Daily records. A note of who changed it, when and why is added to the record." },
  { q: "Can I print records?", a: "Yes. Daily records, the menu, the planner, medicine and accident records, learning journeys and progress checks all have a Print button." },
  { q: "Who can see our support cases?", a: "Everyone who signs in to your setting, and the OMG support team." },
];

export default async function HelpPage() {
  const user = await requireUser();
  const cases = await db.supportCase.findMany({
    where: { settingId: user.settingId },
    include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  const open = cases.filter((c) => c.status !== "CLOSED");
  const closed = cases.filter((c) => c.status === "CLOSED");

  const list = (items: typeof cases) => (
    <ul className="divide-y divide-[#f3ebdf]">
      {items.map((c) => {
        const replied = c.status !== "CLOSED" && c.messages[0]?.fromSupport;
        return (
          <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
            <Link className="min-w-0 break-words font-bold text-violet-800 underline" href={`/help/${c.id}`}>#{c.number} {c.subject}</Link>
            <span className={`pill ${STATUS_CLASS[c.status]}`}>{STATUS_LABEL[c.status]}</span>
            <span className="pill bg-white text-gray-700 ring-1 ring-gray-200">{TYPE_LABEL[c.type]}</span>
            {replied && <span className="pill bg-violet-100 text-violet-900">OMG replied</span>}
            <span className="ml-auto text-sm text-gray-600">Updated {formatDateTime(c.updatedAt)}</span>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="💬">Help and support</PageTitle>
        <Link className="btn-primary" href="/help/new">Open a case</Link>
      </div>

      <section className="card">
        <h2 className="text-lg font-extrabold">Your cases</h2>
        <p className="text-sm text-gray-700">Report a problem or ask for a new feature. The OMG team will reply here.</p>
        {open.length === 0 ? <p className="mt-3 text-gray-700">No open cases.</p> : list(open)}
        {closed.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer font-bold text-violet-800">Closed cases ({closed.length})</summary>
            {list(closed)}
          </details>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Quick help</h2>
        <dl className="mt-2 space-y-3">
          {FAQS.map((f) => (
            <div key={f.q}>
              <dt className="font-bold">{f.q}</dt>
              <dd className="text-gray-700">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
