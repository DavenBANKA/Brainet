# Brainet — Plan d'Architecture Backend (Modulaire → Polyglotte)

> **Statut :** proposition d'architecture. Aucune ligne de production n'est modifiée par ce document.
> **Stratégie retenue :** monolithe modulaire d'abord, puis extraction *strangler-fig* des hot paths vers Rust & Go.
> **Objectif :** « refaire bien le backend » sur des fondations propres, puis optimiser là où ça compte réellement — sans casser la prod.

---

## 1. Principes directeurs

1. **On ne réécrit pas ce qui marche et ne gagne rien.** Le CRUD métier (auth, social, étudiants, organisations) reste en Node : c'est là qu'il excelle (SDK Mistral/Firebase/Supabase, itération rapide).
2. **On extrait uniquement les hot paths mesurés.** Rust et Go arrivent sur les charges CPU/latence prouvées, pas par principe.
3. **Chaque étape est livrable, réversible et mesurée.** Pas de big-bang. À tout moment la prod tourne.
4. **Contrats d'API explicites** entre services (OpenAPI), pour que les frontières tiennent dans le temps.
5. **Une seule source de vérité des données** au départ (Supabase/Postgres), avec *propriété de tables par module*. On ne fragmente la donnée que si un service le justifie.

---

## 2. État actuel (point de départ)

- **Runtime unique :** Node.js 22 + Express (`type: module`), ~16 600 lignes.
- **29 domaines de routes**, 20 services, 2 workers (`backgroundWorker`, `notificationWorker`).
- **Data :** Supabase/PostgreSQL (client `@supabase/supabase-js` + driver `pg`).
- **Intégrations :** Mistral (tuteur), Ollama (outils sociaux IA), FFmpeg + `sharp` (média), Cloudflare R2 / S3, `firebase-admin` (push).
- **Point d'entrée :** `src/server.js` monte toutes les routes + sert le SPA optionnellement.

### Domaines actuels regroupés en *bounded contexts*

| Contexte | Routes concernées | Services clés |
|----------|-------------------|---------------|
| **Identity & Access** | `auth`, `students` (compte/profil), `organization`, `superAdmin`, `system` | studentService, organizationService, superAdminService, accessCodeService |
| **Learning (LMS)** | `analytics`, `stats`, `gamification`, `badge`, `recommendation`, `constellation` | analyticsService, platformAnalyticsService, gamificationService, recommendationService, constellationService |
| **Social** | `social`, `favorites`, `flux`, `search`, `studentSearch`, `announcement`, `feedback` | socialService, favoritesService, feedbackService |
| **Messaging** | `messaging` | messagingService |
| **AI Orchestration** | `aiChat` (Mistral), `aiOllama` (Ollama) | ollamaService, config `mistral.js` / `ollama.js` |
| **Media** | `upload` | mediaCompression, videoWatermarkService, cloudflareR2Service, ogImageGenerator |
| **Realtime / Edge** | `public` (SSE inscriptions), `flux` (SSE), `push` | signupCountBroadcaster, pushNotificationService |
| **SEO** | `postOpenGraph`, `sitemap`, `ogImage` | ogImageGenerator, `postOpenGraphHtml` util |

---

## 3. Architecture cible (fin de migration)

Trois runtimes derrière une passerelle unique. **Rôle par langage :**

- 🐹 **Go — `gateway`** : bord du système. TLS, routage, vérification JWT, rate-limiting, **hub temps réel (SSE)**, fan-out des push, service du SPA. La concurrence I/O de Go est idéale ici.
- 🟢 **Node — `core-api`** : logique métier + orchestration des SDK (Mistral, Ollama, Firebase, Supabase). Identity, Learning, Social, Messaging, AI, SEO.
- 🦀 **Rust — `media-service`** : pipeline média CPU-bound. Watermark/transcodage vidéo, compression image, réduction PDF, rendu des OG images, upload R2.

```mermaid
graph TD
    subgraph Clients
        WEB[web / React] 
        CONSOLE[console / creator]
    end

    GW["🐹 gateway (Go)\nTLS · routage · JWT · rate-limit · SSE hub · push fan-out"]

    subgraph Runtimes
        API["🟢 core-api (Node)\nidentity · learning · social · messaging · ai · seo"]
        MEDIA["🦀 media-service (Rust)\nwatermark · compression · og-image"]
        WORK["🟢 workers (Node)\nbackground · notifications"]
    end

    subgraph Données & Externes
        DB[("Supabase / PostgreSQL")]
        R2[("Cloudflare R2 / S3")]
        MISTRAL["Mistral API"]
        OLLAMA["Ollama local"]
        FCM["Firebase Cloud Messaging"]
    end

    WEB --> GW
    CONSOLE --> GW
    GW -->|/api/*| API
    GW -->|/media/*| MEDIA
    GW -.->|SSE /api/public/signups-stream, /api/flux| GW
    API -->|SQL / RPC| DB
    API -->|job média| MEDIA
    API --> MISTRAL
    API --> OLLAMA
    MEDIA --> R2
    WORK --> DB
    GW -->|push| FCM
    WORK --> FCM
```

