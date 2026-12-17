import "server-only";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { db } from "./db";
import { hashToken } from "./auth";

export const INVITE_DAYS = 7;

/** Makes a new invitation and returns the one-time token for its link. Only the hash is stored. */
export async function createInvite(email: string, note: string, createdById: string) {
  const token = randomBytes(32).toString("base64url");
  const invite = await db.invite.create({
    data: {
      tokenHash: hashToken(token),
      email,
      note,
      createdById,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return { invite, token };
}

/** The invitation for a link token, if it has not been used, cancelled or expired. */
export async function findValidInvite(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const invite = await db.invite.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!invite || invite.usedAt || invite.revokedAt || invite.expiresAt < new Date()) return null;
  return invite;
}

/** Full sign-up URL for a token, using the address the app is being served from. */
export async function inviteUrl(token: string) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}/signup?invite=${token}`;
}
