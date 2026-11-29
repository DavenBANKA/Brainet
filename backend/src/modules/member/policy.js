/**
 * Règles membre partagées : réglages, blocages, sourdines, confidentialité.
 *
 * Utilisées par les routes /api/me ET par le code social existant (fil,
 * abonnements, messages, commentaires, notifications) pour que chaque réglage
 * enregistré soit réellement appliqué.
 */
import { db, must, mustOr, nowIso } from './db.js';
import { findStudent, keysOf } from './context.js';
import { authenticatedViewerId } from './requestContext.js';

// --- Réglages ---------------------------------------------------------------

/** Notifications réglables (les alertes de sécurité restent toujours actives). */
export const NOTIFICATION_DEFAULTS = Object.freeze({
  likes: true, comments: true, followers: true, follow_requests: true, mentions: true, tags: true, collaborations: true,
  messages: true, private_groups: true, communities: true, reels_moments: true, referral: true, badge: true, brainet: true,
});

export const AUDIENCES = Object.freeze(['everyone', 'followers', 'following', 'mutuals', 'nobody']);

/** « Qui peut… » — valeurs par défaut ouvertes, modifiables par le membre. */
export const PRIVACY_DEFAULTS = Object.freeze({
  follow: 'everyone', message: 'everyone', comment: 'everyone', moment_reply: 'everyone', mention: 'everyone',
  tag: 'everyone', collab: 'everyone', group_add: 'everyone', see_connections: 'everyone',
});

export const LANGUAGES = Object.freeze(['fr', 'en']);
export const THEMES = Object.freeze(['dark', 'light', 'system']);

/** Type de notification → réglage qui la contrôle. */
const NOTIFICATION_CATEGORY = {
  like: 'likes', like_moment: 'reels_moments', like_comment: 'likes', repost: 'likes', reaction: 'likes',
  comment: 'comments', comment_reply: 'comments', reply: 'comments',
  follow: 'followers', follow_request: 'follow_requests', follow_accepted: 'followers',
  mention: 'mentions', tag: 'tags',
  collab_invite: 'collaborations', collab_accepted: 'collaborations', collab_declined: 'collaborations', collab: 'collaborations',
  direct_message: 'messages', message: 'messages',
  group_invitation: 'private_groups', group_post: 'private_groups', group_request: 'private_groups',
  community_post: 'communities', community_request: 'communities',
  moment: 'reels_moments', reel: 'reels_moments', // new_post : alerte choisie compte par compte, jamais filtrée ici
  referral: 'referral', referral_reward: 'referral', badge: 'badge', payment: 'badge',
  announcement: 'brainet', system: 'brainet',
};

export function notificationCategory(type) {
  const t = String(type || '').toLowerCase();
  if (NOTIFICATION_CATEGORY[t]) return NOTIFICATION_CATEGORY[t];
  if (t.startsWith('collab')) return 'collaborations';
  if (t.startsWith('group')) return 'private_groups';
  if (t.startsWith('community')) return 'communities';
  if (t.startsWith('referral')) return 'referral';
  return null;
}

export async function getSettings(memberId) {
  const row = mustOr(await db().from('member_settings').select('*').eq('member_id', memberId).maybeSingle(), null);
  return {
    notifications: { ...NOTIFICATION_DEFAULTS, ...(row?.notifications || {}) },
    privacy: { ...PRIVACY_DEFAULTS, ...(row?.privacy || {}) },
    language: row?.language || 'fr',
    theme: row?.theme || 'system',
    updatedAt: row?.updated_at || null,
  };
}

// --- Relations ----------------------------------------------------------------

/** Ensemble des ids (students.id) bloqués par le membre OU qui l'ont bloqué. */
export async function blockedPeers(memberId) {
  const [mine, theirs] = await Promise.all([
    db().from('member_blocks').select('blocked_id').eq('member_id', memberId),
    db().from('member_blocks').select('member_id').eq('blocked_id', memberId),
  ]);
  return new Set([...(mustOr(mine, []) || []).map((r) => String(r.blocked_id)), ...(mustOr(theirs, []) || []).map((r) => String(r.member_id))]);
}

