/**
 * /api/social/combined — le « Combiné » : une publication faite de plusieurs
 * parties ordonnées (images, vidéos, textes, Mémos…), avec une couverture.
 * La publication elle-même passe par socialService.createPost (modération,
 * suspensions, règles de groupe), les parties vivent dans `combined_parts`.
 */
import express from 'express';
import { db, handler, httpError, isUuid, must } from './db.js';
import { requireMember } from './context.js';
import { socialService } from '../../services/socialService.js';
import { optionalAuth } from '../../middleware/auth.js';

const router = express.Router();
const PART_TYPES = ['image', 'video', 'text', 'audio', 'pdf', 'memo'];
const MAX_PARTS = 20;

function cleanPart(p, i = 0) {
  if (!p || typeof p !== 'object') throw httpError(400, `Partie ${i + 1} invalide.`);
  if (!PART_TYPES.includes(p.type)) throw httpError(400, `Partie ${i + 1} : type ${PART_TYPES.join(', ')}.`);
  const mediaUrl = p.mediaUrl ? String(p.mediaUrl).slice(0, 2000) : null;
  const content = p.content ? String(p.content).trim().slice(0, 5000) : null;
  if (['text', 'memo'].includes(p.type) ? !content : !mediaUrl) throw httpError(400, `Partie ${i + 1} : ${['text', 'memo'].includes(p.type) ? 'texte' : 'média'} requis.`);
  return {
    part_type: p.type, media_url: mediaUrl, content,
    thumbnail_url: p.thumbnailUrl ? String(p.thumbnailUrl).slice(0, 2000) : null,
    duration_seconds: Number.isFinite(Number(p.durationSeconds)) && p.durationSeconds != null ? Math.round(Number(p.durationSeconds)) : null,
  };
}

const partOut = (p) => ({ id: p.id, position: p.position, type: p.part_type, mediaUrl: p.media_url, thumbnailUrl: p.thumbnail_url, content: p.content, durationSeconds: p.duration_seconds });

async function parts(postId) {
  return (must(await db().from('combined_parts').select('*').eq('post_id', postId).order('position', { ascending: true })) || []).map(partOut);
}

async function renumber(postId) {
  const rows = must(await db().from('combined_parts').select('id').eq('post_id', postId).order('position', { ascending: true })) || [];
  for (let i = 0; i < rows.length; i++) must(await db().from('combined_parts').update({ position: i }).eq('id', rows[i].id).select('id'));
}

async function ownCombined(req) {
  if (!isUuid(req.params.postId)) throw httpError(404, 'Combiné introuvable.');
  const post = must(await db().from('social_posts').select('*').eq('id', req.params.postId).eq('media_type', 'combined').is('deleted_at', null).maybeSingle());
  if (!post) throw httpError(404, 'Combiné introuvable.');
  if (!req.member.keys.includes(String(post.author_id))) throw httpError(403, 'Seul l’auteur peut modifier ce Combiné.');
  return post;
}

router.get('/:postId', optionalAuth, handler(async (req) => {
  if (!isUuid(req.params.postId)) throw httpError(404, 'Combiné introuvable.');
  const post = must(await db().from('social_posts').select('*').eq('id', req.params.postId).eq('media_type', 'combined').is('deleted_at', null).maybeSingle());
  if (!post) throw httpError(404, 'Combiné introuvable.');
  const viewer = req.user?.userId || null;
  const [enriched] = await socialService._enrichPosts([post], viewer, 'student', { skipGroupFilter: true, profileView: true });
  if (!enriched) throw httpError(404, 'Combiné introuvable.');
  return { ...enriched, coverUrl: post.cover_url || null, parts: await parts(post.id) };
}));

router.use(requireMember);

router.post('/', handler(async (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.parts) || !b.parts.length) throw httpError(400, 'Un Combiné contient au moins une partie.');
  if (b.parts.length > MAX_PARTS) throw httpError(400, `${MAX_PARTS} parties au maximum.`);
  const rows = b.parts.map(cleanPart);
  const first = rows.find((r) => r.media_url);
  const cover = b.coverUrl ? String(b.coverUrl).slice(0, 2000) : (Number.isInteger(b.coverPartIndex) && rows[b.coverPartIndex]?.media_url) || first?.thumbnail_url || first?.media_url || null;
  const author = String(req.user.userId);
  const created = await socialService.createPost(author, 'student', b.content ? String(b.content).slice(0, 5000) : '', 'combined', cover, b.groupId || null, b.location || null, null, { combined: true, parts: rows.length });
  const postId = created?.id;
  if (!postId) throw httpError(500, 'Publication du Combiné impossible.');
  must(await db().from('combined_parts').insert(rows.map((r, i) => ({ ...r, post_id: postId, position: i }))).select('id'));
  if (cover) must(await db().from('social_posts').update({ cover_url: cover }).eq('id', postId).select('id'));
  res.status(201);
  return { ...created, coverUrl: cover, parts: await parts(postId) };
}));

