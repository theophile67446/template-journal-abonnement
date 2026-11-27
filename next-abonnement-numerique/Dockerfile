# ── Stage 1: deps ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache \
    vips-dev \
    build-base \
    cairo-dev \
    pango-dev \
    libjpeg-turbo-dev \
    giflib-dev \
    pixman-dev \
    libtool \
    autoconf \
    automake
COPY package.json package-lock.json* ./
COPY scripts/ ./scripts/
RUN npm ci --legacy-peer-deps

# ── Stage 2: builder ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache \
    vips-dev \
    build-base \
    cairo-dev \
    pango-dev \
    libjpeg-turbo-dev \
    giflib-dev \
    pixman-dev
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time env vars (non-secret – secrets are injected at runtime)
ARG NEXT_PUBLIC_STRAPI_URL
ENV NEXT_PUBLIC_STRAPI_URL=$NEXT_PUBLIC_STRAPI_URL

ARG NEXT_PUBLIC_CT_URL
ENV NEXT_PUBLIC_CT_URL=$NEXT_PUBLIC_CT_URL

ARG NEXT_PUBLIC_USE_IMAGE_READER=true
ENV NEXT_PUBLIC_USE_IMAGE_READER=$NEXT_PUBLIC_USE_IMAGE_READER

RUN npm run build

# ── Stage 3: runner ────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache vips cairo pango libjpeg-turbo giflib pixman ghostscript

RUN addgroup --system --gid 1001 nodejs
RUN adduser  --system --uid 1001 nextjs

# Standalone output only needs these directories
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs ./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs
COPY --from=builder /app/node_modules/pdfjs-dist/wasm ./node_modules/pdfjs-dist/wasm
COPY --from=builder /app/node_modules/pdfjs-dist/wasm ./node_modules/pdfjs-dist/legacy/build/wasm

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
