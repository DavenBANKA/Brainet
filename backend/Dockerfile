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
# Tâche de maintenance (suppressions programmées, badges expirés) et création du premier admin.
COPY workers ./workers
COPY seed-admin.js ./seed-admin.js
COPY docker-entrypoint.sh /usr/local/bin/brainet-entrypoint
RUN chmod +x /usr/local/bin/brainet-entrypoint
ENTRYPOINT ["brainet-entrypoint"]
# Dossier d'uploads runtime (monté en volume via docker-compose).
RUN mkdir -p public/uploads
EXPOSE 5000
CMD ["node", "src/server.js"]
