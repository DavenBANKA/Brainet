/**
 * Contexte de requête : permet aux règles de confidentialité de connaître le
 * visiteur AUTHENTIFIÉ, même dans les lectures publiques où le client passe
 * un `userId` en paramètre (valeur non vérifiée, donc jamais utilisée pour
 * ouvrir l'accès à un compte privé).
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { optionalAuth } from '../../middleware/auth.js';

const store = new AsyncLocalStorage();

export function memberRequestContext(req, _res, next) {
  store.run({ req }, next);
}

/**
 * Identifiant du visiteur authentifié de la requête en cours.
 * - undefined : hors requête HTTP (appel interne) → l'appelant décide ;
 * - null : requête anonyme (ou token invalide).
 */
export async function authenticatedViewerId() {
  const ctx = store.getStore();
  if (!ctx) return undefined;
  const { req } = ctx;
  if (req.user === undefined && req.headers?.authorization && !ctx.resolved) {
    ctx.resolved = true;
    await new Promise((resolve) => optionalAuth(req, {}, resolve));
  }
  if (!req.user || (req.user.role && req.user.role !== 'student')) return null;
  return req.user.userId ?? req.user.studentId ?? null;
}
