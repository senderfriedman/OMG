import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { TeamTabs } from "@/components/support/TeamTabs";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/time";
import { requireSupportTeam } from "@/lib/support";
import { inviteClient, revokeInvite, setClientActive, setTextAddon } from "./actions";
import { InviteForm } from "./InviteForm";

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
          <ul className="mt-2 divide-y divide-[#f3ebdf]">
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

      <section className="card overflow-x-auto">
        <h2 className="text-lg font-extrabold">Clients</h2>
        <p className="mb-3 text-sm text-gray-700">Every setting with an account. Switching a client off signs everyone in that setting out and stops them signing in. Their records are kept.</p>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-amber-50"><tr><th className="th">Setting</th><th className="th">Childminder</th><th className="th">People</th><th className="th">Joined</th><th className="th">Access</th><th className="th">Daily texts add-on</th></tr></thead>
          <tbody className="divide-y divide-[#f3ebdf]">
            {settings.map((s) => (
              <tr key={s.id}>
                <td className="td font-bold">{s.name}</td>
                <td className="td">{s.users[0] ? <>{s.users[0].name}<br /><span className="text-gray-600">{s.users[0].email}</span></> : "—"}</td>
                <td className="td">{s._count.users} staff · {s._count.children} children</td>
                <td className="td whitespace-nowrap">{formatDate(s.createdAt)}</td>
                <td className="td">
                  {s.id === me.settingId ? (
                    <span className="text-gray-600">Your team account</span>
                  ) : (
                    <form action={setClientActive.bind(null, s.id, !s.active)} className="flex flex-wrap items-center gap-2">
                      <span className={`pill ${s.active ? "bg-lime-100 text-lime-900" : "bg-gray-200 text-gray-800"}`}>{s.active ? "On" : "Switched off"}</span>
                      <SubmitButton className={s.active ? "btn-danger min-h-9 px-3" : "btn-secondary min-h-9 px-3"}>
                        {s.active ? "Switch off" : "Switch on"}<span className="sr-only"> {s.name}</span>
                      </SubmitButton>
                    </form>
                  )}
                </td>
                <td className="td">
                  <form action={setTextAddon.bind(null, s.id, !s.textAddon)} className="flex flex-wrap items-center gap-2">
                    <span className={`pill ${s.textAddon ? "bg-lime-100 text-lime-900" : "bg-gray-200 text-gray-800"}`}>{s.textAddon ? "On" : "Off"}</span>
                    <SubmitButton className="btn-secondary min-h-9 px-3">{s.textAddon ? "Turn off" : "Turn on"}<span className="sr-only"> daily texts for {s.name}</span></SubmitButton>
                  </form>
                  {(usage.get(`${s.id}|this`) || usage.get(`${s.id}|last`)) ? (
                    <p className="mt-1 text-xs text-gray-700">
                      This month: {usage.get(`${s.id}|this`)?.texts ?? 0} texts, {usage.get(`${s.id}|this`)?.parts ?? 0} credits<br />
                      Last month: {usage.get(`${s.id}|last`)?.texts ?? 0} texts, {usage.get(`${s.id}|last`)?.parts ?? 0} credits
                    </p>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
