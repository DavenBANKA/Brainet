/**
 * Suppression définitive d'un compte membre et tâches de maintenance
 * (suppressions programmées arrivées à échéance, badges expirés).
 */
import { db, isUuid, must, nowIso } from './db.js';
import { keysOf } from './context.js';

/** Efface toutes les données d'un membre (ids ET uid, selon l'historique des tables). */
export async function purgeStudent(student) {
  const keys = keysOf(student);
  const id = String(student.id);
  const del = (table, col, values = keys) => db().from(table).delete().in(col, values);
  await Promise.all([
    del('student_notifications', 'student_id'),
    del('user_favorites', 'user_id'),
    del('social_likes', 'user_id'),
    del('social_comments', 'author_id'),
    del('conversation_participants', 'user_id'),
    del('direct_messages', 'sender_id'),
    del('social_follows', 'follower_id'),
    del('social_follows', 'following_id'),
    del('member_settings', 'member_id', [id]),
    del('member_sessions', 'member_id', [id]),
    del('member_password_resets', 'member_id', [id]),
    del('member_email_changes', 'member_id', [id]),
    del('member_blocks', 'member_id', [id]),
    del('member_blocks', 'blocked_id', [id]),
    del('member_account_prefs', 'member_id', [id]),
    del('member_account_prefs', 'target_id', [id]),
    del('member_mutes', 'member_id', [id]),
    del('member_hidden_posts', 'member_id', [id]),
    del('member_drafts', 'member_id', [id]),
    del('social_follow_requests', 'requester_id', [id]),
    del('social_follow_requests', 'target_id', [id]),
    del('student_groups', 'student_id', [id]),
  ]);
  await db().from('social_posts').update({ deleted_at: nowIso() }).in('author_id', keys).is('deleted_at', null);
  await db().from('badge_subscriptions').update({ status: 'cancelled', auto_renew: false, updated_at: nowIso() }).in('member_id', keys).in('status', ['pending', 'active', 'past_due']);
  must(await db().from('students').delete().eq('id', id).select('id'));
}

/** Supprime les comptes dont le délai de grâce est écoulé. */
export async function purgeDueDeletions(now = new Date()) {
  const due = must(await db().from('students').select('id, uid, email').lte('deletion_scheduled_for', now.toISOString()).limit(200)) || [];
  for (const s of due) await purgeStudent(s);
  return due.length;
}

/** Passe en « expired » les badges arrivés à échéance et retire le statut premium. */
export async function expireBadges(now = new Date()) {
  const ended = must(await db().from('badge_subscriptions').update({ status: 'expired', updated_at: nowIso() }).eq('status', 'active').lte('ends_at', now.toISOString()).select('member_id')) || [];
  for (const { member_id: memberId } of ended) {
    const stillActive = must(await db().from('badge_subscriptions').select('id').eq('member_id', memberId).eq('status', 'active').limit(1));
    if (!stillActive?.length) await db().from('students').update({ is_premium: false }).eq(isUuid(memberId) ? 'id' : 'uid', memberId);
  }
  return ended.length;
}
