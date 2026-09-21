/**
 * Garde-fous d'identité (platform).
 *
 * Le core-api utilise la clé Supabase `service_role`, qui contourne la RLS :
 * l'autorisation DOIT donc être appliquée dans le code. Ces utilitaires
 * garantissent qu'un appelant authentifié n'agit que pour son propre compte.
 *
 * Subtilité : un étudiant Firebase est authentifié par son `uid` Firebase,
 * tandis que le client envoie souvent son `id` Supabase dans le corps de la
 * requête. `resolveCallerIds` réconcilie les deux via la table `students`.
 */
import { supabase } from './db.js';
import { authenticateToken } from '../middleware/auth.js';

/**
 * Renvoie l'ensemble des identifiants qui représentent légitimement l'appelant
 * (son `userId`/`studentId` de token + ses `id`/`uid` Supabase pour un étudiant).
 * @returns {Promise<Set<string>>}
 */
export async function resolveCallerIds(req) {
  const ids = new Set();
  const primary = req.user?.userId != null ? String(req.user.userId) : null;
  if (primary) ids.add(primary);
  if (req.user?.studentId != null) ids.add(String(req.user.studentId));

  // Une organisation est identifiée directement par l'id de son token.
  if (req.user?.role === 'organization') return ids;

  // Étudiant : réconcilier id <-> uid.
  if (primary) {
    try {
      const { data } = await supabase
        .from('students')
        .select('id, uid')
        .or(`id.eq.${primary},uid.eq.${primary}`)
        .maybeSingle();
      if (data?.id) ids.add(String(data.id));
      if (data?.uid) ids.add(String(data.uid));
    } catch {
      /* en cas d'échec DB, on s'en tient aux ids du token */
    }
  }
  return ids;
}

/**
 * Vérifie que `claimedId` (fourni par le client) correspond bien à l'appelant
 * authentifié. Lève une erreur 403 sinon. Ne fait rien si aucun id n'est
 * réclamé (le handler utilisera alors l'identité du token).
 */
export async function assertSelf(req, claimedId) {
  if (claimedId == null || claimedId === '') return;
  const ids = await resolveCallerIds(req);
  if (!ids.has(String(claimedId))) {
    const err = new Error("Action non autorisée : l'identifiant fourni ne correspond pas au compte connecté.");
    err.status = 403;
    throw err;
  }
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Middleware de routeur : exige un token valide sur toute méthode qui modifie
 * l'état (POST/PUT/PATCH/DELETE), tout en laissant les lectures (GET/HEAD)
 * publiques. À monter en tête d'un routeur : `router.use(protectMutations)`.
 */
export function protectMutations(req, res, next) {
  if (!MUTATING_METHODS.has(req.method)) return next();
  return authenticateToken(req, res, next);
}
