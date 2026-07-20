# CardTrack — Credit Card Bill Reminder

A personal finance app to track all your credit cards and get reminded of upcoming bills before they become overdue.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/card-reminder run dev` — run the frontend (uses `PORT` env var)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` (see `.env.example`)

## Stack

- pnpm workspaces, Node.js 22, TypeScript 5.9
- Frontend: React + Vite (artifacts/card-reminder)
- API: Express 5 (artifacts/api-server)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/db/src/schema/creditCards.ts` — credit_cards table
- `lib/db/src/schema/bills.ts` — bills table
- `artifacts/api-server/src/routes/cards.ts` — card CRUD routes
- `artifacts/api-server/src/routes/bills.ts` — bill CRUD routes
- `artifacts/api-server/src/routes/dashboard.ts` — dashboard/summary routes
- `artifacts/api-server/src/lib/transformers.ts` — numeric coercion helpers (Postgres numeric → JS number)
- `artifacts/card-reminder/src/` — React frontend

## Architecture decisions

- Postgres `numeric` columns return as strings; `transformers.ts` coerces them to numbers before Zod validation — all response parsers must use `parseCard`, `parseBill`, or `parseBillWithCard`.
- Bills are auto-marked overdue at query time (on list and dashboard endpoints) when their due date has passed and status is still "pending".
- Drizzle `date` columns use string (YYYY-MM-DD) format; Zod/Orval may parse these as `Date` objects — always convert with `.toISOString().split("T")[0]` before inserting.

## Product

- Dashboard with total outstanding, overdue bills, upcoming (7 day) bills
- Credit card management (add/edit/delete)
- Bill tracking per card with status (pending/paid/overdue)
- One-click "Mark Paid" from dashboard and bill list

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm run typecheck:libs` after changing `lib/db/src/schema/` before typechecking artifact packages.
- After any OpenAPI spec change, run codegen before touching routes: `pnpm --filter @workspace/api-spec run codegen`.
- Use `req.log` for logging inside Express handlers, never `console.log`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
