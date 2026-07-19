import { Router } from "express";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { buildAuthUrl, exchangeCodeForProfile } from "../lib/google-oauth";
import { createSession, destroySession, SESSION_COOKIE } from "../lib/sessions";
import { requireAuth } from "../middlewares/auth";
import { appUrl, isProduction, sessionTtlDays } from "../lib/env";

const router = Router();

const OAUTH_STATE_COOKIE = "ct_oauth_state";

function sessionCookieOptions(maxAgeMs: number) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeMs,
  };
}

/** Kick off Google OAuth: set a CSRF state cookie and redirect to Google. */
router.get("/auth/google", (_req, res) => {
  const state = randomBytes(16).toString("hex");
  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60 * 1000, // 10 minutes to complete the flow
  });
  res.redirect(buildAuthUrl(state));
});

/** OAuth callback: verify state, exchange code, upsert user, start session. */
router.get("/auth/google/callback", async (req, res): Promise<void> => {
  const { code, state } = req.query;
  const expectedState = req.cookies?.[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, { path: "/" });

  if (typeof code !== "string" || typeof state !== "string" || state !== expectedState) {
    res.redirect(`${appUrl}/login?error=oauth`);
    return;
  }

  try {
    const profile = await exchangeCodeForProfile(code);
    if (!profile.emailVerified) {
      res.redirect(`${appUrl}/login?error=unverified`);
      return;
    }

    // Upsert by Google's stable subject id.
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.googleId, profile.sub));
    let userId: number;
    if (existing) {
      await db
        .update(usersTable)
        .set({ email: profile.email, name: profile.name ?? existing.name, avatarUrl: profile.picture, lastLoginAt: new Date() })
        .where(eq(usersTable.id, existing.id));
      userId = existing.id;
    } else {
      const [created] = await db
        .insert(usersTable)
        .values({ googleId: profile.sub, email: profile.email, name: profile.name ?? profile.email, avatarUrl: profile.picture })
        .returning();
      userId = created.id;
    }

    const { token } = await createSession(userId);
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(sessionTtlDays * 24 * 60 * 60 * 1000));
    res.redirect(`${appUrl}/`);
  } catch (err) {
    req.log?.error({ err }, "Google OAuth callback failed");
    res.redirect(`${appUrl}/login?error=oauth`);
  }
});

/** Return the currently authenticated user. */
router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({ id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl });
});

/** Log out: destroy the session and clear the cookie. */
router.post("/auth/logout", async (req, res): Promise<void> => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token === "string" && token !== "") {
    await destroySession(token);
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.status(204).send();
});

export default router;
