/**
 * Client HTTP du media-service (Rust).
 *
 * Le core-api délègue le traitement média CPU-bound (compression d'images,
 * rasterisation SVG→PNG) au media-service via ce client. Remplace les appels
 * directs à `sharp`.
 *
 * Config : MEDIA_SERVICE_URL (défaut http://localhost:8090).
 */

const BASE = (process.env.MEDIA_SERVICE_URL || 'http://localhost:8090').replace(/\/$/, '');

async function postBinary(path, buffer, contentType) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: buffer,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`media-service ${path} → HTTP ${res.status} ${detail}`.trim());
  }
  return Buffer.from(await res.arrayBuffer());
}

export const mediaServiceClient = {
  /**
   * Compresse une image (bytes) selon le profil (avatar|cover|post|community).
   * Retourne un Buffer JPEG.
   */
  async compressImage(buffer, type = 'post') {
    return postBinary(`/media/image?type=${encodeURIComponent(type)}&format=jpeg`, buffer, 'application/octet-stream');
  },

  /**
   * Compresse une image en WebP (défaut) : orientation appliquée, métadonnées
   * (GPS…) supprimées, GIF → WebP animé. Renvoie { buffer, contentType, extension }.
   */
  async compressImageDetailed(buffer, type = 'post', format = 'webp') {
    const res = await fetch(`${BASE}/media/image?type=${encodeURIComponent(type)}&format=${encodeURIComponent(format)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buffer,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`media-service /media/image → HTTP ${res.status} ${detail}`.trim());
    }
    return {
      buffer: Buffer.from(await res.arrayBuffer()),
      contentType: res.headers.get('content-type') || 'image/webp',
      extension: res.headers.get('x-output-extension') || 'webp',
    };
  },

  /** BlurHash 4×3 d'une image (≈ 28 caractères), affiché avant le chargement. */
  async blurhash(buffer) {
    const res = await fetch(`${BASE}/media/blurhash`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buffer,
    });
    if (!res.ok) throw new Error(`media-service /media/blurhash → HTTP ${res.status}`);
    return (await res.text()).trim();
  },

  /** Empreinte perceptuelle (dHash 64 bits, 16 caractères hexadécimaux). */
  async phash(buffer) {
    const res = await fetch(`${BASE}/media/phash`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buffer,
    });
    if (!res.ok) throw new Error(`media-service /media/phash → HTTP ${res.status}`);
    return (await res.text()).trim();
  },

  /** Allège un document Office (docx, xlsx, pptx, odt…). Renvoie l'original si rien n'est gagné. */
  async compressOffice(buffer) {
    return postBinary('/media/office', buffer, 'application/octet-stream');
  },

  /** Rasterise un SVG (chaîne ou Buffer) en PNG. Retourne un Buffer PNG. */
  async svgToPng(svg) {
    const buffer = Buffer.isBuffer(svg) ? svg : Buffer.from(svg);
    return postBinary('/media/svg', buffer, 'image/svg+xml');
  },

  /**
   * Transcode une vidéo en H.264/AAC 720p. `watermark` applique le logo (si configuré côté service).
   * Retourne un Buffer MP4.
   */
  async compressVideo(buffer, { watermark = false, muet = false, debut = null, fin = null, hauteur = null } = {}) {
    const q = new URLSearchParams({ watermark: watermark ? 'true' : 'false' });
    if (Number.isInteger(hauteur)) q.set('height', String(hauteur));
    if (muet) q.set('mute', 'true');
    if (Number.isFinite(debut) && debut > 0) q.set('start', String(debut));
    if (Number.isFinite(fin) && fin > 0) q.set('end', String(fin));
    return postBinary(
      `/media/video?${q}`,
      buffer,
      'application/octet-stream'
    );
  },

  /** Compresse un audio en MP3 mono 22 kHz 64 kbps. Retourne un Buffer MP3. */
  async compressAudio(buffer) {
    return postBinary('/media/audio', buffer, 'application/octet-stream');
  },

  /** Génère une miniature JPEG (400×300) à partir d'une vidéo. Retourne un Buffer JPEG. */
  async videoThumbnail(buffer) {
    return postBinary('/media/video/thumbnail', buffer, 'application/octet-stream');
  },

  /** Compresse un PDF (profil /ebook). Retourne un Buffer PDF. */
  async compressPdf(buffer) {
    return postBinary('/media/pdf', buffer, 'application/pdf');
  },

  /** Durée d'une vidéo en secondes (ffprobe côté service). */
  async probeDuration(buffer) {
    const res = await fetch(`${BASE}/media/probe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: buffer,
    });
    if (!res.ok) throw new Error(`media-service /media/probe → HTTP ${res.status}`);
    const data = await res.json();
    if (typeof data.durationSeconds !== 'number') throw new Error('durée absente de la réponse');
    return data.durationSeconds;
  },
};
