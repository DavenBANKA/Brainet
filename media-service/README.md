# Brainet media-service (Rust) — Phase 2

Pipeline média CPU-bound, extrait du core-api. Premier incrément : **compression d'images en Rust pur** (crate `image`, aucune dépendance système).

## Endpoints

| Méthode | Route | Description | Dépendance runtime |
|---------|-------|-------------|--------------------|
| `GET` | `/healthz` | `{"status":"OK","service":"media"}` | — |
| `POST` | `/media/image?type=<profil>` | Image → **JPEG** compressé | Rust pur |
| `POST` | `/media/svg` | SVG → **PNG** (OG images) | resvg + polices |
| `POST` | `/media/video` | Vidéo → **MP4** H.264/AAC 720p (+ watermark si logo) | `ffmpeg` |
| `POST` | `/media/pdf` | PDF → PDF compressé `/ebook` (fallback : original) | `ghostscript` |

Toutes les routes `/media/*` prennent les octets bruts en corps et renvoient les octets traités, avec en-têtes `X-Original-Size` / `X-Compressed-Size`.

**Profils image** (identiques au core-api) : `avatar` 200×200 q85 · `cover` 1200×400 q80 · `post` 800×600 q75 (défaut) · `community` 600×300 q80. Redimensionnement « cover » centré.

## Configuration

| Variable | Défaut | Rôle |
|----------|--------|------|
| `PORT` | `8090` | Port d'écoute |
| `MAX_BODY_MB` | `50` | Taille max du corps (upload d'image) |

## Build & run

### Via Docker (recommandé — pas de toolchain Rust locale requise)
```bash
docker build -t brainet-media ./media-service
docker run -p 8090:8090 brainet-media
```

### En local (si Rust installé)
```bash
cd media-service && cargo run --release
```

## Test rapide
```bash
curl -X POST --data-binary @photo.png "http://localhost:8090/media/image?type=avatar" -o out.jpg -D -
```

## Feuille de route (incréments suivants)
- **Vidéo** : watermark + transcodage H.264/AAC 720p via FFmpeg (binaire externe).
- **PDF** : réduction via Ghostscript (`/ebook`).
- **OG images** : rendu dynamique (titre + logo).
- **Upload R2** : push direct vers Cloudflare R2, puis notification du core-api.

Voir [docs/ARCHITECTURE_BACKEND.md](../docs/ARCHITECTURE_BACKEND.md) — composant `🦀 media-service (Rust)`.
