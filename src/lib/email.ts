import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export type EmailResult = { ok: true; ref: string } | { ok: false; error: string; notConfigured?: boolean };

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "");

/**
 * Emails go out through OMG's Google Workspace mailbox (SMTP with an app password), set in Render:
 * EMAIL_USER (the mailbox, e.g. feedback@theofstedmanagementgroup.co.uk) and EMAIL_APP_PASSWORD.
 * Each email shows the childminder's setting name as the sender and replies go to the childminder.
 */
export const emailConfigured = () => !!clean(process.env.EMAIL_USER) && !!clean(process.env.EMAIL_APP_PASSWORD);

let transport: Transporter | null = null;
function mailer() {
  transport ??= nodemailer.createTransport({
    host: clean(process.env.EMAIL_SMTP_HOST) || "smtp.gmail.com",
    port: Number(process.env.EMAIL_SMTP_PORT) || 465,
    secure: (Number(process.env.EMAIL_SMTP_PORT) || 465) === 465,
    auth: { user: clean(process.env.EMAIL_USER), pass: clean(process.env.EMAIL_APP_PASSWORD).replace(/\s+/g, "") },
    pool: true,
    maxConnections: 1,
    connectionTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return transport;
}

// Header-safe display name: no quotes, angle brackets or line breaks.
const displayName = (s: string) => s.replace(/["<>\r\n]/g, "").trim().slice(0, 70) || "Your childminder";

/** Sends one email. `fromName` is shown as the sender; replies go to `replyTo` if given. */
export async function sendEmail(o: { to: string; fromName: string; replyTo?: string; subject: string; html: string; text: string }): Promise<EmailResult> {
  if (!emailConfigured()) return { ok: false, error: "Email isn't set up yet (EMAIL_USER and EMAIL_APP_PASSWORD in Render).", notConfigured: true };
  try {
    const info = await mailer().sendMail({
      from: { name: displayName(o.fromName), address: clean(process.env.EMAIL_USER) },
      ...(o.replyTo ? { replyTo: { name: displayName(o.fromName), address: o.replyTo } } : {}),
      to: o.to,
      subject: o.subject.replace(/[\r\n]/g, " "),
      html: o.html,
      text: o.text,
    });
    if (info.rejected?.length) return { ok: false, error: "The email address was refused." };
    return { ok: true, ref: info.messageId ?? "" };
  } catch (e) {
    const err = e as { code?: string; responseCode?: number; message?: string };
    if (err.code === "EAUTH" || err.responseCode === 535) {
      return { ok: false, error: "Google refused the sign-in: check EMAIL_USER and EMAIL_APP_PASSWORD in Render (use an app password, not the normal password).", notConfigured: true };
    }
    if (err.responseCode === 550 || err.responseCode === 553) return { ok: false, error: "The email address was refused." };
    if (err.code === "ETIMEDOUT" || err.code === "ECONNECTION" || err.code === "ESOCKET") return { ok: false, error: "Couldn't reach Google's mail server. Try again later.", notConfigured: true };
    return { ok: false, error: `The email couldn't be sent${err.message ? `: ${err.message.slice(0, 160)}` : "."}` };
  }
}

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
