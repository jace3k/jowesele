# syntax=docker/dockerfile:1
#
# One image for app, worker and migrate services.
# Base: Debian bookworm-slim (glibc) rather than Alpine (musl), because sharp,
# @node-rs/argon2 and libheif-js ship reliable glibc prebuilt binaries; Alpine
# saves ~40 MB but risks native build/runtime surprises.
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# --- dependencies (cached on lockfile) ---------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# --- build: Next.js standalone + esbuild bundles (worker, migrate, scripts) ----
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build \
 && rm -rf dist/.run \
 && node scripts/native-deps.mjs

# --- native modules for dist/ bundles (flat npm layout) ----------------------
FROM base AS native
WORKDIR /native
COPY --from=build /app/native.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund

# --- runtime ----------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TZ=Europe/Warsaw \
    UPLOADS_DIR=/app/uploads \
    MIGRATIONS_DIR=/app/migrations
WORKDIR /app

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=native --chown=node:node /native/node_modules ./dist/node_modules
COPY --from=build --chown=node:node /app/src/db/migrations ./migrations
COPY --chmod=755 docker/app/entrypoint.sh /usr/local/bin/entrypoint.sh

RUN mkdir -p /app/uploads && chown node:node /app/uploads
USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["entrypoint.sh"]
# app: node server.js | worker: node dist/worker.mjs | migrate: node dist/migrate.mjs
CMD ["node", "server.js"]
