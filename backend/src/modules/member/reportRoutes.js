/**
 * POST /api/reports — signaler n'importe quel contenu.
 * Alimente `moderation_reports`, la file de la console d'administration.
 */
import { publish } from '../../platform/realtime.js';
import express from 'express';
import { db, handler, httpError, isUuid, must } from './db.js';
import { requireMember, findStudent } from './context.js';

const router = express.Router();
const TYPES = ['post', 'comment', 'reel', 'moment', 'combined', 'profile', 'community'];
const OPEN = ['pending', 'reviewing', 'decision_pending'];
const SENSITIVE = /(enfant|mineur|suicid|automutil|terroris|menace|violence sexuelle|nudit[ée] non consentie)/i;

/** Retrouve le contenu signalé et un instantané pour les modérateurs. */
async function snapshot(type, id, partId) {
  if (['post', 'reel', 'moment', 'combined'].includes(type)) {
    if (!isUuid(id)) return null;
    const post = must(await db().from('social_posts').select('id, author_id, media_type, content, media_url, group_id, created_at').eq('id', id).is('deleted_at', null).maybeSingle());
    if (!post) return null;
    const real = ['reel', 'moment', 'combined'].includes(post.media_type) ? post.media_type : 'post';
    let part = null;
    if (partId) {
      if (!isUuid(partId)) return null;
      part = must(await db().from('combined_parts').select('id, part_type, content, media_url').eq('id', partId).eq('post_id', post.id).maybeSingle());
      if (!part) return null;
    }
    return { type: real, ownerId: post.author_id, groupId: post.group_id || null, metadata: { authorId: post.author_id, createdAt: post.created_at, excerpt: String(post.content || '').slice(0, 500), mediaUrl: post.media_url || null, groupId: post.group_id || null, ...(part && { part }) } };
  }
  if (type === 'comment') {
    if (!isUuid(id)) return null;
    const c = must(await db().from('social_comments').select('id, post_id, author_id, content, created_at').eq('id', id).maybeSingle());
    if (!c) return null;
    const post = must(await db().from('social_posts').select('group_id').eq('id', c.post_id).maybeSingle());
    return { type, ownerId: c.author_id, groupId: post?.group_id || null, metadata: { authorId: c.author_id, postId: c.post_id, createdAt: c.created_at, excerpt: String(c.content || '').slice(0, 500), groupId: post?.group_id || null } };
  }
  if (type === 'profile') {
    const s = await findStudent(id);
    if (!s) return null;
    return { type, ownerId: String(s.id), metadata: { authorId: String(s.id), name: [s.first_name, s.last_name].filter(Boolean).join(' '), username: s.settings?.username || null } };
  }
  if (type === 'community') {
    if (!isUuid(id)) return null;
    const g = must(await db().from('organization_groups').select('id, name, description, creator_id').eq('id', id).maybeSingle());
    if (!g) return null;
    return { type, ownerId: g.creator_id, groupId: g.id, metadata: { name: g.name, description: String(g.description || '').slice(0, 500), creatorId: g.creator_id, groupId: g.id } };
  }
  return null;
}

router.post('/', requireMember, handler(async (req, res) => {
  const b = req.body || {};
  if (!TYPES.includes(b.targetType)) throw httpError(400, `Type de contenu : ${TYPES.join(', ')}.`);
  const reason = String(b.reason || '').trim().slice(0, 240);
  if (!reason) throw httpError(400, 'Choisissez un motif de signalement.');
  const found = await snapshot(b.targetType, String(b.targetId || ''), b.partId || null);
  if (!found) throw httpError(404, 'Contenu introuvable.');
  if (found.ownerId && req.member.keys.includes(String(found.ownerId)) && b.targetType !== 'community') throw httpError(400, 'Vous ne pouvez pas signaler votre propre contenu.');

  const existing = must(await db().from('moderation_reports').select('*').eq('reporter_id', req.member.id).eq('target_type', found.type).eq('target_id', String(b.targetId)).in('status', OPEN).limit(1));
  if (existing?.length) return { ...existing[0], duplicate: true };

  const description = b.description ? String(b.description).trim().slice(0, 2000) : null;
  const row = must(await db().from('moderation_reports').insert({
    reporter_id: req.member.id,
    target_type: found.type,
    target_id: String(b.targetId),
    combined_part_id: b.partId ? String(b.partId) : null,
    reason,
    description,
    priority: SENSITIVE.test(`${reason} ${description || ''}`) ? 'sensitive' : 'normal',
    metadata: found.metadata,
  }).select('*').single());
  publish({ type: 'admin:report', audience: 'admins', data: { id: row.id, target_type: row.target_type, reason: row.reason, priority: row.priority } });
  res.status(201);
  return row;
}));

/** Mes signalements (suivi côté membre). */
router.get('/mine', requireMember, handler(async (req) => (must(await db().from('moderation_reports').select('id, target_type, target_id, reason, status, created_at').eq('reporter_id', req.member.id).order('created_at', { ascending: false }).limit(100)) || [])));

export default router;
