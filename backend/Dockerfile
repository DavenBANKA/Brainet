# --- deps ---
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
# npm ci si lockfile présent, sinon install
RUN npm ci --omit=dev || npm install --omit=dev

# --- run ---
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
# Le core-api ne fait plus de traitement média (délégué au media-service) :
# aucune dépendance ffmpeg/ghostscript/sharp requise ici.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# Dossier d'uploads runtime (monté en volume via docker-compose).
RUN mkdir -p public/uploads
EXPOSE 5000
CMD ["node", "src/server.js"]
