/**
 * /api/me — tout ce que le membre règle pour lui-même :
 * paramètres, informations personnelles, profil, sécurité (sessions, e-mail),
 * comptes bloqués, sourdines, publications masquées, demandes d'abonnement,
 * brouillons et suppression du compte.
 */
import express from 'express';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { db, handler, httpError, isUuid, must, nowIso } from './db.js';
import { requireMember, requireTarget, keysOf, findStudent } from './context.js';
import { AUDIENCES, LANGUAGES, NOTIFICATION_DEFAULTS, PRIVACY_DEFAULTS, THEMES, follows, getSettings } from './policy.js';
import { acceptFollowRequest, removeFollowsBetween } from './follow.js';
import { deviceLabel, revokeSessions } from './sessions.js';
import { emails } from '../../platform/emails.js';

const router = express.Router();

const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const text = (v, max) => (v === undefined ? undefined : v === null ? null : String(v).trim().slice(0, max) || null);
const bool = (v) => v === true || v === 'true';
const fullName = (s) => [s?.first_name, s?.last_name].filter(Boolean).join(' ').trim();
const publicMember = (s) => s && ({
  id: String(s.id), uid: s.uid || null, name: fullName(s), firstName: s.first_name, lastName: s.last_name,
  username: s.settings?.username || null, avatarUrl: s.avatar_url || null,
  isVerified: Boolean(s.is_premium), is_verified: Boolean(s.is_premium),
});
const PAGE = (req) => ({ limit: Math.min(Math.max(Number(req.query.limit) || 50, 1), 100), offset: Math.max(Number(req.query.offset) || 0, 0) });

async function studentsByIds(ids) {
  const list = [...new Set(ids.filter(Boolean).map(String))];
  if (!list.length) return new Map();
  const rows = must(await db().from('students').select('id, uid, first_name, last_name, avatar_url, settings, is_premium').in('id', list.filter(isUuid)));
  return new Map((rows || []).map((r) => [String(r.id), r]));
}

// --- Confirmation d'un changement d'e-mail (lien reçu par e-mail, sans session) ---
router.post('/email/confirm', handler(async (req) => {
  const token = String(req.body?.token || '');
  if (token.length < 20) throw httpError(400, 'Lien de confirmation invalide.');
  const change = must(await db().from('member_email_changes').select('*').eq('token_hash', sha256(token)).maybeSingle());
  if (!change || change.confirmed_at || new Date(change.expires_at) < new Date()) throw httpError(410, 'Ce lien a expiré. Recommencez depuis vos paramètres.');
  const taken = must(await db().from('students').select('id').eq('email', change.new_email).neq('id', change.member_id).limit(1));
  if (taken?.length) throw httpError(409, 'Cette adresse est déjà utilisée par un autre compte.');
  const before = must(await db().from('students').select('email').eq('id', change.member_id).single());
  must(await db().from('students').update({ email: change.new_email, email_verified_at: nowIso() }).eq('id', change.member_id).select('id'));
  must(await db().from('member_email_changes').update({ confirmed_at: nowIso() }).eq('id', change.id).select('id'));
  // Alerte de sécurité sur l'ancienne adresse.
  if (before?.email) emails.emailChanged({ to: before.email, newEmail: change.new_email }).catch(() => {});
  return { email: change.new_email, confirmed: true };
}));

router.use(requireMember);

// --- Compte -------------------------------------------------------------------
router.get('/', handler(async (req) => {
  const s = must(await db().from('students').select('*').eq('id', req.member.id).single());
  return {
    ...publicMember(s), email: s.email, bio: s.bio || null, headline: s.headline || null, location: s.location || null,
    pronouns: s.pronouns || null, website: s.website_url ? { label: s.website_label || null, url: s.website_url } : null,
    isPrivate: Boolean(s.is_private), createdAt: s.created_at,
    deletion: s.deletion_scheduled_for ? { requestedAt: s.deletion_requested_at, scheduledFor: s.deletion_scheduled_for } : null,
  };
}));

