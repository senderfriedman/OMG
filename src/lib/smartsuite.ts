import "server-only";

/**
 * SmartSuite REST API client. The key and workspace ID live in Render's secret
 * settings (SMARTSUITE_API_KEY, SMARTSUITE_WORKSPACE_ID), never in the code.
 */
export type SsRecord = { id: string; title?: string; [field: string]: unknown };

const base = () => (process.env.SMARTSUITE_API_URL || "https://app.smartsuite.com/api/v1").replace(/\/$/, "");
const clean = (v: string | undefined) => (v ?? "").trim();

export const smartsuiteConfigured = () => !!clean(process.env.SMARTSUITE_API_KEY) && !!clean(process.env.SMARTSUITE_WORKSPACE_ID);

async function call(path: string, init: { method: string; body?: unknown }) {
  const res = await fetch(base() + path, {
    method: init.method,
    headers: {
      Authorization: `Token ${clean(process.env.SMARTSUITE_API_KEY)}`,
      "Account-Id": clean(process.env.SMARTSUITE_WORKSPACE_ID),
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) {
    const hint = res.status === 401 || res.status === 403 ? " Check SMARTSUITE_API_KEY and SMARTSUITE_WORKSPACE_ID in Render." : "";
    throw new Error(`SmartSuite replied ${res.status}.${hint}`);
  }
  return text ? JSON.parse(text) : null;
}

/** Every record in a table, 200 at a time. */
export async function listRecords(tableId: string): Promise<SsRecord[]> {
  const all: SsRecord[] = [];
  for (let offset = 0; offset < 20_000; offset += 200) {
    const data = await call(`/applications/${tableId}/records/list/?offset=${offset}&limit=200`, { method: "POST", body: { sort: [], filter: {} } });
    const items: SsRecord[] = Array.isArray(data?.items) ? data.items : [];
    all.push(...items);
    if (items.length < 200 || (typeof data?.total === "number" && all.length >= data.total)) break;
  }
  return all;
}
