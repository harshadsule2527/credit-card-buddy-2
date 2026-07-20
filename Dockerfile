# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# CardTrack — production image
#
# Multi-stage build:
#   1. builder — install all deps, build the React frontend and the API bundle
#   2. runner  — slim image with the build output plus node_modules, so it can
#      both serve the app and run `drizzle-kit push` for schema migrations.
#
# The API is an esbuild bundle (artifacts/api-server/dist/index.mjs) and the
# frontend is static (artifacts/card-reminder/dist/public). The server serves
# the frontend from process.cwd(), so the container runs from /app.
# ---------------------------------------------------------------------------

FROM node:22-bookworm-slim AS builder
WORKDIR /app

# pnpm via corepack, pinned to the version this workspace uses.
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

# Install dependencies first for better layer caching. Copy every package.json
# in the workspace so pnpm can resolve the full dependency graph.
COPY pnpm-workspace.yaml pnpm-lock.yaml .npmrc package.json ./
COPY lib ./lib
COPY artifacts ./artifacts
COPY scripts ./scripts
COPY tsconfig.base.json tsconfig.json ./

# Full install (dev deps needed for the build + later migrations).
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# Build frontend then API (API build runs the workspace typecheck via its script).
RUN pnpm --filter @workspace/card-reminder run build \
    && pnpm --filter @workspace/api-server run build

# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

# Copy the whole built workspace (including node_modules) so the container can
# run both the server and `pnpm --filter @workspace/db run push` migrations.
COPY --from=builder /app ./

# The API reads PORT from the environment; document the default.
ENV PORT=8080
EXPOSE 8080

# Run as the built-in non-root user for defense in depth.
USER node

CMD ["node", "--enable-source-maps", "artifacts/api-server/dist/index.mjs"]
