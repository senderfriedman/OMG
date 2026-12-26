import "server-only";

export type SmsResult = { ok: true; ref: string; parts?: number } | { ok: false; error: string; notConfigured?: boolean };

/**
 * Sends one text through The SMS Works (UK). Set SMSWORKS_API_KEY in Render to the
 * API key from your SMS Works account (paste it exactly as shown there).
 */
export async function sendSms(sender: string, to: string, content: string): Promise<SmsResult> {
  const key = process.env.SMSWORKS_API_KEY?.trim();
  if (!key) return { ok: false, error: "Texting isn't set up yet (no SMS account connected).", notConfigured: true };
  try {
    const res = await fetch(process.env.SMSWORKS_API_URL || "https://api.thesmsworks.co.uk/v1/message/send", {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ sender, destination: to, content }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as { messageid?: string; credits?: number; message?: string };
    if (!res.ok) return { ok: false, error: `Text service said: ${data.message ?? res.status}` };
    return { ok: true, ref: String(data.messageid ?? ""), parts: typeof data.credits === "number" ? data.credits : undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Text service didn't answer in time." : "Couldn't reach the text service." };
  }
}
