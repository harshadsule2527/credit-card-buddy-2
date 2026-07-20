/**
 * Authentication middleware.
 *
 * `requireAuth` rejects unauthenticated requests with 401. On success it
 * attaches the authenticated user's id to `req.userId` for downstream handlers.
 */

import type { Request, Response, NextFunction } from "express";
import { resolveSession, SESSION_COOKIE } from "../lib/sessions";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== "string" || token === "") {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  try {
    const userId = await resolveSession(token);
    if (userId == null) {
      res.status(401).json({ error: "Session expired" });
      return;
    }
    req.userId = userId;
    next();
  } catch (err) {
    req.log?.error({ err }, "Failed to resolve session");
    res.status(500).json({ error: "Auth check failed" });
  }
}