// --- Paramètres (notifications, confidentialité, langue, thème) ------------------
router.get('/settings', handler(async (req) => ({
  ...(await getSettings(req.member.id)),
  isPrivate: Boolean(req.member.student.is_private),
  options: { audiences: AUDIENCES, languages: LANGUAGES, themes: THEMES, notifications: Object.keys(NOTIFICATION_DEFAULTS), privacy: Object.keys(PRIVACY_DEFAULTS) },
})));

router.patch('/settings', handler(async (req) => {
  const body = req.body || {};
  const current = await getSettings(req.member.id);
  const next = { member_id: req.member.id, notifications: current.notifications, privacy: current.privacy, language: current.language, theme: current.theme, updated_at: nowIso() };
  if (body.notifications !== undefined) {
    if (typeof body.notifications !== 'object' || Array.isArray(body.notifications)) throw httpError(400, 'notifications doit être un objet { réglage: true|false }.');
    for (const [k, v] of Object.entries(body.notifications)) {
      if (!(k in NOTIFICATION_DEFAULTS)) throw httpError(400, `Notification inconnue : ${k}`);
      if (typeof v !== 'boolean') throw httpError(400, `Valeur invalide pour ${k} (true ou false).`);
      next.notifications = { ...next.notifications, [k]: v };
    }
  }
  if (body.privacy !== undefined) {
    if (typeof body.privacy !== 'object' || Array.isArray(body.privacy)) throw httpError(400, 'privacy doit être un objet { réglage: audience }.');
    for (const [k, v] of Object.entries(body.privacy)) {
      if (!(k in PRIVACY_DEFAULTS)) throw httpError(400, `Réglage de confidentialité inconnu : ${k}`);
      if (!AUDIENCES.includes(v)) throw httpError(400, `Audience invalide pour ${k} : ${AUDIENCES.join(', ')}.`);
      next.privacy = { ...next.privacy, [k]: v };
    }
  }
  if (body.language !== undefined) {
    if (!LANGUAGES.includes(body.language)) throw httpError(400, `Langue non disponible : ${LANGUAGES.join(', ')}.`);
    next.language = body.language;
  }
  if (body.theme !== undefined) {
    if (!THEMES.includes(body.theme)) throw httpError(400, `Thème invalide : ${THEMES.join(', ')}.`);
    next.theme = body.theme;
  }
  must(await db().from('member_settings').upsert(next, { onConflict: 'member_id' }).select('member_id'));
  let isPrivate = Boolean(req.member.student.is_private);
  if (body.isPrivate !== undefined) {
    isPrivate = bool(body.isPrivate);
    must(await db().from('students').update({ is_private: isPrivate }).eq('id', req.member.id).select('id'));
    if (!isPrivate) {
      // Compte redevenu public : les demandes en attente deviennent des abonnements.
      const pending = must(await db().from('social_follow_requests').select('*').eq('target_id', req.member.id).eq('status', 'pending')) || [];
      for (const request of pending) await acceptFollowRequest(request);
    }
  }
  return { ...(await getSettings(req.member.id)), isPrivate };
}));

// --- Informations personnelles (privées) ------------------------------------------
router.get('/personal', handler(async (req) => {
  const s = must(await db().from('students').select('email, birth_date, country, created_at').eq('id', req.member.id).single());
  const pending = must(await db().from('member_email_changes').select('new_email, expires_at').eq('member_id', req.member.id).is('confirmed_at', null).order('created_at', { ascending: false }).limit(1));
  const p = pending?.[0];
  return {
    email: s.email, birthDate: s.birth_date ? new Date(s.birth_date).toISOString().slice(0, 10) : null, country: s.country || null, createdAt: s.created_at,
    pendingEmail: p && new Date(p.expires_at) > new Date() ? p.new_email : null,
  };
}));

router.patch('/personal', handler(async (req) => {
  const patch = {};
  if (req.body?.birthDate !== undefined) {
    const v = req.body.birthDate;
    if (v !== null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v)) || Number.isNaN(Date.parse(v))) throw httpError(400, 'Date de naissance invalide (AAAA-MM-JJ).');
      const age = (Date.now() - Date.parse(v)) / (365.25 * 864e5);
      if (age < 13 || age > 120) throw httpError(400, 'Date de naissance hors des limites autorisées.');
    }
    patch.birth_date = v;
  }
  if (req.body?.country !== undefined) patch.country = text(req.body.country, 80);
  if (req.body?.createdAt !== undefined) throw httpError(400, 'La date de création du compte ne peut pas être modifiée.');
  if (!Object.keys(patch).length) throw httpError(400, 'Rien à modifier.');
  must(await db().from('students').update(patch).eq('id', req.member.id).select('id'));
  return { saved: true };
}));

