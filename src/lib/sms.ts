import "server-only";

export type SmsResult = { ok: true; ref: string; parts?: number } | { ok: false; error: string; notConfigured?: boolean };

const URL_DEFAULT = "https://api.thesmsworks.co.uk/v1/message/send";

/**
 * Sends one text through The SMS Works (UK). Set SMSWORKS_API_KEY in Render to the
 * API key from your SMS Works account (paste it exactly as shown there).
 */
export async function sendSms(sender: string, to: string, content: string): Promise<SmsResult> {
  const key = process.env.SMSWORKS_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!key) return { ok: false, error: "Texting isn't set up yet (no SMS account key in Render).", notConfigured: true };
  const attempt = (authorization: string) =>
    fetch(process.env.SMSWORKS_API_URL || URL_DEFAULT, {
      method: "POST",
      headers: { Authorization: authorization, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ sender, destination: to, content }),
      signal: AbortSignal.timeout(15_000),
    });
  try {
    let res = await attempt(key);
    // The key is usually shown as "JWT eyJ..."; accept it pasted without the "JWT " start too.
    if ((res.status === 401 || res.status === 403) && !/^jwt\s/i.test(key)) res = await attempt(`JWT ${key}`);
    const raw = await res.text();
    let data: { messageid?: string; credits?: number; message?: string; error?: string; status?: string } = {};
    try { data = JSON.parse(raw); } catch { /* not JSON */ }
    if (!res.ok) {
      const why = data.message || data.error || raw.slice(0, 200) || res.statusText;
      const hint = res.status === 401 || res.status === 403 ? " Check the key in Render matches your SMS Works account." : res.status === 402 ? " The account may be out of credit." : "";
      return { ok: false, error: `Text service refused it (${res.status}): ${why}.${hint}` };
    }
    return { ok: true, ref: String(data.messageid ?? ""), parts: typeof data.credits === "number" ? data.credits : undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Text service didn't answer in time." : "Couldn't reach the text service." };
  }
}

export const smsConfigured = () => !!process.env.SMSWORKS_API_KEY?.trim();
