/**
 * Abonnements : blocages, réglage « Qui peut vous suivre », comptes privés
 * (demande à approuver au lieu d'un abonnement direct).
 */
import { db, httpError, must, nowIso } from './db.js';
import { findStudent, keysOf } from './context.js';
import { audienceAllows, getSettings, isBlockedEither } from './policy.js';

/**
 * Appelé avant un nouvel abonnement étudiant → étudiant.
 * Renvoie null si l'abonnement direct est autorisé, sinon le résultat à
 * renvoyer au client (demande créée ou annulée). Lève 403 si interdit.
 */
export async function gateNewFollow(followerAnyId, followingAnyId) {
  const [follower, target] = await Promise.all([findStudent(followerAnyId), findStudent(followingAnyId)]);
  if (!follower || !target) return null;
  const f = { id: String(follower.id), keys: keysOf(follower) };
  const t = { id: String(target.id), keys: keysOf(target) };
  if (await isBlockedEither(f.id, t.id)) throw httpError(403, 'Vous ne pouvez pas suivre ce compte.', 'BLOCKED');
  const { privacy } = await getSettings(t.id);
  if (!(await audienceAllows(t, f, privacy.follow))) throw httpError(403, 'Ce compte n’accepte pas de nouveaux abonnés de votre part.', 'PRIVACY_RESTRICTED');
  if (!target.is_private) return null;

  const pending = must(await db().from('social_follow_requests').select('id').eq('requester_id', f.id).eq('target_id', t.id).eq('status', 'pending').maybeSingle());
  if (pending) {
    // Deuxième clic sur « Demande envoyée » = annulation.
    must(await db().from('social_follow_requests').update({ status: 'cancelled', decided_at: nowIso() }).eq('id', pending.id).select('id'));
    return { followed: false, requested: false, status: 'cancelled' };
  }
  const request = must(await db().from('social_follow_requests').insert({ requester_id: f.id, target_id: t.id }).select('id').single());
  return { followed: false, requested: true, status: 'requested', requestId: request.id, target: t, follower };
}

/** Accepte une demande : crée l'abonnement avec les identifiants historiques. */
export async function acceptFollowRequest(request) {
  const [requester, target] = await Promise.all([findStudent(request.requester_id), findStudent(request.target_id)]);
  if (!requester || !target) throw httpError(404, 'Membre introuvable.');
  const exists = must(await db().from('social_follows').select('id').in('follower_id', keysOf(requester)).in('following_id', keysOf(target)).limit(1));
  if (!exists?.length) {
    must(await db().from('social_follows').insert({ follower_id: String(requester.id), follower_type: 'student', following_id: String(target.id), following_type: 'student' }).select('id'));
  }
  return must(await db().from('social_follow_requests').update({ status: 'accepted', decided_at: nowIso() }).eq('id', request.id).select('*').single());
}

/** Supprime tout abonnement entre deux membres, dans les deux sens. */
export async function removeFollowsBetween(a, b) {
  const aKeys = keysOf(a), bKeys = keysOf(b);
  await db().from('social_follows').delete().in('follower_id', aKeys).in('following_id', bKeys);
  await db().from('social_follows').delete().in('follower_id', bKeys).in('following_id', aKeys);
  await db().from('social_follow_requests').update({ status: 'cancelled', decided_at: nowIso() }).in('requester_id', [String(a.id), String(b.id)]).in('target_id', [String(a.id), String(b.id)]).eq('status', 'pending');
}