router.post('/email', handler(async (req) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw httpError(400, 'Adresse e-mail invalide.');
  const me = must(await db().from('students').select('email, password_hash').eq('id', req.member.id).single());
  if (me.email?.toLowerCase() === email) throw httpError(400, 'C’est déjà votre adresse actuelle.');
  if (me.password_hash && me.password_hash.startsWith('$2')) {
    if (!req.body?.password || !(await bcrypt.compare(String(req.body.password), me.password_hash))) throw httpError(401, 'Mot de passe incorrect.');
  }
  const taken = must(await db().from('students').select('id').eq('email', email).limit(1));
  if (taken?.length) throw httpError(409, 'Cette adresse est déjà utilisée par un autre compte.');
  const token = crypto.randomBytes(32).toString('base64url');
  must(await db().from('member_email_changes').insert({ member_id: req.member.id, new_email: email, token_hash: sha256(token), expires_at: new Date(Date.now() + 24 * 3600e3).toISOString() }).select('id'));
  const sent = await emails.emailChange({ to: email, token });
  if (!sent) throw httpError(503, 'L’envoi d’e-mails est momentanément indisponible.');
  return { pendingEmail: email, expiresInHours: 24 };
}));

// --- Profil public ---------------------------------------------------------------
router.patch('/profile', handler(async (req) => {
  const b = req.body || {};
  const patch = {};
  if (b.firstName !== undefined) { patch.first_name = text(b.firstName, 60); if (!patch.first_name) throw httpError(400, 'Le prénom est requis.'); }
  if (b.lastName !== undefined) patch.last_name = text(b.lastName, 60) || '';
  for (const [key, col, max] of [['bio', 'bio', 300], ['headline', 'headline', 120], ['location', 'location', 120], ['pronouns', 'pronouns', 40], ['avatarUrl', 'avatar_url', 2000], ['coverUrl', 'cover_url', 2000]]) {
    if (b[key] !== undefined) patch[col] = text(b[key], max);
  }
  if (b.website !== undefined) {
    const url = b.website?.url ? String(b.website.url).trim() : null;
    if (url && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(url)) throw httpError(400, 'Le lien doit commencer par http:// ou https://');
    patch.website_url = url;
    patch.website_label = url ? text(b.website.label, 60) : null;
  }
  if (b.username !== undefined) {
    const username = String(b.username || '').trim().toLowerCase().replace(/^@/, '');
    if (username.length < 3 || username.length > 30 || !/^[a-z0-9._]+$/.test(username)) throw httpError(400, 'Pseudo invalide : 3 à 30 caractères, lettres, chiffres, points et underscores.');
    const others = must(await db().from('students').select('id, settings').neq('id', req.member.id)) || [];
    if (others.some((s) => s.settings?.username === username)) throw httpError(409, 'Ce pseudo existe déjà.');
    patch.settings = { ...(req.member.student.settings || {}), username };
  }
  if (!Object.keys(patch).length) throw httpError(400, 'Rien à modifier.');
  patch.updated_at = nowIso();
  const s = must(await db().from('students').update(patch).eq('id', req.member.id).select('*').single());
  return { ...publicMember(s), bio: s.bio || null, headline: s.headline || null, location: s.location || null, pronouns: s.pronouns || null, website: s.website_url ? { label: s.website_label, url: s.website_url } : null };
}));

