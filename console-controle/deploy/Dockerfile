# Construction : docker build -f deploy/Dockerfile --build-arg MODE=demo --build-arg DEMO_SHA256=... .
#                docker build -f deploy/Dockerfile --build-arg MODE=api --build-arg API_URL=https://api.horyzonshq.tech/api .
FROM node:22-alpine AS build
WORKDIR /app
RUN apk add --no-cache bash zip
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
ARG MODE=demo
ARG DEMO_SHA256=""
ARG API_URL=""
RUN DEMO_SHA256="$DEMO_SHA256" API_URL="$API_URL" ./scripts/build-hostinger.sh "$MODE"

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist-hostinger /srv
RUN rm -f /srv/.htaccess
EXPOSE 80 443
