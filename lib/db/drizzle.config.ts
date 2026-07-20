import { defineConfig } from "drizzle-kit";
import { readFileSync } from "node:fs";
import path from "path";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

// Mirror the runtime TLS logic in src/index.ts so `db push` works against RDS.
function resolveSsl() {
  if (process.env.DATABASE_SSL !== "true") return undefined;
  const caPath = process.env.DATABASE_SSL_CA_PATH;
  if (caPath) {
    return { ca: readFileSync(caPath, "utf8"), rejectUnauthorized: true };
  }
  return { rejectUnauthorized: false };
}

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
    ssl: resolveSsl(),
  },
});
