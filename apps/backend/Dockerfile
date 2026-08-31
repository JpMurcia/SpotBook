# Contexto de build: la RAÍZ del monorepo (ver docker-compose*.yml) — npm workspaces
# necesita ver package.json de packages/database y packages/shared-types para resolver
# @spotbook/database y @spotbook/shared-types.
#
# node:20-slim (Debian/glibc) en vez de node:20-alpine (musl): argon2 usa un binario
# nativo precompilado y los prebuilds oficiales no siempre cubren musl.

FROM node:20-slim AS base
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json

FROM base AS deps
RUN npm ci

# ---- Desarrollo: código fuente montado como volumen (ver docker-compose.yml), hot reload ----
FROM deps AS dev
WORKDIR /repo
EXPOSE 3001
CMD ["npm", "run", "dev", "-w", "apps/backend"]

# ---- Build: compila packages/* y apps/backend a JS plano ----
FROM deps AS build
COPY packages/database packages/database
COPY packages/shared-types packages/shared-types
COPY apps/backend apps/backend
RUN npm run build:packages
RUN npm run build -w apps/backend

# ---- Producción: solo dependencias de runtime + dist compilado ----
FROM node:20-slim AS prod
WORKDIR /repo
ENV NODE_ENV=production
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm ci --omit=dev \
  --workspace=apps/backend --workspace=packages/database --workspace=packages/shared-types
COPY --from=build /repo/apps/backend/dist ./apps/backend/dist
COPY --from=build /repo/packages/database/dist ./packages/database/dist
COPY --from=build /repo/packages/shared-types/dist ./packages/shared-types/dist

EXPOSE 3001
# nest-cli.json fija sourceRoot=src, así que Nest compila a dist/src/main.js (no dist/main.js)
CMD ["node", "apps/backend/dist/src/main.js"]
