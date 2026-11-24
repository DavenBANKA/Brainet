/**
 * Aperçus de partage (WhatsApp, Facebook, X, Telegram, LinkedIn, Slack, Discord…).
 *
 * Les robots de ces applications n'exécutent pas le JavaScript du site : Caddy leur envoie
 * ces pages HTML minimales (balises Open Graph : titre, description, image), les humains
 * restent sur l'application. Une publication montre son image (ou la couverture de sa vidéo),
 * un profil sa photo, un Combiné sa couverture.
 *
 * Confidentialité : rien de privé n'est dévoilé — publication supprimée, de groupe fermé ou
 * d'un compte privé, profil privé : aperçu générique Brainet.
 *
 *   GET /api/og/publication/:id   GET /api/og/u/:handle   GET /api/og/combine/lecture?id=
 */
import express from 'express';
import { supabase } from '../../config/supabase.js';
import { byStudentKey } from '../../platform/identity.js';
import { mediaServiceClient } from '../../services/mediaServiceClient.js';

const router = express.Router();

const SITE = () => String(process.env.PUBLIC_SITE_URL || 'https://yann.horyzonshq.tech').replace(/\/$/, '');
const API = () => String(process.env.PUBLIC_API_BASE || 'https://api.horyzonshq.tech').replace(/\/$/, '');
const BRAND_IMAGE = () => `${SITE()}/brand/icons/favicon-512.png`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VIDEO = /\.(mp4|mov|webm|m4v|mkv)(\?|#|$)/i;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const fullName = (s) => [s?.first_name, s?.last_name].filter(Boolean).join(' ').trim() || 'Membre Brainet';

/** URL absolue d'un média (chemin relatif servi par l'API, ou URL publique R2). */
function abs(url) {
  if (!url) return null;
  const u = String(url).trim();
  if (/^https?:\/\//i.test(u)) return u;
  return `${API()}${u.startsWith('/') ? '' : '/'}${u}`;
}

/** Première image utilisable d'une publication (pas de fichier vidéo : la couverture à la place). */
function postImage(post, extra) {
  if (post.cover_url) return abs(post.cover_url);
  let url = post.media_url;
  if (typeof url === 'string' && url.trim().startsWith('[')) {
    try { const l = JSON.parse(url); url = typeof l[0] === 'string' ? l[0] : l[0]?.url; } catch { /* tel quel */ }
  }
  if (url) return abs(url); // vidéo comprise : /api/og/img en extrait une image
  const part = extra?.parts?.find?.((p) => (p.kind === 'image' || p.kind === 'video') && p.url);
  return part ? abs(part.url) : null;
}

/**
 * Image d'aperçu toujours en JPEG (WhatsApp et d'autres lisent mal le WebP) ; pour une vidéo,
 * une image extraite de la vidéo. Servie par /api/og/img.
 */
const ogImg = (url) => (url ? `${API()}/api/og/img?src=${encodeURIComponent(url)}` : null);

function page({ title, description, image, url, type = 'article', imageAlt }) {
  const img = image || BRAND_IMAGE();
  const large = Boolean(image);
  return `<!DOCTYPE html>
<html lang="fr"><head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="Brainet">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="${esc(type)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:secure_url" content="${esc(img)}">
<meta property="og:image:alt" content="${esc(imageAlt || title)}">
<meta name="twitter:card" content="${large ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0;url=${esc(url)}">
</head><body><p><a href="${esc(url)}">${esc(title)}</a></p></body></html>`;
}

function send(res, html, status = 200) {
  res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600', 'X-Robots-Tag': 'noindex' }).send(html);
}

const generic = (url) => page({ title: 'Brainet', description: 'Des idées, des liens, votre monde. Rejoignez Brainet.', url, type: 'website' });

async function publicStudent(key) {
  const { data } = await byStudentKey(supabase.from('students').select('id, uid, first_name, last_name, avatar_url, bio, settings, is_private, status'), key).maybeSingle();
  if (!data || data.status === 'banned') return null;
  return data;
}

async function postPage(id, url) {
  if (!UUID.test(id)) return generic(url);
  const { data: raw } = await supabase.from('social_posts').select('*').eq('id', id).is('deleted_at', null).maybeSingle();
  if (!raw) return generic(url);
  let post = raw;
  // Republication : aperçu de l'original.
  if (post.media_type === 'repost' && post.original_post_id) {
    const { data: orig } = await supabase.from('social_posts').select('*').eq('id', post.original_post_id).is('deleted_at', null).maybeSingle();
    if (!orig) return generic(url);
    post = orig;
  }
  if (post.group_id) {
    const { data: g } = await supabase.from('organization_groups').select('type').eq('id', post.group_id).maybeSingle();
    if (!g || g.type !== 'public') return generic(url);
  }
  const author = post.author_type === 'organization'
    ? (await supabase.from('organizations').select('name, avatar_url').eq('id', post.author_id).maybeSingle()).data
    : await publicStudent(post.author_id);
  if (!author || author.is_private) return generic(url);
  let extra = null;
  try { extra = typeof post.extra === 'string' ? JSON.parse(post.extra) : post.extra; } catch { /* rien */ }
  const name = author.name || fullName(author);
  const handle = author.settings?.username ? ` (@${author.settings.username})` : '';
  const isCombined = post.media_type === 'combined';
  const kind = isCombined ? 'Combiné' : post.media_type === 'reel' ? 'Reel' : VIDEO.test(post.media_url || '') || String(post.media_type || '').includes('video') ? 'Vidéo' : 'Publication';
  const title = isCombined && extra?.title ? `${clip(extra.title, 80)} · Combiné de ${name}` : `${name}${handle} sur Brainet`;
  const description = clip(post.content, 200) || `${kind} de ${name} sur Brainet.`;
  const image = ogImg(postImage(post, extra) || abs(author.avatar_url));
  return page({ title, description, image, url, imageAlt: description });
}

async function profilePage(handle, url) {
  const h = String(handle || '').replace(/^@/, '').trim().slice(0, 60);
  if (!h) return generic(url);
  const { data } = await supabase.from('students').select('id, uid, first_name, last_name, avatar_url, bio, settings, is_private, status').eq('settings->>username', h).maybeSingle();
  if (!data || data.status === 'banned') return generic(url);
  const name = fullName(data);
  const description = data.is_private ? `Compte privé sur Brainet.` : clip(data.bio, 200) || `Découvrez les publications de ${name} sur Brainet.`;
  return page({ title: `${name} (@${h}) · Brainet`, description, image: ogImg(abs(data.avatar_url)), url, type: 'profile', imageAlt: name });
}

/* ───────── /api/og/img : conversion JPEG (ou image extraite d'une vidéo) ───────── */

const imgCache = new Map(); // src → { buf, at }
const IMG_TTL = 6 * 3600 * 1000;
function allowedHost(u) {
  const hosts = new Set(['media.horyzonshq.tech', new URL(API()).host]);
  try { if (process.env.CLOUDFLARE_R2_PUBLIC_URL) hosts.add(new URL(process.env.CLOUDFLARE_R2_PUBLIC_URL).host); } catch { /* rien */ }
  return u.protocol === 'https:' && (hosts.has(u.host) || /^pub-[a-z0-9]+\.r2\.dev$/i.test(u.host));
}
router.get('/img', async (req, res) => {
  let u;
  try { u = new URL(String(req.query.src || '')); } catch { return res.status(400).end(); }
  if (!allowedHost(u)) return res.status(400).end();
  const key = u.toString();
  const hit = imgCache.get(key);
  const sendJpeg = (buf) => res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' }).send(buf);
  if (hit && Date.now() - hit.at < IMG_TTL) return sendJpeg(hit.buf);
  try {
    const isVideo = VIDEO.test(u.pathname);
    const limit = (isVideo ? 120 : 20) * 1024 * 1024;
    const r = await fetch(key, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return res.status(404).end();
    if (Number(r.headers.get('content-length') || 0) > limit) return res.status(413).end();
    const bytes = Buffer.from(await r.arrayBuffer());
    if (bytes.length > limit) return res.status(413).end();
    const buf = isVideo || String(r.headers.get('content-type') || '').startsWith('video/')
      ? await mediaServiceClient.videoThumbnail(bytes)
      : await mediaServiceClient.compressImage(bytes, 'post');
    imgCache.set(key, { buf, at: Date.now() });
    if (imgCache.size > 300) imgCache.delete(imgCache.keys().next().value);
    return sendJpeg(buf);
  } catch {
    return res.redirect(302, BRAND_IMAGE());
  }
});

router.get('/publication/:id', async (req, res) => {
  const url = `${SITE()}/publication/${encodeURIComponent(req.params.id)}`;
  try { send(res, await postPage(req.params.id, url)); } catch { send(res, generic(url)); }
});
router.get('/combine/lecture', async (req, res) => {
  const id = String(req.query.id || '');
  const url = `${SITE()}/combine/lecture?id=${encodeURIComponent(id)}`;
  try { send(res, await postPage(id, url)); } catch { send(res, generic(url)); }
});
router.get('/u/:handle', async (req, res) => {
  const url = `${SITE()}/u/${encodeURIComponent(req.params.handle)}`;
  try { send(res, await profilePage(req.params.handle, url)); } catch { send(res, generic(url)); }
});
router.get('/u/:handle/*', async (req, res) => {
  const url = `${SITE()}/u/${encodeURIComponent(req.params.handle)}`;
  try { send(res, await profilePage(req.params.handle, url)); } catch { send(res, generic(url)); }
});
router.get('*', (req, res) => send(res, generic(`${SITE()}${req.path}`)));

export default router;
