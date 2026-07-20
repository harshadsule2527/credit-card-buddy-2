/**
 * Opaque session tokens backed by the `sessions` table.
 *
 * The raw token is a 256-bit random string sent to the client in an httpOnly
 * cookie. Only its SHA-256 hash is stored in the DB, so a database leak cannot
 * be used to forge active sessions. Sessions expire after SESSION_TTL_DAYS.
 */

import { randomBytes, createHash } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import { db, sessionsTable } from "@workspace/db";
import { sessionTtlDays } from "./env";

export const SESSION_COOKIE = "ct_session";

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/** Create a session for a user and return the raw token (store in cookie). */
export async function createSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  const rawToken = randomBytes(32).toString("hex");
  const id = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + sessionTtlDays * 24 * 60 * 60 * 1000);
  await db.insert(sessionsTable).values({ id, userId, expiresAt });
  return { token: rawToken, expiresAt };
}

/** Resolve a raw token to a userId, or null if missing/expired. Expired rows are cleaned up. */
export async function resolveSession(rawToken: string): Promise<number | null> {
  const id = hashToken(rawToken);
  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await db.delete(sessionsTable).where(eq(sessionsTable.id, id));
    return null;
  }
  return session.userId;
}

/** Delete a session by its raw token (logout). Safe to call with an unknown token. */
export async function destroySession(rawToken: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.id, hashToken(rawToken)));
}

/** Best-effort purge of expired sessions. */
export async function purgeExpiredSessions(): Promise<void> {
  await db.delete(sessionsTable).where(lt(sessionsTable.expiresAt, new Date()));
}
