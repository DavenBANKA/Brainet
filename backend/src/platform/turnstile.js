/**
 * Cloudflare Turnstile : anti-robot sur l'inscription, la connexion et
 * « mot de passe oublié ».
 *
 * Le frontend place le widget Turnstile et envoie le jeton obtenu, au choix :
 *   - en-tête `CF-Turnstile-Response`,
 *   - ou champ `turnstileToken` (ou `cf-turnstile-response`) du corps JSON.
 *
 * TURNSTILE_SECRET_KEY : clé secrète du widget (absente = contrôle désactivé).
 * TURNSTILE_MODE :
 *   - `monitor` (défaut) : vérifie et journalise, mais laisse passer ;
 *     permet de brancher le frontend sans rien casser.
 *   - `enforce` : refuse la requête (403, code TURNSTILE_FAILED) sans jeton valide.
 *   - `off`     : aucun contrôle.
 */
import { logger } from './logger.js';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Routes protégées (méthode POST). */
export const TURNSTILE_ROUTES = new Set([
  '/api/auth/register',
  '/api/auth/login',
  '/api/auth/unified-login',
  '/api/auth/password/forgot',
  '/api/organization/register',
  '/api/organization/login',
  '/api/admin/auth/login',
  '/api/admin/auth/password/forgot',
]);

let verifier = defaultVerify;
/** Pour les tests. */
export function setTurnstileVerifier(fn) {
  verifier = fn || defaultVerify;
}

async function defaultVerify({ secret, token, ip }) {
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(VERIFY_URL, { method: 'POST', body, signal: ctrl.signal });
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

function tokenOf(req) {
  return String(
    req.headers['cf-turnstile-response'] ||
      req.body?.turnstileToken ||
      req.body?.['cf-turnstile-response'] ||
      ''
  ).trim();
}

export function turnstileGuard(req, res, next) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const mode = (process.env.TURNSTILE_MODE || 'monitor').toLowerCase();
  if (!secret || mode === 'off' || req.method !== 'POST' || !TURNSTILE_ROUTES.has(req.path)) return next();

  const token = tokenOf(req);
  const reject = (reason) => {
    logger.warn({ path: req.path, ip: req.ip, reason, mode }, '[turnstile] vérification échouée');
    if (mode === 'enforce') {
      return res.status(403).json({ error: 'Vérification anti-robot échouée. Rechargez la page et réessayez.', code: 'TURNSTILE_FAILED' });
    }
    return next();
  };

  if (!token) return reject('jeton absent');
  verifier({ secret, token, ip: req.ip })
    .then((r) => (r?.success ? next() : reject((r?.['error-codes'] || []).join(',') || 'refusé')))
    .catch((err) => {
      // Panne côté Cloudflare : on ne bloque pas les vrais utilisateurs.
      logger.warn({ err: err?.message, path: req.path }, '[turnstile] service injoignable — requête acceptée');
      next();
    });
}
