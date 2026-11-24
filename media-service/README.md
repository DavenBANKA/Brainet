# Brainet media-service (Rust) — Phase 2

Pipeline média CPU-bound, extrait du core-api : images en **WebP** (métadonnées GPS/EXIF supprimées, orientation appliquée), vidéos H.264 optimisées, audio, PDF et documents Office.

## Endpoints

| Méthode | Route | Description | Dépendance runtime |
|---------|-------|-------------|--------------------|
| `GET` | `/healthz` | `{"status":"OK","service":"media"}` | — |
| `POST` | `/media/image?type=<profil>&format=webp\|jpeg` | Image → **WebP** (défaut) ou JPEG ; GIF → WebP animé. En-tête `X-Output-Extension` | Rust (libwebp) · ffmpeg pour les GIF |
| `POST` | `/media/svg` | SVG → **PNG** (OG images) | resvg + polices |
| `POST` | `/media/video` | Vidéo → **MP4** H.264/AAC 720p, 30 i/s max, débit plafonné à 2,5 Mbit/s, métadonnées supprimées (+ watermark si logo) | `ffmpeg` |
| `POST` | `/media/video/thumbnail` | Miniature JPEG 640 px, proportions conservées | `ffmpeg` |
| `POST` | `/media/audio` | Audio → MP3 mono 64 kbit/s (voix) | `ffmpeg` |
| `POST` | `/media/office` | docx/xlsx/pptx/odt : images internes réduites à 1600 px, archive recompressée (original renvoyé si rien n'est gagné) | Rust (zip) |
| `POST` | `/media/pdf` | PDF → PDF compressé `/ebook` (fallback : original) | `ghostscript` |

Toutes les routes `/media/*` prennent les octets bruts en corps et renvoient les octets traités, avec en-têtes `X-Original-Size` / `X-Compressed-Size`.

**Profils image** : `avatar` 400×400 · `cover` 1500×500 · `community` 1200×600 (recadrés au centre) · `post` (défaut) tient dans 1600×1600 **sans recadrage** et n'est jamais agrandie · `thumbnail` 640 px. Exemple mesuré : photo 3024×4032 de 648 Ko → 51 Ko en WebP.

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