// --- Relation avec un autre membre (boutons Suivre / Demande envoyée / Débloquer…) ---
router.get('/relationships/:userId', handler(async (req) => {
  const target = await requireTarget(req.params.userId);
  const me = req.member;
  const [following, followedBy, sent, received, blockedByMe, blockedMe, prefs] = await Promise.all([
    follows(me.keys, target.keys),
    follows(target.keys, me.keys),
    db().from('social_follow_requests').select('id').eq('requester_id', me.id).eq('target_id', target.id).eq('status', 'pending').maybeSingle(),
    db().from('social_follow_requests').select('id').eq('requester_id', target.id).eq('target_id', me.id).eq('status', 'pending').maybeSingle(),
    db().from('member_blocks').select('member_id').eq('member_id', me.id).eq('blocked_id', target.id).maybeSingle(),
    db().from('member_blocks').select('member_id').eq('member_id', target.id).eq('blocked_id', me.id).maybeSingle(),
    db().from('member_account_prefs').select('*').eq('member_id', me.id).eq('target_id', target.id).maybeSingle(),
  ]);
  const p = must(prefs);
  return {
    userId: target.id, isSelf: target.id === me.id, isPrivate: Boolean(target.student.is_private),
    following, followedBy, requested: Boolean(must(sent)), requestId: must(sent)?.id || null,
    incomingRequestId: must(received)?.id || null, blockedByMe: Boolean(must(blockedByMe)), blockedMe: Boolean(must(blockedMe)),
    prefs: { mutePosts: Boolean(p?.mute_posts), muteMoments: Boolean(p?.mute_moments), notifyPosts: Boolean(p?.notify_posts) },
  };
}));

// --- Sessions actives ----------------------------------------------------------------
router.get('/sessions', handler(async (req) => {
  const rows = must(await db().from('member_sessions').select('*').eq('member_id', req.member.id).is('revoked_at', null).order('last_seen_at', { ascending: false })) || [];
  return rows.map((r) => ({ id: r.id, device: deviceLabel(r.user_agent), ip: r.ip, createdAt: r.created_at, lastSeenAt: r.last_seen_at, current: r.id === req.user.sid }));
}));

router.delete('/sessions/:id', handler(async (req) => {
  if (!isUuid(req.params.id)) throw httpError(404, 'Session introuvable.');
  if (req.params.id === req.user.sid) throw httpError(400, 'Pour fermer cette session, utilisez « Se déconnecter ».');
  const n = await revokeSessions(req.member.id, { only: req.params.id });
  if (!n) throw httpError(404, 'Session introuvable.');
  return { revoked: n };
}));

router.post('/sessions/revoke-others', handler(async (req) => ({ revoked: await revokeSessions(req.member.id, { except: req.user.sid || null }) })));

// --- Comptes bloqués -------------------------------------------------------------------
router.get('/blocks', handler(async (req) => {
  const rows = must(await db().from('member_blocks').select('blocked_id, created_at').eq('member_id', req.member.id).order('created_at', { ascending: false })) || [];
  const people = await studentsByIds(rows.map((r) => r.blocked_id));
  const needle = String(req.query.q || '').trim().toLowerCase().replace(/^@/, '');
  return rows
    .map((r) => ({ ...publicMember(people.get(String(r.blocked_id)) || { id: r.blocked_id }), blockedAt: r.created_at }))
    .filter((p) => !needle || p.name?.toLowerCase().includes(needle) || p.username?.includes(needle));
}));

router.post('/blocks', handler(async (req) => {
  const target = await requireTarget(req.body?.userId);
  if (target.id === req.member.id) throw httpError(400, 'Vous ne pouvez pas vous bloquer vous-même.');
  must(await db().from('member_blocks').upsert({ member_id: req.member.id, blocked_id: target.id }, { onConflict: 'member_id,blocked_id', ignoreDuplicates: true }).select('member_id'));
  await removeFollowsBetween(req.member.student, target.student);
  return { blocked: true, userId: target.id };
}));

router.delete('/blocks/:userId', handler(async (req) => {
  const target = await requireTarget(req.params.userId);
  must(await db().from('member_blocks').delete().eq('member_id', req.member.id).eq('blocked_id', target.id).select('member_id'));
  return { blocked: false, userId: target.id };
}));

