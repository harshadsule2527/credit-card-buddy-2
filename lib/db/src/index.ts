import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

/**
 * TLS configuration for the Postgres connection.
 *
 * - Managed Postgres (AWS RDS, Neon) requires TLS. Set DATABASE_SSL=true.
 * - DATABASE_SSL_CA_PATH: path to the provider's CA bundle (e.g. the RDS global
 *   bundle). When provided, the server certificate is fully verified.
 * - Without a CA path we still encrypt the connection but skip chain
 *   verification (rejectUnauthorized: false) — acceptable inside a private VPC
 *   where the DB is not publicly reachable, but verify the CA in stricter setups.
 * - Local Postgres typically needs no TLS; leave DATABASE_SSL unset.
 */
function resolveSsl(): pg.PoolConfig["ssl"] {
  if (process.env.DATABASE_SSL !== "true") return undefined;

  const caPath = process.env.DATABASE_SSL_CA_PATH;
  if (caPath) {
    return { ca: readFileSync(caPath, "utf8"), rejectUnauthorized: true };
  }
  return { rejectUnauthorized: false };
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: resolveSsl(),
});
export const db = drizzle(pool, { schema });

export * from "./schema";
