import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { TeamTabs } from "@/components/support/TeamTabs";
import { db } from "@/lib/db";
import { requireSupportTeam } from "@/lib/support";
import { formatDate, formatDateTime } from "@/lib/time";
import { smartsuiteConfigured } from "@/lib/smartsuite";
import { lastSync, smartsuiteClients } from "@/lib/smartsuite-sync";
import { CLIENT, CLIENT_STATUS, RELEASE_DAYS_BEFORE, text } from "@/lib/smartsuite-map";
import { deleteTerm, linkSetting, releaseNow, runSync, saveTerm } from "./actions";
import { ActionButton, TermForm } from "./Forms";

export const dynamic = "force-dynamic";

const RESULT_STYLE: Record<string, string> = {
  CREATED: "bg-lime-100 text-lime-900", UPDATED: "bg-sky-100 text-sky-900", ERROR: "bg-red-100 text-red-900",
  SKIPPED: "bg-amber-100 text-amber-900", RUN: "bg-gray-100 text-gray-800",
};
const RESULT_LABEL: Record<string, string> = { CREATED: "Added", UPDATED: "Updated", ERROR: "Failed", SKIPPED: "Not added", RUN: "Check" };

// OMG team: link client accounts to SmartSuite and see children coming across.
export default async function SmartSuitePage() {
  const me = await requireSupportTeam();
  const connected = smartsuiteConfigured();
  const [settings, terms, logs] = await Promise.all([
    db.setting.findMany({ where: { NOT: { id: me.settingId } }, select: { id: true, name: true, smartsuiteId: true, _count: { select: { children: { where: { smartsuiteId: { not: null } } } } } }, orderBy: { name: "asc" } }),
    db.term.findMany({ orderBy: { startDate: "asc" } }),
    db.syncLog.findMany({ orderBy: { at: "desc" }, take: 40 }),
  ]);
  let clients: { id: string; name: string; status: string; email: string }[] = [];
  let clientsError = "";
  if (connected) {
    try {
      clients = (await smartsuiteClients())
        .map((r) => ({ id: r.id, name: text(r.title) || "(no name)", status: CLIENT_STATUS[text(r[CLIENT.status])] ?? "", email: text(r[CLIENT.email]) }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) {
      clientsError = e instanceof Error ? e.message : "Couldn't reach SmartSuite.";
    }
  }
  const settingNames = new Map(settings.map((s) => [s.id, s.name]));
  const last = lastSync();

  return (
    <div className="space-y-6">
      <PageTitle icon="🛟">OMG team</PageTitle>
      <TeamTabs current="smartsuite" />

      <section className="card space-y-3">
        <h2 className="text-lg font-extrabold">🔗 SmartSuite connection</h2>
        <p className="text-sm text-gray-700">
          {connected ? <strong className="text-lime-800">Connected.</strong> : <strong className="text-red-800">Not connected: add SMARTSUITE_API_KEY and SMARTSUITE_WORKSPACE_ID in Render.</strong>}{" "}
          When OMG approves a family and the Children Record is made, the child is added to their childminder&apos;s Child profiles {RELEASE_DAYS_BEFORE} days before their first term,
          so there&apos;s time to make changes in SmartSuite first. After that, any change in SmartSuite reaches the app at the next check. The app checks every 30 minutes.
          Nothing is ever deleted.
        </p>
        <p className="text-sm text-gray-700">
          💌 Each linked client&apos;s rating from parents (last 12 months) is also sent to SmartSuite, into two number fields in Clients &amp; Settings
          called <strong>Parent Feedback Rating</strong> and <strong>Parent Feedback Responses</strong>. Add those fields in SmartSuite once.
        </p>
        {connected && <ActionButton action={runSync} label="Check SmartSuite now" />}
        {last && <p className="text-xs text-gray-600">Last check: {formatDateTime(last.ranAt)}.</p>}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Children waiting to be added</h2>
        {!last ? (
          <p className="mt-2 text-sm text-gray-700">Shown after the next check{connected ? ": click Check SmartSuite now" : ""}.</p>
        ) : last.waiting.length === 0 ? (
          <p className="mt-2 text-sm text-gray-700">None. Every approved child is in the app.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {last.waiting.map((w) => (
              <li key={w.recordId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{w.name}{w.settingName && <span className="font-normal text-gray-700"> · {w.settingName}</span>}</p>
                  <p className="text-gray-700">{w.added ? <strong className="text-lime-800">✅ Added to their Child profiles.</strong> : w.releaseOn ? `${w.term}: will be added on ${formatDate(new Date(`${w.releaseOn}T12:00:00Z`))}.` : w.reason}</p>
                </div>
                {w.settingName && w.releaseOn && !w.added && <ActionButton action={releaseNow.bind(null, w.recordId)} label="Add now" className="btn-secondary min-h-9 px-4" />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Link clients to SmartSuite</h2>
        <p className="mb-3 text-sm text-gray-700">Choose each app account&apos;s record in Clients &amp; Settings. Children only come across for linked clients.</p>
        {clientsError && <p role="alert" className="mb-3 text-sm font-bold text-red-800">{clientsError}</p>}
        {settings.length === 0 ? <p className="text-sm text-gray-700">No client accounts yet.</p> : (
          <ul className="divide-y divide-gray-100">
            {settings.map((s) => (
              <li key={s.id} className="flex flex-wrap items-end gap-3 py-3 text-sm">
                <div className="min-w-48 flex-1">
                  <p className="font-bold">{s.name}</p>
                  <p className="text-gray-600">{s.smartsuiteId ? `Linked · ${s._count.children} children from SmartSuite` : "Not linked"}</p>
                </div>
                {connected && !clientsError && (
                  <form action={linkSetting.bind(null, s.id)} className="flex flex-wrap items-end gap-2">
                    <label className="sr-only" htmlFor={`ss-${s.id}`}>SmartSuite record for {s.name}</label>
                    <select className="input max-w-72" id={`ss-${s.id}`} name="smartsuiteId" defaultValue={s.smartsuiteId ?? ""}>
                      <option value="">Not linked</option>
                      {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status && ` (${c.status})`}{c.email && ` · ${c.email}`}</option>)}
                      {s.smartsuiteId && !clients.some((c) => c.id === s.smartsuiteId) && <option value={s.smartsuiteId}>Record no longer in SmartSuite</option>}
                    </select>
                    <SubmitButton className="btn-secondary min-h-9 px-4">Save<span className="sr-only"> link for {s.name}</span></SubmitButton>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-extrabold">📅 Term dates</h2>
        <p className="text-sm text-gray-700">
          A child&apos;s first term comes from their Funding Record&apos;s Funding Period. If they have none, it&apos;s the first term starting after OMG approved them.
          Name each term exactly as in SmartSuite. Check these dates against the local authority&apos;s.
        </p>
        <ul className="divide-y divide-gray-100 text-sm">
          {terms.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span><strong>{t.name}</strong> starts {formatDate(t.startDate)}</span>
              <form action={deleteTerm.bind(null, t.id)}><SubmitButton className="btn-danger min-h-9 px-3">Remove<span className="sr-only"> {t.name}</span></SubmitButton></form>
            </li>
          ))}
        </ul>
        <TermForm action={saveTerm} />
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Sync log</h2>
        <p className="mb-2 text-sm text-gray-700">The latest 40 entries. Children&apos;s details are never stored here, only SmartSuite record IDs.</p>
        {logs.length === 0 ? <p className="text-sm text-gray-700">Nothing yet.</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className="py-2">
                <span className={`pill ${RESULT_STYLE[l.result] ?? "bg-gray-100 text-gray-800"}`}>{RESULT_LABEL[l.result] ?? l.result}</span>{" "}
                {formatDateTime(l.at)}{l.settingId && settingNames.has(l.settingId) ? ` · ${settingNames.get(l.settingId)}` : ""}{l.recordId && <span className="text-gray-500"> · {l.recordId}</span>}
                {l.message && <p className="mt-0.5 break-words text-gray-700">{l.message}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
