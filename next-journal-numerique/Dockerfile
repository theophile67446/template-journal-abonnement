# ── Stage 1: deps ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# ── Stage 2: builder ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338
ENV NEXT_PUBLIC_STRAPI_URL=$NEXT_PUBLIC_STRAPI_URL

ARG NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337
ENV NEXT_PUBLIC_ABONNEMENT_API_URL=$NEXT_PUBLIC_ABONNEMENT_API_URL

ARG NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud
ENV NEXT_PUBLIC_ABONNEMENT_URL=$NEXT_PUBLIC_ABONNEMENT_URL

ARG NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444
ENV NEXT_PUBLIC_CT_URL=$NEXT_PUBLIC_CT_URL

ARG NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true
ENV NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=$NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED

RUN npm run build

# ── Stage 3: runner ────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser  --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