export async function isBlockedEither(aId, bId) {
  if (!aId || !bId || String(aId) === String(bId)) return false;
  const rows = mustOr(await db().from('member_blocks').select('member_id').in('member_id', [String(aId), String(bId)]).in('blocked_id', [String(aId), String(bId)]), []);
  return (rows || []).length > 0;
}

/** `aKeys` suit-il `bKeys` ? (ids ou uids, selon l'historique des données) */
export async function follows(aKeys, bKeys) {
  if (!aKeys.length || !bKeys.length) return false;
  const rows = must(await db().from('social_follows').select('id').in('follower_id', aKeys).in('following_id', bKeys).limit(1));
  return (rows || []).length > 0;
}

/**
 * Le visiteur peut-il faire l'action réglée par `audience` chez le propriétaire ?
 * owner / viewer : { id, keys }. viewer null = visiteur anonyme.
 */
export async function audienceAllows(owner, viewer, audience) {
  if (viewer && owner.id === viewer.id) return true;
  if (audience === 'nobody') return false;
  if (viewer && (await isBlockedEither(owner.id, viewer.id))) return false;
  if (audience === 'everyone' || !audience) return true;
  if (!viewer) return false;
  const [viewerFollows, ownerFollows] = await Promise.all([
    audience === 'following' ? false : follows(viewer.keys, owner.keys),
    audience === 'followers' ? false : follows(owner.keys, viewer.keys),
  ]);
  if (audience === 'followers') return viewerFollows;
  if (audience === 'following') return ownerFollows;
  if (audience === 'mutuals') return viewerFollows && ownerFollows;
  return false;
}

/** Vérifie un réglage « Qui peut… » du propriétaire ; lève 403 si refusé. */
export async function assertAudience(ownerAnyId, viewerAnyId, key, message) {
  const ownerStudent = await findStudent(ownerAnyId);
  if (!ownerStudent) return; // organisation ou compte inconnu : règles historiques
  const viewerStudent = viewerAnyId ? await findStudent(viewerAnyId) : null;
  const owner = { id: String(ownerStudent.id), keys: keysOf(ownerStudent) };
  const viewer = viewerStudent ? { id: String(viewerStudent.id), keys: keysOf(viewerStudent) } : null;
  const { privacy } = await getSettings(owner.id);
  if (!(await audienceAllows(owner, viewer, privacy[key]))) {
    throw Object.assign(new Error(message || 'Ce membre n’autorise pas cette action.'), { status: 403, code: 'PRIVACY_RESTRICTED' });
  }
}

export async function assertNotBlocked(aAnyId, bAnyId, message) {
  const [a, b] = await Promise.all([findStudent(aAnyId), findStudent(bAnyId)]);
  if (a && b && (await isBlockedEither(String(a.id), String(b.id)))) {
    throw Object.assign(new Error(message || 'Action impossible avec ce membre.'), { status: 403, code: 'BLOCKED' });
  }
}

// --- Notifications ---------------------------------------------------------------

/**
 * Faut-il créer cette notification ? Respecte les réglages du destinataire,
 * les blocages et la sourdine de la conversation / du groupe concerné.
 */
export async function shouldNotify(recipientAnyId, type, { actorId = null, conversationId = null, groupId = null } = {}) {
  try {
    const recipient = await findStudent(recipientAnyId);
    if (!recipient) return true;
    const rid = String(recipient.id);
    const category = notificationCategory(type);
    if (category) {
      const { notifications } = await getSettings(rid);
      if (notifications[category] === false) return false;
    }
    if (actorId) {
      const actor = await findStudent(actorId);
      if (actor && (await isBlockedEither(rid, String(actor.id)))) return false;
    }
    for (const [targetType, targetId] of [['conversation', conversationId], ['group', groupId]]) {
      if (!targetId) continue;
      const mute = must(await db().from('member_mutes').select('muted_until').eq('member_id', rid).eq('target_type', targetType).eq('target_id', String(targetId)).maybeSingle());
      if (mute && (!mute.muted_until || new Date(mute.muted_until) > new Date())) return false;
    }
    return true;
  } catch {
    return true; // en cas de doute, ne jamais perdre une notification
  }
}