/** Conversations bloquées (blocage propre à une conversation). */
router.get('/blocks/conversations', handler(async (req) => {
  const rows = must(await db().from('conversation_participants').select('conversation_id').in('user_id', req.member.keys).eq('blocked_by_me', true)) || [];
  const ids = rows.map((r) => String(r.conversation_id));
  if (!ids.length) return [];
  const others = must(await db().from('conversation_participants').select('conversation_id, user_id').in('conversation_id', ids)) || [];
  const result = [];
  for (const id of ids) {
    const other = others.find((o) => String(o.conversation_id) === id && !req.member.keys.includes(String(o.user_id)));
    const student = other ? await findStudent(other.user_id) : null;
    result.push({ conversationId: id, with: publicMember(student) });
  }
  return result;
}));

// --- Réglages par compte : sourdine des publications / Moments, alertes ----------------
router.get('/accounts/:userId/prefs', handler(async (req) => {
  const target = await requireTarget(req.params.userId);
  const p = must(await db().from('member_account_prefs').select('*').eq('member_id', req.member.id).eq('target_id', target.id).maybeSingle());
  return { userId: target.id, mutePosts: Boolean(p?.mute_posts), muteMoments: Boolean(p?.mute_moments), notifyPosts: Boolean(p?.notify_posts) };
}));

router.put('/accounts/:userId/prefs', handler(async (req) => {
  const target = await requireTarget(req.params.userId);
  if (target.id === req.member.id) throw httpError(400, 'Réglage impossible sur votre propre compte.');
  const cur = must(await db().from('member_account_prefs').select('*').eq('member_id', req.member.id).eq('target_id', target.id).maybeSingle());
  const row = {
    member_id: req.member.id, target_id: target.id, updated_at: nowIso(),
    mute_posts: req.body?.mutePosts !== undefined ? bool(req.body.mutePosts) : Boolean(cur?.mute_posts),
    mute_moments: req.body?.muteMoments !== undefined ? bool(req.body.muteMoments) : Boolean(cur?.mute_moments),
    notify_posts: req.body?.notifyPosts !== undefined ? bool(req.body.notifyPosts) : Boolean(cur?.notify_posts),
  };
  must(await db().from('member_account_prefs').upsert(row, { onConflict: 'member_id,target_id' }).select('member_id'));
  return { userId: target.id, mutePosts: row.mute_posts, muteMoments: row.mute_moments, notifyPosts: row.notify_posts };
}));

// --- Sourdine d'une conversation ou d'un groupe --------------------------------------
const MUTE_TYPES = ['conversation', 'group'];
router.get('/mutes', handler(async (req) => {
  const rows = must(await db().from('member_mutes').select('*').eq('member_id', req.member.id)) || [];
  return rows.filter((r) => !r.muted_until || new Date(r.muted_until) > new Date()).map((r) => ({ type: r.target_type, id: r.target_id, until: r.muted_until }));
}));

router.put('/mutes/:type/:id', handler(async (req) => {
  if (!MUTE_TYPES.includes(req.params.type)) throw httpError(400, 'Type de sourdine : conversation ou group.');
  let until = null;
  if (req.body?.hours) {
    const h = Number(req.body.hours);
    if (!Number.isFinite(h) || h <= 0 || h > 24 * 365) throw httpError(400, 'Durée invalide.');
    until = new Date(Date.now() + h * 3600e3).toISOString();
  }
  must(await db().from('member_mutes').upsert({ member_id: req.member.id, target_type: req.params.type, target_id: String(req.params.id), muted_until: until }, { onConflict: 'member_id,target_type,target_id' }).select('member_id'));
  return { type: req.params.type, id: req.params.id, muted: true, until };
}));

router.delete('/mutes/:type/:id', handler(async (req) => {
  must(await db().from('member_mutes').delete().eq('member_id', req.member.id).eq('target_type', req.params.type).eq('target_id', String(req.params.id)).select('member_id'));
  return { type: req.params.type, id: req.params.id, muted: false };
}));

// --- Publications masquées --------------------------------------------------------------
router.get('/hidden-posts', handler(async (req) => (must(await db().from('member_hidden_posts').select('post_id, created_at').eq('member_id', req.member.id).order('created_at', { ascending: false })) || []).map((r) => ({ postId: r.post_id, hiddenAt: r.created_at }))));

router.put('/hidden-posts/:postId', handler(async (req) => {
  if (!isUuid(req.params.postId)) throw httpError(404, 'Publication introuvable.');
  must(await db().from('member_hidden_posts').upsert({ member_id: req.member.id, post_id: req.params.postId }, { onConflict: 'member_id,post_id', ignoreDuplicates: true }).select('member_id'));
  return { postId: req.params.postId, hidden: true };
}));