---

## 4. Arborescence cible (monorepo)

```
brainet/
├── apps/
│   ├── core-api/                 # 🟢 Node — ex-backend, modularisé
│   │   ├── src/
│   │   │   ├── main.js           # bootstrap (ex-server.js) : compose les modules
│   │   │   ├── platform/         # transversal (pas de logique métier)
│   │   │   │   ├── config/       # chargement env typé + validation au boot
│   │   │   │   ├── db/           # client Supabase + pool pg
│   │   │   │   ├── http/         # app express, middlewares, error handler
│   │   │   │   ├── logger/       # logger structuré (pino) — remplace console.log
│   │   │   │   └── auth/         # middleware JWT partagé
│   │   │   └── modules/          # un dossier par bounded context
│   │   │       ├── identity/     # {routes, service, repo, schema}.js
│   │   │       ├── learning/
│   │   │       ├── social/
│   │   │       ├── messaging/
│   │   │       ├── ai/
│   │   │       └── seo/
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   ├── gateway/                  # 🐹 Go — passerelle + temps réel
│   │   ├── cmd/gateway/main.go
│   │   ├── internal/
│   │   │   ├── proxy/            # reverse proxy vers core-api / media-service
│   │   │   ├── auth/            # vérification JWT (clé partagée)
│   │   │   ├── sse/             # hub SSE (signups, flux)
│   │   │   ├── push/           # fan-out FCM
│   │   │   └── ratelimit/
│   │   ├── go.mod
│   │   └── Dockerfile
│   │
│   ├── media-service/           # 🦀 Rust — pipeline média
│   │   ├── src/
│   │   │   ├── main.rs           # serveur Axum
│   │   │   ├── routes/          # /media/image, /media/video, /media/pdf, /media/og
│   │   │   ├── pipeline/        # watermark, transcode, compress (ffmpeg/image crates)
│   │   │   └── storage/        # upload R2 (aws-sdk-s3 / rusoto)
│   │   ├── Cargo.toml
│   │   └── Dockerfile
│   │
│   ├── workers/                 # 🟢 Node — jobs asynchrones
│   │   └── src/{background,notifications}.js
│   │
│   ├── web/                     # frontend React (ex-/frontend)
│   └── console/                 # portail creator (ex-/frontend-creator)
│
├── packages/
│   └── contracts/               # contrats partagés (source de vérité des API)
│       ├── openapi/            # core-api.yaml, media-service.yaml
│       └── jwt.md              # format du token, claims, algo
│
├── db/
│   └── migrations/              # SQL consolidé (ex-backend/src/config/*.sql)
│
├── infra/
│   ├── docker-compose.yml       # dev local : tous les services
│   └── docker-compose.prod.yml
│
└── docs/
    └── ARCHITECTURE_BACKEND.md  # ce document
```

> **Note :** `apps/web` et `apps/console` peuvent rester à la racine dans un premier temps ; leur déplacement dans `apps/` est cosmétique et se fait quand tu veux.

---

## 5. Contrats inter-services

### 5.1 Client → `gateway` (Go)
- Tout le trafic public entre par la passerelle. En-tête `Authorization: Bearer <JWT>`.
- La passerelle **vérifie le JWT** (même `JWT_SECRET` partagé), rejette 401 tôt, puis propage les *claims* via en-têtes internes (`X-User-Id`, `X-User-Type`) — les services aval font confiance au réseau interne.

