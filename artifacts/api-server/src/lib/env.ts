/**
 * Environment configuration, validated once at boot.
 *
 * Importing this module throws immediately if required variables are missing or
 * malformed, so the process fails fast with a clear message instead of erroring
 * deep inside a request handler.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value : fallback;
}

export const isProduction = process.env.NODE_ENV === "production";

/**
 * Public base URL the browser uses to reach this app, e.g.
 * https://cardtrack.example.com. Used to build the Google OAuth redirect URI
 * and to lock down CORS. Defaults to localhost for local dev.
 */
export const appUrl = optional("APP_URL", "http://localhost:8080").replace(/\/+$/, "");

export const google = {
  clientId: required("GOOGLE_CLIENT_ID"),
  clientSecret: required("GOOGLE_CLIENT_SECRET"),
  // Must exactly match an Authorized redirect URI in the Google Cloud console.
  redirectUri: optional("GOOGLE_REDIRECT_URI", `${appUrl}/api/auth/google/callback`),
};

/** Session lifetime in days before a login expires and the user must re-auth. */
export const sessionTtlDays = Number(optional("SESSION_TTL_DAYS", "30"));
