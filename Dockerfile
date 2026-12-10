# syntax=docker/dockerfile:1

# ---------- Dependencias ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Build del frontend ----------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# El frontend habla solo con el BFF mismo-origen (/bff) y recibe el catálogo embebido en HTML.
# Las credenciales (NEXUS_COMPANY_ID, NEXUS_COMPANY_TOKEN) quedan únicamente en el servidor en runtime.
ARG VITE_NEXUS_API_URL=/bff
ARG VITE_NEXUS_MOCK=false
ARG VITE_NEXUS_COMPANY_ID=68
ARG VITE_NEXUS_CATALOG_SLUG=cat-brunetta
ARG VITE_NEXUS_REALTIME=false

ENV VITE_NEXUS_API_URL=$VITE_NEXUS_API_URL \
    VITE_NEXUS_MOCK=$VITE_NEXUS_MOCK \
    VITE_NEXUS_COMPANY_ID=$VITE_NEXUS_COMPANY_ID \
    VITE_NEXUS_CATALOG_SLUG=$VITE_NEXUS_CATALOG_SLUG \
    VITE_NEXUS_REALTIME=$VITE_NEXUS_REALTIME

RUN npm run build

# ---------- Runtime (BFF + SPA estático para Dokploy) ----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    NEXUS_API_URL=https://api-nexus.atomsolucionesit.com.ar/api \
    NEXUS_COMPANY_ID=68

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs brunetta

COPY --from=builder --chown=brunetta:nodejs /app/dist ./dist
COPY --from=builder --chown=brunetta:nodejs /app/server ./server
COPY --from=builder --chown=brunetta:nodejs /app/package.json ./package.json

USER brunetta
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/bff/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/index.mjs"]
