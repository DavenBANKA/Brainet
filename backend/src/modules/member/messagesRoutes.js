/**
 * /api/messages — compléments : tout marquer lu, lire une conversation,
 * rechercher dans ses messages, médias d'une conversation.
 * (Les routes historiques restent dans modules/messaging.)
 */
import express from 'express';
import { db, handler, httpError, isUuid, must } from './db.js';
import { requireMember } from './context.js';
import { assertAudience } from './policy.js';
import { publish } from '../../platform/realtime.js';

const router = express.Router();

/** Conversations du membre (hors conversations supprimées de son côté). */
async function myConversationIds(member) {
  const rows = must(await db().from('conversation_participants').select('conversation_id, deleted_for_me').in('user_id', member.keys)) || [];
  return rows.filter((r) => !r.deleted_for_me).map((r) => String(r.conversation_id));
}

async function assertParticipant(member, conversationId) {
  if (!isUuid(conversationId)) throw httpError(404, 'Conversation introuvable.');
  const rows = must(await db().from('conversation_participants').select('id').eq('conversation_id', conversationId).in('user_id', member.keys).limit(1));
  if (!rows?.length) throw httpError(403, 'Vous ne participez pas à cette conversation.');
}

/** Autres participants d'une conversation. */
export async function otherParticipants(conversationId, senderAnyId) {
  const rows = must(await db().from('conversation_participants').select('user_id, user_type').eq('conversation_id', conversationId)) || [];
  return rows.filter((r) => String(r.user_id) !== String(senderAnyId) && (r.user_type || 'student') === 'student').map((r) => String(r.user_id));
}

/** Une conversation existe-t-elle déjà entre ces deux identifiants ? */
export async function findConversationBetween(a, b) {
  const mine = must(await db().from('conversation_participants').select('conversation_id').eq('user_id', String(a))) || [];
  const ids = mine.map((r) => String(r.conversation_id));
  if (!ids.length) return null;
  const shared = must(await db().from('conversation_participants').select('conversation_id').eq('user_id', String(b)).in('conversation_id', ids).limit(1)) || [];
  return shared[0]?.conversation_id || null;
}

/** Vérifie qu'on peut répondre à ce Moment (réglage de son auteur). */
export async function assertMomentReply(momentId, senderAnyId) {
  if (!isUuid(momentId)) throw httpError(404, 'Moment introuvable.');
  const post = must(await db().from('social_posts').select('author_id, media_type').eq('id', momentId).is('deleted_at', null).maybeSingle());
  if (!post || post.media_type !== 'moment') throw httpError(404, 'Moment introuvable.');
  await assertAudience(post.author_id, senderAnyId, 'moment_reply', 'Ce membre limite les réponses à ses Moments.');
}

// requireMember route par route : ce routeur partage /api/messages avec la messagerie historique
// (les organisations doivent pouvoir continuer à l'utiliser).

router.post('/read-all', requireMember, handler(async (req) => {
  const ids = await myConversationIds(req.member);
  if (!ids.length) return { updated: 0 };
  let q = db().from('direct_messages').update({ read: true }).in('conversation_id', ids).eq('read', false);
  for (const key of req.member.keys) q = q.neq('sender_id', key);
  const rows = must(await q.select('id')) || [];
  return { updated: rows.length };
}));

router.post('/conversations/:conversationId/read', requireMember, handler(async (req) => {
  await assertParticipant(req.member, req.params.conversationId);
  let q = db().from('direct_messages').update({ read: true }).eq('conversation_id', req.params.conversationId).eq('read', false);
  for (const key of req.member.keys) q = q.neq('sender_id', key);
  const rows = must(await q.select('id')) || [];
  return { updated: rows.length };
}));

/** « Est en train d'écrire… » : signal éphémère aux autres participants (rien n'est enregistré). */
router.post('/conversations/:conversationId/typing', requireMember, handler(async (req) => {
  await assertParticipant(req.member, req.params.conversationId);
  const rows = must(await db().from('conversation_participants').select('user_id').eq('conversation_id', req.params.conversationId)) || [];
  const moi = new Set(req.member.keys.map(String));
  const to = rows.map((r) => String(r.user_id)).filter((id) => !moi.has(id));
  const st = req.member.student || {};
  const nom = [st.first_name, st.last_name].filter(Boolean).join(' ').trim();
  if (to.length) publish({ type: 'message:typing', to, data: { conversationId: req.params.conversationId, by: req.member.id, name: nom, active: req.body?.active !== false } });
  return { ok: true };
}));

router.get('/unread-count', requireMember, handler(async (req) => {
  const ids = await myConversationIds(req.member);
  if (!ids.length) return { unread: 0 };
  let q = db().from('direct_messages').select('id', { count: 'exact', head: true }).in('conversation_id', ids).eq('read', false);
  for (const key of req.member.keys) q = q.neq('sender_id', key);
  const r = await q;
  must(r);
  return { unread: r.count || 0 };
}));

router.get('/search', requireMember, handler(async (req) => {
  const q = String(req.query.q || '').trim().replace(/[%_\\]/g, '');
  if (q.length < 2) throw httpError(400, 'Saisissez au moins 2 caractères.');
  let ids = await myConversationIds(req.member);
  if (req.query.conversationId) {
    await assertParticipant(req.member, req.query.conversationId);
    ids = [String(req.query.conversationId)];
  }
  if (!ids.length) return [];
  const rows = must(await db().from('direct_messages').select('id, conversation_id, sender_id, content, media_type, media_url, created_at').in('conversation_id', ids).ilike('content', `%${q}%`).order('created_at', { ascending: false }).limit(50)) || [];
  return rows.map((m) => ({ id: m.id, conversationId: m.conversation_id, senderId: m.sender_id, content: m.content, mediaType: m.media_type, mediaUrl: m.media_url, createdAt: m.created_at, mine: req.member.keys.includes(String(m.sender_id)) }));
}));

router.get('/conversations/:conversationId/media', requireMember, handler(async (req) => {
  await assertParticipant(req.member, req.params.conversationId);
  const rows = must(await db().from('direct_messages').select('id, sender_id, media_type, media_url, content, created_at').eq('conversation_id', req.params.conversationId).neq('media_type', 'text').order('created_at', { ascending: false }).limit(200)) || [];
  const type = req.query.type ? String(req.query.type) : null;
  return rows.filter((m) => m.media_url && (!type || m.media_type === type)).map((m) => ({ id: m.id, senderId: m.sender_id, mediaType: m.media_type, mediaUrl: m.media_url, caption: m.content || null, createdAt: m.created_at }));
}));

export default router;
