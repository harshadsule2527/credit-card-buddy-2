/**
 * Minimal Google OAuth 2.0 (Authorization Code flow) helper.
 *
 * We exchange the authorization code for tokens directly with Google's token
 * endpoint over TLS and read the identity claims from the returned id_token.
 * Because the token comes straight from Google over an authenticated TLS
 * channel (not via the browser), we can trust its claims without separately
 * verifying the JWT signature — this is the "code" flow Google documents for
 * confidential server-side clients.
 */

import { google } from "./env";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export interface GoogleProfile {
  sub: string; // stable Google user id
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
}

/** Build the Google consent screen URL. `state` guards against CSRF. */
export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: google.clientId,
    redirect_uri: google.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

/** Decode a JWT payload segment without verifying the signature (see module doc). */
function decodeJwtPayload(idToken: string): Record<string, unknown> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Malformed id_token");
  const payload = Buffer.from(parts[1], "base64url").toString("utf8");
  return JSON.parse(payload) as Record<string, unknown>;
}

/** Exchange an authorization code for the user's Google profile. */
export async function exchangeCodeForProfile(code: string): Promise<GoogleProfile> {
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: google.clientId,
      client_secret: google.clientSecret,
      redirect_uri: google.redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Google token exchange failed (${res.status}): ${detail}`);
  }

  const tokens = (await res.json()) as { id_token?: string };
  if (!tokens.id_token) throw new Error("Google token response missing id_token");

  const claims = decodeJwtPayload(tokens.id_token);

  // Validate the token was minted for this client and by Google.
  const aud = claims.aud;
  if (aud !== google.clientId) throw new Error("id_token audience mismatch");
  const iss = claims.iss;
  if (iss !== "https://accounts.google.com" && iss !== "accounts.google.com") {
    throw new Error("id_token issuer mismatch");
  }

  const sub = typeof claims.sub === "string" ? claims.sub : null;
  const email = typeof claims.email === "string" ? claims.email : null;
  if (!sub || !email) throw new Error("id_token missing sub/email");

  return {
    sub,
    email,
    emailVerified: claims.email_verified === true,
    name: typeof claims.name === "string" ? claims.name : null,
    picture: typeof claims.picture === "string" ? claims.picture : null,
  };
}
