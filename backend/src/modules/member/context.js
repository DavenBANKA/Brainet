/**
 * Identité du membre connecté.
 *
 * Un étudiant peut être authentifié par son `students.id` (JWT interne) ou par
 * son `uid` Firebase. Les nouvelles tables utilisent toujours `students.id`.
 * Les anciennes tables (posts, abonnements…) contiennent l'un ou l'autre :
 * `keys` regroupe donc les deux.
 */
import { authenticateToken } from '../../middleware/auth.js';
import { db, httpError, isMissingSchema, isUuid, must } from './db.js';

const STUDENT_FIELDS = 'id, uid, email, first_name, last_name, avatar_url, settings, is_private, status';

/** Trouve un étudiant par `id` ou `uid`. */
export async function findStudent(anyId) {
  const raw = String(anyId ?? '').trim();
  if (!raw) return null;
  const run = (fields) => {
    const query = db().from('students').select(fields);
    return (isUuid(raw) ? query.or(`id.eq.${raw},uid.eq.${raw}`) : query.eq('uid', raw)).limit(2);
  };
  let result = await run(STUDENT_FIELDS);
  // Migration membre pas encore appliquée (colonne is_private absente) : on continue sans.
  if (isMissingSchema(result.error)) result = await run(STUDENT_FIELDS.replace(', is_private', ''));
  const rows = must(result);
  return rows?.[0] || null;
}

export const keysOf = (student) => [...new Set([student?.id, student?.uid].filter(Boolean).map(String))];

/** Résout le membre ciblé par un identifiant d'URL (id, uid). 404 sinon. */
export async function requireTarget(anyId) {
  const student = await findStudent(anyId);
  if (!student) throw httpError(404, 'Membre introuvable.');
  return { id: String(student.id), keys: keysOf(student), student };
}

/** Pose `req.member = { id, keys, student }` pour un étudiant authentifié. */
export async function loadMember(req, _res, next) {
  try {
    if (req.user?.role && req.user.role !== 'student') throw httpError(403, 'Réservé aux membres.');
    const student = await findStudent(req.user?.userId ?? req.user?.studentId);
    if (!student) throw httpError(404, 'Compte membre introuvable.');
    req.member = { id: String(student.id), keys: keysOf(student), student };
    next();
  } catch (err) {
    next(err);
  }
}

/** authenticateToken + loadMember. */
export const requireMember = [authenticateToken, loadMember];
