/**
 * Groupes privés et communautés : rôles et droits.
 * Propriétaire = organization_groups.creator_id / created_by OU rôle « owner ».
 */
import { db, httpError, isUuid, must, mustOr } from './db.js';
import { findStudent, keysOf } from './context.js';

export const ROLE_RANK = { member: 1, moderator: 2, owner: 3 };

export async function loadGroup(groupId) {
  if (!isUuid(groupId)) throw httpError(404, 'Groupe introuvable.');
  const group = must(await db().from('organization_groups').select('*').eq('id', groupId).maybeSingle());
  if (!group) throw httpError(404, 'Groupe introuvable.');
  return group;
}

const creatorKeys = (g) => [g.creator_id, g.created_by].filter(Boolean).map(String);

/** Rôle effectif d'un membre ({ id, keys }) dans le groupe, ou null. */
export async function roleIn(group, member) {
  if (!member) return { role: null, status: null };
  let row = mustOr(await db().from('student_groups').select('status, role').eq('group_id', group.id).eq('student_id', member.id).maybeSingle(), undefined);
  if (row === undefined) row = must(await db().from('student_groups').select('status').eq('group_id', group.id).eq('student_id', member.id).maybeSingle());
  const isCreator = creatorKeys(group).some((k) => member.keys.includes(k));
  if (isCreator) return { role: 'owner', status: 'active' };
  if (!row) return { role: null, status: null };
  if (row.status !== 'active') return { role: null, status: row.status };
  return { role: row.role || 'member', status: 'active' };
}

/** Exige au moins `min` (member | moderator | owner). Renvoie { group, role }. */
export async function requireRole(groupId, member, min) {
  const group = await loadGroup(groupId);
  const { role } = await roleIn(group, member);
  if (!role || ROLE_RANK[role] < ROLE_RANK[min]) {
    throw httpError(403, min === 'owner' ? 'Réservé au propriétaire du groupe.' : min === 'moderator' ? 'Réservé aux responsables du groupe.' : 'Réservé aux membres du groupe.');
  }
  return { group, role };
}

/**
 * Statut d'une nouvelle publication dans un groupe : « pending » si le groupe
 * exige une validation et que l'auteur n'en est pas responsable.
 * Refuse la publication dans un groupe archivé.
 */
export async function groupPostStatus(groupId, authorAnyId) {
  if (!groupId || !isUuid(groupId)) return 'published';
  const group = must(await db().from('organization_groups').select('*').eq('id', groupId).maybeSingle());
  if (!group) return 'published';
  if (group.archived_at) throw httpError(409, 'Ce groupe est archivé : il n’accepte plus de publications.');
  if (!group.post_approval) return 'published';
  const author = await findStudent(authorAnyId);
  if (!author) return 'published';
  const { role } = await roleIn(group, { id: String(author.id), keys: keysOf(author) });
  return role && ROLE_RANK[role] >= ROLE_RANK.moderator ? 'published' : 'pending';
}