### 5.2 `gateway` → `core-api` (Node)
- Reverse proxy HTTP/JSON sur `/api/*` (hors média et SSE).
- Le SSE (`/api/public/signups-stream`, `/api/flux`) est **terminé dans la passerelle Go** (hub d'abonnés), alimenté par `core-api` via un canal interne léger (webhook interne `POST /internal/events` ou LISTEN/NOTIFY Postgres).

### 5.3 `core-api` → `media-service` (Rust)
- Upload : le client POST le binaire à `gateway → media-service` directement (évite de faire transiter 500 Mo par Node).
- `media-service` traite (watermark/compress), pousse sur R2, puis **notifie `core-api`** (`POST /internal/media/complete` avec `{jobId, url, meta}`) qui persiste la référence en base.
- Contrat : `POST /media/video` `multipart` → `202 {jobId}` ; résultat asynchrone. Idempotent par `jobId`.

### 5.4 Source de vérité
- Les contrats vivent dans `packages/contracts/openapi/`. Toute évolution d'API passe par une modification de ces fichiers **d'abord** (contract-first).

---

## 6. Plan de migration par phases

Chaque phase est un incrément livrable. Rien ne casse la prod ; on peut s'arrêter à n'importe quelle phase et rester cohérent.

### Phase 0 — Restructuration Node (aucun changement de comportement) ⏱️ fondation
- [ ] Créer le monorepo (`apps/core-api` = backend actuel déplacé).
- [ ] Extraire `platform/` : `config` (validation env au boot), `db`, `http`, **`logger` pino** (remplace les 445 `console.log`), `auth`.
- [ ] Regrouper les 29 routes en **6 modules** (`identity`, `learning`, `social`, `messaging`, `ai`, `seo`) — déplacement de fichiers + ré-imports, **sans toucher la logique**.
- [ ] `main.js` compose les modules (chacun exporte son router + son montage `/api/...`).
- [ ] Consolider les `*.sql` épars dans `db/migrations/` (numérotés, ordonnés).
- **Sortie :** monolithe modulaire propre, testé, iso-comportement. C'est déjà « le backend bien refait ».

### Phase 1 — Passerelle Go en frontal ⏱️ edge d'abord, sans déplacer de logique
- [ ] `apps/gateway` : reverse proxy Go devant `core-api` (transparent).
- [ ] Déplacer la **terminaison SSE** (`signups-stream`, `flux`) dans la passerelle ; `core-api` publie les événements en interne.
- [ ] Ajouter rate-limiting + vérification JWT au bord.
- **Mesure :** latence p95 des endpoints SSE et throughput des connexions concurrentes, avant/après.

### Phase 2 — `media-service` en Rust ⏱️ le gain le plus net
- [ ] `apps/media-service` (Axum) : réimplémente watermark, compression image/vidéo, réduction PDF, rendu OG image.
- [ ] Router `/media/*` et `/api/og-image` via la passerelle vers Rust.
- [ ] `core-api` délègue l'upload lourd et **retire** `sharp`, `fluent-ffmpeg`, `ffmpeg-static` de ses dépendances.
- **Mesure :** temps de traitement d'une vidéo type + empreinte mémoire, Node vs Rust.

### Phase 3 — Extractions optionnelles (seulement si les métriques le justifient)
- Candidats : ranking du feed (trending), recherche, fan-out des notifications.
- Décision **guidée par les mesures** des phases précédentes, pas par principe.

---

## 7. Ce qu'on NE réécrit PAS (volontairement)

| Élément | Raison |
|---------|--------|
| Auth, social, students, organizations (CRUD) | Aucun gain perf, tout le risque de régression. Reste Node. |
| Orchestration Mistral / Ollama | SDK Node matures ; la latence vient des modèles, pas du runtime. |
| `firebase-admin` push | SDK officiel Node ; le fan-out réseau peut passer en Go (Phase 1+), pas l'intégration SDK. |
| Supabase comme data layer | Partagé, RLS déjà en place. On ne fragmente pas la donnée prématurément. |

---

## 8. Risques & garde-fous

- **Complexité opérationnelle ×3 runtimes** → mitigée par `docker-compose` unique en dev, un seul point d'entrée (gateway), et une extraction progressive (on ne subit la complexité que quand le gain est prouvé).
- **Toolchains Rust & Go absentes** de la machine → à installer avant Phase 1/2 (`rustup`, `go`). Docker déjà présent : les services peuvent aussi être *dockerisés* d'emblée pour éviter d'installer localement.
- **Dérive des contrats** → contract-first dans `packages/contracts`, revue à chaque changement d'API.
- **Cohérence des données inter-services** → tant que la base est partagée, pas de transaction distribuée ; les frontières suivent la propriété de tables.
- **Observabilité** → logs structurés (pino/zerolog/tracing) + un `trace-id` propagé par la passerelle dès la Phase 1.

---

## 9. Prochaine action proposée

**Démarrer la Phase 0** : mettre en place le squelette monorepo + `platform/` + le découpage en 6 modules du `core-api`, à iso-comportement (le backend tourne exactement pareil). C'est la fondation qui rend toutes les extractions Rust/Go ensuite triviales.

> À valider avant d'écrire du code : périmètre exact de la Phase 0 (tout d'un coup, ou module par module en commençant par `identity`).