// --- Fil ---------------------------------------------------------------------------

/**
 * Retire du fil d'un visiteur : auteurs bloqués (dans les deux sens), comptes
 * privés non suivis, publications masquées, comptes en sourdine (sauf sur la
 * page de profil), publications de groupe en attente de validation.
 */
export async function filterPostsForViewer(posts, viewerAnyId, { profileView = false } = {}) {
  if (!Array.isArray(posts) || !posts.length) return posts;
  try {
    // En requête HTTP, seul le visiteur authentifié compte (le `userId` d'URL n'est pas vérifié).
    const authId = await authenticatedViewerId();
    const effectiveViewer = authId === undefined ? viewerAnyId : authId;
    const viewer = effectiveViewer ? await findStudent(effectiveViewer) : null;
    const viewerKeys = keysOf(viewer);
    const authorIds = [...new Set(posts.map((p) => p?.author_id).filter(Boolean).map(String))];
    const uuidIds = authorIds.filter((id) => /^[0-9a-f-]{36}$/i.test(id));
    const [byId, byUid] = await Promise.all([
      uuidIds.length ? db().from('students').select('id, uid, is_private').in('id', uuidIds) : { data: [] },
      db().from('students').select('id, uid, is_private').in('uid', authorIds),
    ]);
    const authorStudent = new Map();
    for (const s of [...(must(byId) || []), ...(must(byUid) || [])]) {
      for (const k of keysOf(s)) authorStudent.set(k, s);
    }

    let blocked = new Set(), hidden = new Set(), mutedPosts = new Set(), mutedMoments = new Set(), followed = new Set();
    if (viewer) {
      const vid = String(viewer.id);
      const [peers, hiddenRows, prefRows, followRows] = await Promise.all([
        blockedPeers(vid),
        db().from('member_hidden_posts').select('post_id').eq('member_id', vid),
        db().from('member_account_prefs').select('target_id, mute_posts, mute_moments').eq('member_id', vid),
        db().from('social_follows').select('following_id').in('follower_id', viewerKeys),
      ]);
      blocked = peers;
      hidden = new Set((must(hiddenRows) || []).map((r) => String(r.post_id)));
      for (const p of must(prefRows) || []) {
        if (p.mute_posts) mutedPosts.add(String(p.target_id));
        if (p.mute_moments) mutedMoments.add(String(p.target_id));
      }
      followed = new Set((must(followRows) || []).map((r) => String(r.following_id)));
    }

    return posts.filter((post) => {
      const author = authorStudent.get(String(post.author_id));
      const authorId = author ? String(author.id) : String(post.author_id);
      const isOwn = viewer && keysOf(author || { id: post.author_id }).some((k) => viewerKeys.includes(k));
      // Publication de groupe en attente de validation, ou masquée / retirée par la modération.
      if (post.approval_status && post.approval_status !== 'approved' && !isOwn) return false;
      const hiddenByModeration = ['hidden', 'removed'].includes(post.moderation_status) && (!post.hidden_until || new Date(post.hidden_until) > new Date());
      if (hiddenByModeration && !isOwn) return false;
      if (isOwn) return true;
      if (blocked.has(authorId)) return false;
      if (author?.is_private && !keysOf(author).some((k) => followed.has(k))) return false;
      if (!profileView) {
        if (hidden.has(String(post.id))) return false;
        if (post.media_type === 'moment' ? mutedMoments.has(authorId) : mutedPosts.has(authorId)) return false;
      }
      return true;
    });
  } catch {
    return posts; // le fil ne doit jamais tomber à cause d'un filtre
  }
}

/** Membres ayant activé les alertes de publication pour cet auteur. */
export async function postAlertSubscribers(authorAnyId) {
  const author = await findStudent(authorAnyId);
  if (!author) return [];
  const rows = mustOr(await db().from('member_account_prefs').select('member_id').eq('target_id', String(author.id)).eq('notify_posts', true), []) || [];
  return rows.map((r) => String(r.member_id));
}

export const touch = () => ({ updated_at: nowIso() });
