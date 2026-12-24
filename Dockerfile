# syntax=docker/dockerfile:1
# Citra web roster (PRD frontend 20): build Node bertahap, lalu nginx tanpa root dan tanpa Node.
# Build: docker build -t roster-web --build-arg VITE_APP_VERSION=1.0.0 .
# VITE_* masuk ke bundel dan terlihat publik: jangan pernah mengoper rahasia sebagai build arg.

# Versi Node sama dengan .nvmrc (ADR 0001).
FROM node:24.14.0-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG VITE_APP_VERSION=dev
ARG VITE_DEMO_HINTS=false
ARG VITE_API_BASE_URL=
ENV VITE_APP_VERSION=$VITE_APP_VERSION \
    VITE_DEMO_HINTS=$VITE_DEMO_HINTS \
    VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.29-alpine AS runtime
# Tambalan paket Alpine yang lebih baru dari citra dasar (pindaian Trivy di release.yml), lalu
# kembali ke pengguna tanpa root milik citra (uid 101).
USER root
RUN apk upgrade --no-cache
USER 101
# Alamat backend untuk proksi /api/; templat nginx mengisinya saat kontainer mulai.
ENV API_UPSTREAM=api:8080
COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
