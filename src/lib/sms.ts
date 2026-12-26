import "server-only";

export type SmsResult = { ok: true; ref: string; parts?: number } | { ok: false; error: string; notConfigured?: boolean };

/**
 * Which text service is connected (set in Render):
 * - ClickSend: CLICKSEND_USERNAME and CLICKSEND_API_KEY (Dashboard → Developers → API Credentials).
 *   Optional CLICKSEND_SENDER sends every text from one approved sender name.
 * - The SMS Works: SMSWORKS_API_KEY.
 */
export function smsProvider(): "ClickSend" | "The SMS Works" | null {
  if (process.env.CLICKSEND_USERNAME?.trim() && process.env.CLICKSEND_API_KEY?.trim()) return "ClickSend";
  if (process.env.SMSWORKS_API_KEY?.trim()) return "The SMS Works";
  return null;
}
export const smsConfigured = () => smsProvider() !== null;

/**
 * Whether texts show a sender name. With ClickSend and no approved name (CLICKSEND_SENDER),
 * texts come from ClickSend's shared UK numbers instead.
 */
export const usesSenderName = () => smsProvider() === "The SMS Works" || (smsProvider() === "ClickSend" && !!clean(process.env.CLICKSEND_SENDER));

/** Sends one text to a UK mobile given as 447XXXXXXXXX. */
export async function sendSms(sender: string, to: string, content: string): Promise<SmsResult> {
  const provider = smsProvider();
  if (!provider) return { ok: false, error: "Texting isn't set up yet (no text service key in Render).", notConfigured: true };
  try {
    return provider === "ClickSend" ? await viaClickSend(sender, to, content) : await viaSmsWorks(sender, to, content);
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Text service didn't answer in time." : "Couldn't reach the text service." };
  }
}

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "");

async function viaClickSend(sender: string, to: string, content: string): Promise<SmsResult> {
  const auth = Buffer.from(`${clean(process.env.CLICKSEND_USERNAME)}:${clean(process.env.CLICKSEND_API_KEY)}`).toString("base64");
  // Only an approved name can be used; without one, leave "from" out so ClickSend uses a shared number.
  const from = clean(process.env.CLICKSEND_SENDER);
  void sender;
  const res = await fetch(process.env.CLICKSEND_API_URL || "https://rest.clicksend.com/v3/sms/send", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ messages: [{ source: "omg-app", ...(from ? { from } : {}), to: `+${to}`, body: content }] }),
    signal: AbortSignal.timeout(15_000),
  });
  const raw = await res.text();
  let data: { response_code?: string; response_msg?: string; data?: { messages?: { status?: string; message_id?: string; message_parts?: number }[] } } = {};
  try { data = JSON.parse(raw); } catch { /* not JSON */ }
  if (!res.ok) {
    const hint = res.status === 401 ? " Check CLICKSEND_USERNAME and CLICKSEND_API_KEY in Render." : "";
    return { ok: false, error: `ClickSend refused it (${res.status}): ${data.response_msg || data.response_code || raw.slice(0, 200)}.${hint}` };
  }
  // The request can succeed while the message itself is refused (e.g. no credit, sender name not allowed).
  const m = data.data?.messages?.[0];
  if (!m || m.status !== "SUCCESS") {
    const status = m?.status ?? data.response_code ?? "UNKNOWN";
    const hints: Record<string, string> = {
      INSUFFICIENT_CREDIT: " Top up your ClickSend account.",
      INVALID_SENDER_ID: " The sender name isn't allowed: register it in ClickSend (Sender IDs) or set CLICKSEND_SENDER.",
      INVALID_RECIPIENT: " Check the parent's mobile number.",
      COUNTRY_NOT_ENABLED: " Enable UK sending in your ClickSend account.",
    };
    return { ok: false, error: `ClickSend didn't send it: ${status}.${hints[status] ?? ""}` };
  }
  return { ok: true, ref: m.message_id ?? "", parts: typeof m.message_parts === "number" ? m.message_parts : undefined };
}

async function viaSmsWorks(sender: string, to: string, content: string): Promise<SmsResult> {
  const key = clean(process.env.SMSWORKS_API_KEY);
  const attempt = (authorization: string) =>
    fetch(process.env.SMSWORKS_API_URL || "https://api.thesmsworks.co.uk/v1/message/send", {
      method: "POST",
      headers: { Authorization: authorization, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ sender, destination: to, content }),
      signal: AbortSignal.timeout(15_000),
    });
  let res = await attempt(key);
  // The key is usually shown as "JWT eyJ..."; accept it pasted without the "JWT " start too.
  if ((res.status === 401 || res.status === 403) && !/^jwt\s/i.test(key)) res = await attempt(`JWT ${key}`);
  const raw = await res.text();
  let data: { messageid?: string; credits?: number; message?: string; error?: string } = {};
  try { data = JSON.parse(raw); } catch { /* not JSON */ }
  if (!res.ok) {
    const why = data.message || data.error || raw.slice(0, 200) || res.statusText;
    const hint = res.status === 401 || res.status === 403 ? " Check the key in Render matches your SMS Works account." : res.status === 402 ? " The account may be out of credit." : "";
    return { ok: false, error: `Text service refused it (${res.status}): ${why}.${hint}` };
  }
  return { ok: true, ref: String(data.messageid ?? ""), parts: typeof data.credits === "number" ? data.credits : undefined };
}
