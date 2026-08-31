# Contexto de build: la RAÍZ del monorepo (ver docker-compose*.yml).

FROM node:20-slim AS base
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json

FROM base AS deps
RUN npm ci

# ---- Desarrollo: código fuente montado como volumen (ver docker-compose.yml), hot reload ----
FROM deps AS dev
WORKDIR /repo
EXPOSE 3000
CMD ["npm", "run", "dev", "-w", "apps/web"]

# ---- Build: NEXT_PUBLIC_* se hornea en el bundle en build-time, no en runtime ----
FROM deps AS build
COPY packages/shared-types packages/shared-types
COPY apps/web apps/web
RUN npm run build -w packages/shared-types
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build -w apps/web

# ---- Producción: output standalone de Next.js (server.js + node_modules podados) ----
FROM node:20-slim AS prod
WORKDIR /repo
ENV NODE_ENV=production
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
# Sin apps/web/public/ hoy (no hay assets estáticos propios) — agregar aquí si se crea.

EXPOSE 3000
CMD ["node", "apps/web/server.js"]