router.patch('/:postId', handler(async (req) => {
  const post = await ownCombined(req);
  const patch = {};
  if (req.body?.content !== undefined) patch.content = String(req.body.content || '').slice(0, 5000);
  if (req.body?.coverUrl !== undefined) patch.cover_url = req.body.coverUrl ? String(req.body.coverUrl).slice(0, 2000) : null;
  if (req.body?.coverPartId !== undefined) {
    const p = must(await db().from('combined_parts').select('media_url, thumbnail_url').eq('id', req.body.coverPartId).eq('post_id', post.id).maybeSingle());
    if (!p) throw httpError(404, 'Partie introuvable.');
    patch.cover_url = p.thumbnail_url || p.media_url;
  }
  if (!Object.keys(patch).length) throw httpError(400, 'Rien à modifier.');
  if ('cover_url' in patch) patch.media_url = patch.cover_url;
  const updated = must(await db().from('social_posts').update(patch).eq('id', post.id).select('*').single());
  return { id: updated.id, content: updated.content, coverUrl: updated.cover_url, parts: await parts(post.id) };
}));

router.post('/:postId/parts', handler(async (req, res) => {
  const post = await ownCombined(req);
  const current = await parts(post.id);
  if (current.length >= MAX_PARTS) throw httpError(400, `${MAX_PARTS} parties au maximum.`);
  const row = cleanPart(req.body?.part || req.body);
  const at = Number.isInteger(req.body?.position) ? Math.max(0, Math.min(req.body.position, current.length)) : current.length;
  for (const p of current.filter((x) => x.position >= at).reverse()) must(await db().from('combined_parts').update({ position: p.position + 1 }).eq('id', p.id).select('id'));
  must(await db().from('combined_parts').insert({ ...row, post_id: post.id, position: at }).select('id'));
  res.status(201);
  return { parts: await parts(post.id) };
}));

router.patch('/:postId/parts/:partId', handler(async (req) => {
  const post = await ownCombined(req);
  const existing = must(await db().from('combined_parts').select('*').eq('id', req.params.partId).eq('post_id', post.id).maybeSingle());
  if (!existing) throw httpError(404, 'Partie introuvable.');
  const merged = cleanPart({ type: req.body?.type || existing.part_type, mediaUrl: req.body?.mediaUrl ?? existing.media_url, content: req.body?.content ?? existing.content, thumbnailUrl: req.body?.thumbnailUrl ?? existing.thumbnail_url, durationSeconds: req.body?.durationSeconds ?? existing.duration_seconds });
  must(await db().from('combined_parts').update(merged).eq('id', existing.id).select('id'));
  return { parts: await parts(post.id) };
}));

router.delete('/:postId/parts/:partId', handler(async (req) => {
  const post = await ownCombined(req);
  const current = await parts(post.id);
  if (!current.some((p) => p.id === req.params.partId)) throw httpError(404, 'Partie introuvable.');
  if (current.length <= 1) throw httpError(400, 'Un Combiné garde au moins une partie. Supprimez plutôt la publication.');
  must(await db().from('combined_parts').delete().eq('id', req.params.partId).select('id'));
  await renumber(post.id);
  return { parts: await parts(post.id) };
}));

router.put('/:postId/parts/order', handler(async (req) => {
  const post = await ownCombined(req);
  const ids = req.body?.partIds;
  const current = await parts(post.id);
  if (!Array.isArray(ids) || ids.length !== current.length || new Set(ids).size !== ids.length || !ids.every((id) => current.some((p) => p.id === id))) {
    throw httpError(400, 'partIds doit lister chaque partie une seule fois.');
  }
  for (let i = 0; i < ids.length; i++) must(await db().from('combined_parts').update({ position: i }).eq('id', ids[i]).select('id'));
  return { parts: await parts(post.id) };
}));

export default router;
