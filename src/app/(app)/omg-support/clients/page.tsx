import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { TeamTabs } from "@/components/support/TeamTabs";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/time";
import { requireSupportTeam } from "@/lib/support";
import { inviteClient, revokeInvite, sendTestText, setClientActive, setTextAddon } from "./actions";
import { TestTextForm } from "./TestTextForm";
import { smsProvider } from "@/lib/sms";
import { InviteForm } from "./InviteForm";
import { Stars } from "../../feedback/Stars";

export const dynamic = "force-dynamic";

// OMG team: invite new clients, see every setting, and switch access off or on.
export default async function ClientsPage() {
  const me = await requireSupportTeam();
  const now = new Date();
  const [pending, settings] = await Promise.all([
    db.invite.findMany({ where: { usedAt: null, revokedAt: null, expiresAt: { gt: now } }, include: { createdBy: true }, orderBy: { createdAt: "desc" } }),
    db.setting.findMany({
      include: { users: { where: { role: "OWNER" }, take: 1 }, _count: { select: { users: true, children: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Texts sent per client this month and last month (UK calendar months), for billing the add-on.
  const ym = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  const monthStart = (y: number, m: number) => new Date(Date.UTC(y, m - 1, 1) - 3600_000 * (m >= 4 && m <= 10 ? 1 : 0));
  const thisStart = monthStart(ym[0], ym[1]);
  const lastStart = ym[1] === 1 ? monthStart(ym[0] - 1, 12) : monthStart(ym[0], ym[1] - 1);
  const sent = await db.dailyText.findMany({ where: { status: "SENT", createdAt: { gte: lastStart } }, select: { settingId: true, parts: true, createdAt: true } });
  const recentTexts = await db.dailyText.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { setting: { select: { name: true } }, child: { select: { firstName: true } } } });
  // Parents' overall rating per client over the last 12 months (answers themselves stay with the childminder).
  const ratingRows = await db.feedbackResponse.groupBy({ by: ["settingId"], where: { submittedOn: { gte: new Date(now.getTime() - 365 * 86_400_000) } }, _avg: { overall: true }, _count: true });
  const ratings = new Map(ratingRows.map((r) => [r.settingId, { average: r._avg.overall === null ? null : Math.round(r._avg.overall * 10) / 10, count: r._count }]));
  const usage = new Map<string, { texts: number; parts: number }>();
  for (const t of sent) {
    const k = `${t.settingId}|${t.createdAt >= thisStart ? "this" : "last"}`;
    const u = usage.get(k) ?? { texts: 0, parts: 0 };
    usage.set(k, { texts: u.texts + 1, parts: u.parts + t.parts });
  }

  return (
    <div className="space-y-6">
      <PageTitle icon="🛟">OMG team</PageTitle>
      <TeamTabs current="clients" />

      <section className="card">
        <h2 className="text-lg font-extrabold">Invite a new client</h2>
        <p className="mb-4 text-sm text-gray-700">Only people with an invitation link can create an account. Each link is for one email address.</p>
        <InviteForm action={inviteClient} />
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Invitations not used yet</h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-gray-700">None.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {pending.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-bold">{i.email}{i.note && <span className="font-normal text-gray-700"> · {i.note}</span>}</p>
                  <p className="text-gray-600">Created {formatDateTime(i.createdAt)}{i.createdBy ? ` by ${i.createdBy.name}` : ""} · expires {formatDate(i.expiresAt)}</p>
                </div>
                <form action={revokeInvite.bind(null, i.id)}>
                  <SubmitButton className="btn-secondary min-h-9 px-4">Cancel invitation</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Clients</h2>
        <p className="mb-3 text-sm text-gray-700">Every setting with an account. Switching a client off signs everyone in that setting out and stops them signing in. Their records are kept. Turn on the daily texts add-on for clients who have paid for it.</p>
        <ul className="divide-y divide-gray-100">
          {settings.map((s) => {
            const thisMonth = usage.get(`${s.id}|this`), lastMonth = usage.get(`${s.id}|last`);
            return (
              <li key={s.id} className="grid gap-4 py-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <div className="min-w-0 text-sm">
                  <p className="break-words text-base font-extrabold">{s.name}</p>
                  <p className="break-words">{s.users[0] ? <>{s.users[0].name} · <span className="text-gray-600">{s.users[0].email}</span></> : "No owner"}</p>
                  <p className="text-gray-600">{s._count.users} staff · {s._count.children} children · joined {formatDate(s.createdAt)}</p>
                  <p className="mt-1">💌 Parent rating: {ratings.get(s.id) ? <><Stars value={ratings.get(s.id)!.average} /> <span className="text-gray-600">({ratings.get(s.id)!.count})</span></> : <span className="text-gray-600">no feedback yet</span>}</p>
                </div>
                <div className="text-sm">
                  <p className="label">Access to OMG</p>
                  {s.id === me.settingId ? (
                    <p className="text-gray-600">Your team account</p>
                  ) : (
                    <form action={setClientActive.bind(null, s.id, !s.active)} className="flex flex-wrap items-center gap-2">
                      <span className={`pill ${s.active ? "bg-lime-100 text-lime-900" : "bg-gray-200 text-gray-800"}`}>{s.active ? "On" : "Switched off"}</span>
                      <SubmitButton className={s.active ? "btn-danger min-h-9 px-3" : "btn-secondary min-h-9 px-3"}>
                        {s.active ? "Switch off" : "Switch on"}<span className="sr-only"> {s.name}</span>
                      </SubmitButton>
                    </form>
                  )}
                </div>
                <div className="text-sm">
                  <p className="label">💬 Daily texts add-on</p>
                  <form action={setTextAddon.bind(null, s.id, !s.textAddon)} className="flex flex-wrap items-center gap-2">
                    <span className={`pill ${s.textAddon ? "bg-lime-100 text-lime-900" : "bg-gray-200 text-gray-800"}`}>{s.textAddon ? "On" : "Off"}</span>
                    <SubmitButton className={s.textAddon ? "btn-secondary min-h-9 px-3" : "btn-primary min-h-9 px-3"}>
                      {s.textAddon ? "Turn off" : "Turn on"}<span className="sr-only"> daily texts for {s.name}</span>
                    </SubmitButton>
                  </form>
                  {(thisMonth || lastMonth || s.textAddon) && (
                    <p className="mt-1 text-xs text-gray-700">
                      This month: {thisMonth?.texts ?? 0} texts, {thisMonth?.parts ?? 0} credits · Last month: {lastMonth?.texts ?? 0} texts, {lastMonth?.parts ?? 0} credits
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="card">
        <h2 className="text-lg font-extrabold">💬 Daily texts: check the connection</h2>
        <p className="mt-1 mb-3 text-sm text-gray-700">
          Text service: {smsProvider() ? <strong className="text-lime-800">{smsProvider()} connected</strong> : <strong className="text-red-800">not connected (no key in Render)</strong>}.
          Send yourself a test text to check everything works. It uses one credit.
        </p>
        <TestTextForm action={sendTestText} />
        <h3 className="mt-6 font-extrabold">Latest daily texts (all clients)</h3>
        {recentTexts.length === 0 ? (
          <p className="text-sm text-gray-700">None yet. A text is only made when a child is signed out, their setting has the add-on on, and a parent has Daily text switched on.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {recentTexts.map((t) => (
              <li key={t.id} className="py-2">
                <span className={`pill ${t.status === "SENT" ? "bg-lime-100 text-lime-900" : t.status === "FAILED" ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"}`}>{t.status === "SENT" ? "Sent" : t.status === "FAILED" ? "Failed" : "Not sent"}</span>{" "}
                {formatDateTime(t.createdAt)} · {t.setting.name} · {t.child.firstName} → {t.toName}
                {t.error && <p className="mt-0.5 break-words text-red-900">{t.error}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