router.delete('/hidden-posts/:postId', handler(async (req) => {
  must(await db().from('member_hidden_posts').delete().eq('member_id', req.member.id).eq('post_id', req.params.postId).select('member_id'));
  return { postId: req.params.postId, hidden: false };
}));

// --- Demandes d'abonnement (comptes privés) -------------------------------------------
async function withPeople(rows, key) {
  const people = await studentsByIds(rows.map((r) => r[key]));
  return rows.map((r) => ({ id: r.id, status: r.status, createdAt: r.created_at, member: publicMember(people.get(String(r[key])) || { id: r[key] }) }));
}

router.get('/follow-requests', handler(async (req) => withPeople(must(await db().from('social_follow_requests').select('*').eq('target_id', req.member.id).eq('status', 'pending').order('created_at', { ascending: false })) || [], 'requester_id')));
router.get('/follow-requests/sent', handler(async (req) => withPeople(must(await db().from('social_follow_requests').select('*').eq('requester_id', req.member.id).eq('status', 'pending').order('created_at', { ascending: false })) || [], 'target_id')));

async function ownRequest(req, side) {
  if (!isUuid(req.params.id)) throw httpError(404, 'Demande introuvable.');
  const r = must(await db().from('social_follow_requests').select('*').eq('id', req.params.id).eq(side, req.member.id).maybeSingle());
  if (!r) throw httpError(404, 'Demande introuvable.');
  if (r.status !== 'pending') throw httpError(409, 'Cette demande a déjà été traitée.');
  return r;
}

router.post('/follow-requests/:id/accept', handler(async (req) => {
  const r = await acceptFollowRequest(await ownRequest(req, 'target_id'));
  const { socialService } = await import('../../services/socialService.js');
  await socialService._createNotification(r.requester_id, 'follow_accepted', 'Demande acceptée', `${fullName(req.member.student) || 'Un membre'} a accepté votre demande d’abonnement.`, req.member.id, req.member.id, 'user');
  return { id: r.id, status: r.status };
}));

router.post('/follow-requests/:id/decline', handler(async (req) => {
  const r = await ownRequest(req, 'target_id');
  must(await db().from('social_follow_requests').update({ status: 'declined', decided_at: nowIso() }).eq('id', r.id).select('id'));
  return { id: r.id, status: 'declined' };
}));

router.delete('/follow-requests/:id', handler(async (req) => {
  const r = await ownRequest(req, 'requester_id');
  must(await db().from('social_follow_requests').update({ status: 'cancelled', decided_at: nowIso() }).eq('id', r.id).select('id'));
  return { id: r.id, status: 'cancelled' };
}));

/** Retirer un abonné (sans le bloquer). */
router.delete('/followers/:userId', handler(async (req) => {
  const target = await requireTarget(req.params.userId);
  must(await db().from('social_follows').delete().in('follower_id', target.keys).in('following_id', req.member.keys).select('id'));
  return { removed: true, userId: target.id };
}));

// --- Brouillons ---------------------------------------------------------------------------
const DRAFT_KINDS = ['post', 'reel', 'moment', 'memo', 'combined'];
const draftOut = (d) => ({ id: d.id, kind: d.kind, title: d.title, payload: d.payload, createdAt: d.created_at, updatedAt: d.updated_at });
const payloadOf = (v) => {
  if (v === undefined) return undefined;
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw httpError(400, 'payload doit être un objet.');
  if (JSON.stringify(v).length > 200_000) throw httpError(413, 'Brouillon trop volumineux.');
  return v;
};

router.get('/drafts', handler(async (req) => {
  let q = db().from('member_drafts').select('*').eq('member_id', req.member.id);
  if (req.query.kind) q = q.eq('kind', String(req.query.kind));
  const { limit, offset } = PAGE(req);
  return (must(await q.order('updated_at', { ascending: false }).range(offset, offset + limit - 1)) || []).map(draftOut);
}));

