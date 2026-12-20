# Build context: repository root (needs ./frontend, ./scripts and ./.git)
FROM node:24-slim AS frontend

# Base URL of the item icons, baked into the bundle. The default is served by
# nginx (production target); the Cloud Run image is built with the icons
# bucket's URL (terraform output icons_url), so nginx does not serve icons there.
ARG VITE_IMAGES_HOST="/static/i"

ENV VITE_API_PREFIX="/keychain"
ENV VITE_API_HOST=""
ENV VITE_IMAGES_HOST="${VITE_IMAGES_HOST}"

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/app

# Install dependencies first so they stay cached until the lockfile changes
COPY ./frontend/package.json ./frontend/package-lock.json ./frontend/
RUN npm install -g npm@12.0.1 \
    && cd frontend \
    && npm ci

COPY ./frontend ./frontend

# Generate the application-level version from git tags
# (the script also writes a backend file, so its directory must exist)
COPY ./.git ./.git
COPY ./scripts/generate-application-version.sh ./scripts/
RUN mkdir -p ./backend/src/keychain \
    && bash ./scripts/generate-application-version.sh

# Build the bundle into /opt/app/static (vite outDir: ../static)
RUN cd frontend && npm run build

FROM nginx:stable-alpine AS production

COPY ./nginx/config/nginx.conf /etc/nginx/nginx.conf
COPY --from=frontend /opt/app/static /usr/share/nginx/html/static

# Image of the keychain-frontend Cloud Run service (build with --target cloud-run).
# Listens on :8080 without TLS and proxies /keychain/ to the backend whose host
# comes from BACKEND_HOST at container start (see nginx/config/cloud-run/).
FROM nginx:stable-alpine AS cloud-run

# Render /etc/nginx/templates/nginx.conf.template to /etc/nginx/nginx.conf and
# substitute only BACKEND_* variables, leaving nginx's own $variables intact.
ENV NGINX_ENVSUBST_OUTPUT_DIR=/etc/nginx \
    NGINX_ENVSUBST_FILTER=^BACKEND_

RUN apk add --no-cache ca-certificates

COPY ./nginx/config/cloud-run/nginx.conf.template /etc/nginx/templates/nginx.conf.template
COPY ./nginx/config/cloud-run/backend_proxy.conf /etc/nginx/backend_proxy.conf
COPY --from=frontend /opt/app/static /usr/share/nginx/html/static

EXPOSE 8080
