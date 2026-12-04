# =========================================================
# api-gateway: build frontend React, lalu sajikan dengan Nginx
# Build context: root repo (lihat docker-compose.yml)
# =========================================================

# Tahap 1: build frontend (Node hanya dipakai saat build, tidak ikut ke image akhir)
FROM node:22-alpine AS frontend-build
WORKDIR /frontend

ARG VITE_REVERB_APP_KEY=""
ARG VITE_CARTO_API_KEY=""
ENV VITE_REVERB_APP_KEY=$VITE_REVERB_APP_KEY \
    VITE_CARTO_API_KEY=$VITE_CARTO_API_KEY

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Tahap 2: Nginx menyajikan hasil build + routing API
FROM nginx:alpine
COPY gateway/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /frontend/dist /usr/share/nginx/html
EXPOSE 80