router.post('/drafts', handler(async (req, res) => {
  const kind = req.body?.kind;
  if (!DRAFT_KINDS.includes(kind)) throw httpError(400, `Type de brouillon : ${DRAFT_KINDS.join(', ')}.`);
  const d = must(await db().from('member_drafts').insert({ member_id: req.member.id, kind, title: text(req.body.title, 120), payload: payloadOf(req.body.payload) || {} }).select('*').single());
  res.status(201);
  return draftOut(d);
}));

async function ownDraft(req) {
  if (!isUuid(req.params.id)) throw httpError(404, 'Brouillon introuvable.');
  const d = must(await db().from('member_drafts').select('*').eq('id', req.params.id).eq('member_id', req.member.id).maybeSingle());
  if (!d) throw httpError(404, 'Brouillon introuvable.');
  return d;
}

router.get('/drafts/:id', handler(async (req) => draftOut(await ownDraft(req))));
router.patch('/drafts/:id', handler(async (req) => {
  await ownDraft(req);
  const patch = { updated_at: nowIso() };
  if (req.body?.title !== undefined) patch.title = text(req.body.title, 120);
  if (req.body?.payload !== undefined) patch.payload = payloadOf(req.body.payload);
  return draftOut(must(await db().from('member_drafts').update(patch).eq('id', req.params.id).select('*').single()));
}));
router.delete('/drafts/:id', handler(async (req) => {
  await ownDraft(req);
  must(await db().from('member_drafts').delete().eq('id', req.params.id).select('id'));
  return { deleted: true };
}));

// --- Suppression du compte (délai de grâce) ---------------------------------------------
export const DELETION_GRACE_DAYS = Number(process.env.ACCOUNT_DELETION_GRACE_DAYS || 30);

router.get('/account/deletion', handler(async (req) => {
  const s = must(await db().from('students').select('deletion_requested_at, deletion_scheduled_for').eq('id', req.member.id).single());
  return { pending: Boolean(s.deletion_scheduled_for), requestedAt: s.deletion_requested_at, scheduledFor: s.deletion_scheduled_for, graceDays: DELETION_GRACE_DAYS };
}));

router.post('/account/deletion', handler(async (req) => {
  if (req.body?.confirmation !== 'SUPPRIMER') throw httpError(400, 'Saisissez SUPPRIMER pour confirmer.');
  const me = must(await db().from('students').select('password_hash, deletion_scheduled_for').eq('id', req.member.id).single());
  if (me.deletion_scheduled_for) throw httpError(409, 'Une demande de suppression est déjà enregistrée.');
  if (me.password_hash && me.password_hash.startsWith('$2')) {
    if (!req.body?.password || !(await bcrypt.compare(String(req.body.password), me.password_hash))) throw httpError(401, 'Mot de passe incorrect.');
  }
  const scheduledFor = new Date(Date.now() + DELETION_GRACE_DAYS * 864e5).toISOString();
  must(await db().from('students').update({ deletion_requested_at: nowIso(), deletion_scheduled_for: scheduledFor }).eq('id', req.member.id).select('id'));
  // Abonnement badge : plus de renouvellement.
  await db().from('badge_subscriptions').update({ status: 'cancelled', updated_at: nowIso() }).eq('member_id', req.member.id).in('status', ['pending', 'active', 'past_due']);
  await revokeSessions(req.member.id, { except: req.user.sid || null, reason: 'account_deletion' });
  emails.deletionScheduled({ to: req.member.student.email, firstName: req.member.student.first_name, scheduledFor }).catch(() => {});
  return { pending: true, scheduledFor, graceDays: DELETION_GRACE_DAYS };
}));

router.delete('/account/deletion', handler(async (req) => {
  const s = must(await db().from('students').select('deletion_scheduled_for').eq('id', req.member.id).single());
  if (!s.deletion_scheduled_for) throw httpError(409, 'Aucune demande de suppression en cours.');
  must(await db().from('students').update({ deletion_requested_at: null, deletion_scheduled_for: null }).eq('id', req.member.id).select('id'));
  emails.deletionCancelled({ to: req.member.student.email, firstName: req.member.student.first_name }).catch(() => {});
  return { pending: false };
}));

export { publicMember, studentsByIds, keysOf };
export default router;
