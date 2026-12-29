import "server-only";

export type EmailResult = { ok: true; ref: string } | { ok: false; error: string; notConfigured?: boolean };

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "");
const base = () => clean(process.env.CLICKSEND_EMAIL_API_URL) || "https://rest.clicksend.com/v3";

/**
 * Emails go through ClickSend (the same account as the texts). EMAIL_FROM is the sender
 * address, which must be added and verified in ClickSend first (Email > Settings > Sending addresses).
 */
export const emailConfigured = () =>
  !!clean(process.env.CLICKSEND_USERNAME) && !!clean(process.env.CLICKSEND_API_KEY) && !!clean(process.env.EMAIL_FROM);

const authHeader = () => `Basic ${Buffer.from(`${clean(process.env.CLICKSEND_USERNAME)}:${clean(process.env.CLICKSEND_API_KEY)}`).toString("base64")}`;

let senderId: { address: string; id: string } | null = null;

/** ClickSend wants the ID of a verified sending address, not the address itself. */
async function fromId(): Promise<string> {
  const address = clean(process.env.EMAIL_FROM).toLowerCase();
  if (senderId?.address === address) return senderId.id;
  const res = await fetch(`${base()}/email/addresses?limit=100`, { headers: { Authorization: authHeader(), Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
  if (res.status === 401) throw new Error("ClickSend refused the login: check CLICKSEND_USERNAME and CLICKSEND_API_KEY in Render.");
  if (!res.ok) throw new Error(`ClickSend replied ${res.status} when looking up the sending address.`);
  const json = await res.json().catch(() => null);
  const list: Record<string, unknown>[] = json?.data?.data ?? json?.data ?? [];
  const match = (Array.isArray(list) ? list : []).find((a) => String(a.email_address ?? "").toLowerCase() === address);
  if (!match) throw new Error(`${address} isn't a sending address in ClickSend yet: add it there and click the link ClickSend emails you.`);
  if (match.verified === 0 || match.verified === false || match.verified === "0") throw new Error(`${address} isn't verified in ClickSend yet: click the link ClickSend emailed to it.`);
  senderId = { address, id: String(match.email_address_id) };
  return senderId.id;
}

/** Sends one email. `html` is the whole body. */
export async function sendEmail(to: string, fromName: string, subject: string, html: string): Promise<EmailResult> {
  if (!emailConfigured()) return { ok: false, error: "Email isn't set up yet (EMAIL_FROM and the ClickSend keys in Render).", notConfigured: true };
  try {
    const res = await fetch(`${base()}/email/send`, {
      method: "POST",
      headers: { Authorization: authHeader(), "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ to: [{ email: to }], from: { email_address_id: await fromId(), name: fromName.slice(0, 60) }, subject, body: html }),
      signal: AbortSignal.timeout(20_000),
    });
    const raw = await res.text();
    let data: { response_code?: string; response_msg?: string; data?: { message_id?: string; status?: string } } = {};
    try { data = JSON.parse(raw); } catch { /* not JSON */ }
    if (!res.ok) return { ok: false, error: `ClickSend didn't send it (${res.status}): ${data.response_msg || data.response_code || raw.slice(0, 160)}` };
    return { ok: true, ref: data.data?.message_id ?? "" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? (e.name === "TimeoutError" ? "ClickSend didn't answer in time." : e.message) : "Couldn't reach ClickSend." };
  }
}

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
