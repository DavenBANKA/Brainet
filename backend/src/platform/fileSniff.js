/**
 * Contrôle du VRAI type d'un fichier envoyé, d'après ses premiers octets
 * (« signature »), et non d'après le nom ou le type annoncés par le client.
 * Empêche par exemple d'envoyer une page HTML ou un exécutable renommé en .jpg.
 */
import fs from 'node:fs/promises';

/** Catégorie attendue selon l'extension. */
export const EXT_KIND = {
  jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image',
  mp4: 'video', mov: 'video', m4v: 'video', avi: 'video', mkv: 'video', webm: 'media',
  mp3: 'audio', wav: 'audio', ogg: 'audio', m4a: 'audio', aac: 'audio', oga: 'audio', opus: 'audio',
  pdf: 'pdf', doc: 'office', xls: 'office', ppt: 'office', docx: 'office', xlsx: 'office', pptx: 'office',
  txt: 'text', rtf: 'rtf',
};

const ascii = (buf, start, len) => buf.subarray(start, start + len).toString('latin1');

/** Détecte la famille réelle d'un contenu. Renvoie { kind, mime } ou null. */
export function sniff(buf) {
  if (!buf || buf.length < 4) return null;
  const b = buf;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'image', mime: 'image/jpeg' };
  if (ascii(b, 0, 8) === '\x89PNG\r\n\x1a\n') return { kind: 'image', mime: 'image/png' };
  if (ascii(b, 0, 6) === 'GIF87a' || ascii(b, 0, 6) === 'GIF89a') return { kind: 'image', mime: 'image/gif' };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return { kind: 'image', mime: 'image/webp' };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WAVE') return { kind: 'audio', mime: 'audio/wav' };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'AVI ') return { kind: 'video', mime: 'video/x-msvideo' };
  if (ascii(b, 4, 4) === 'ftyp') {
    const brand = ascii(b, 8, 4);
    if (/^(M4A |M4B |F4A )/.test(brand)) return { kind: 'audio', mime: 'audio/mp4' };
    if (brand === 'qt  ') return { kind: 'video', mime: 'video/quicktime' };
    return { kind: 'video', mime: 'video/mp4' };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { kind: 'media', mime: 'video/webm' };
  if (ascii(b, 0, 4) === 'OggS') return { kind: 'audio', mime: 'audio/ogg' };
  if (ascii(b, 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) {
    // MPEG audio (mp3) ou ADTS (aac) : FFFx
    return { kind: 'audio', mime: (b[1] & 0x06) === 0 && ascii(b, 0, 3) !== 'ID3' ? 'audio/aac' : 'audio/mpeg' };
  }
  if (ascii(b, 0, 5) === '%PDF-') return { kind: 'pdf', mime: 'application/pdf' };
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return { kind: 'office', mime: 'application/zip' };
  if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return { kind: 'office', mime: 'application/x-ole-storage' };
  if (ascii(b, 0, 5) === '{\\rtf') return { kind: 'rtf', mime: 'application/rtf' };
  // Texte brut : aucun octet nul et pas de balise HTML/script en tête.
  const head = b.subarray(0, Math.min(b.length, 4096));
  if (!head.includes(0)) {
    const t = head.toString('utf8').trimStart().slice(0, 200).toLowerCase();
    if (/^<(!doctype|html|script|svg|\?xml|iframe|body|head)/.test(t)) return { kind: 'markup', mime: 'text/html' };
    return { kind: 'text', mime: 'text/plain' };
  }
  return null;
}

/** true si le contenu détecté est compatible avec l'extension. */
export function matchesExtension(ext, detected) {
  const expected = EXT_KIND[String(ext || '').replace(/^\./, '').toLowerCase()];
  if (!expected || !detected) return false;
  if (expected === detected.kind) return true;
  // .webm peut être audio ou vidéo ; les .mp4/.mov audio-only restent des conteneurs vidéo.
  if (expected === 'media' && detected.kind === 'media') return true;
  if ((expected === 'video' || expected === 'audio') && detected.kind === 'media') return true;
  if (expected === 'audio' && detected.kind === 'video' && /^audio\/|video\/mp4/.test(detected.mime)) return true;
  if (expected === 'text' && detected.kind === 'text') return true;
  return false;
}

/** Lit l'en-tête du fichier sur disque et le contrôle. */
export async function verifyFileOnDisk(filePath, originalName) {
  const fh = await fs.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(4096);
    const { bytesRead } = await fh.read(buf, 0, 4096, 0);
    const detected = sniff(buf.subarray(0, bytesRead));
    const ext = (String(originalName).match(/\.([a-z0-9]+)$/i) || [])[1] || '';
    return { ok: matchesExtension(ext, detected), detected, ext: ext.toLowerCase() };
  } finally {
    await fh.close();
  }
}
