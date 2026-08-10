# Brainet Gateway (Go) — Phase 1

Passerelle de bord (edge) placée devant le `core-api` Node, **sans déplacer de logique métier**.

## Responsabilités

| Fonction | Détail |
|----------|--------|
| **Reverse proxy** | Proxifie `/api/*` (et tout le reste) vers le core-api. Streaming activé (`FlushInterval=-1`) → le SSE `/api/flux` passe de façon transparente. |
| **Hub SSE natif** | `/api/public/signups-stream` est **terminé dans la passerelle** : un seul poll amont (`/api/public/signups-count`) partagé entre tous les clients connectés, au lieu d'une requête par client. |
| **Rate-limiting** | Token-bucket par IP (`RATE_LIMIT_RPS` / `RATE_LIMIT_BURST`). |
| **Santé** | `GET /healthz` → `{"status":"OK","service":"gateway"}` (non proxifié). |

## Configuration (variables d'environnement)

| Variable | Défaut | Rôle |
|----------|--------|------|
| `PORT` | `8080` | Port d'écoute |
| `CORE_API_URL` | `http://localhost:5000` | Amont core-api |
| `SIGNUPS_POLL_MS` | `1000` | Intervalle de poll du compteur (plancher 250 ms) |
| `RATE_LIMIT_RPS` | `50` | Requêtes/s par IP |
| `RATE_LIMIT_BURST` | `100` | Rafale par IP |

## Lancer

### Via Docker (recommandé — Go non requis localement)
```bash
cd backend && npm start           # core-api sur :5000
docker compose -f infra/docker-compose.yml up --build gateway
# → http://localhost:8080
```

### En local (si Go installé)
```bash
cd gateway
CORE_API_URL=http://localhost:5000 go run ./cmd/gateway
```

## Architecture

Voir [docs/ARCHITECTURE_BACKEND.md](../docs/ARCHITECTURE_BACKEND.md). La passerelle correspond au composant `🐹 gateway (Go)` de la cible.
