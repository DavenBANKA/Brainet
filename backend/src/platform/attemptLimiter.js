/**
 * Limites de tentatives sur les routes sensibles (connexion, inscription,
 * liens de vérification…), en complément de Cloudflare.
 *
 * Fenêtre glissante en mémoire, par IP et, pour la connexion, par adresse
 * e-mail : un attaquant qui change d'IP reste limité sur le compte visé.
 * Seuls les ÉCHECS comptent (réponse 400/401/403/404) ; une connexion réussie
 * remet le compteur du compte à zéro.
 */
const buckets = new Map();
const MAX_KEYS = 50_000;

function hit(key, windowMs) {
  const now = Date.now();
  const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  buckets.set(key, list);
  if (buckets.size > MAX_KEYS) buckets.delete(buckets.keys().next().value);
}
function count(key, windowMs) {
  const now = Date.now();
  const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length) buckets.set(key, list); else buckets.delete(key);
  return list;
}

/** Règles : [méthode+chemin] → limites. */
const RULES = {
  'POST /api/auth/login': { windowMs: 15 * 60e3, perIp: 30, perAccount: 8 },
  'POST /api/auth/unified-login': { windowMs: 15 * 60e3, perIp: 30, perAccount: 8 },
  'POST /api/auth/validate-code': { windowMs: 15 * 60e3, perIp: 20 },
  'POST /api/organization/login': { windowMs: 15 * 60e3, perIp: 30, perAccount: 8 },
  'POST /api/auth/firebase': { windowMs: 15 * 60e3, perIp: 40 },
  'POST /api/auth/google': { windowMs: 15 * 60e3, perIp: 40 },
  'POST /api/auth/firebase/legacy': { windowMs: 15 * 60e3, perIp: 30, perAccount: 8 },
  'POST /api/auth/firebase/prepare-reset': { windowMs: 60 * 60e3, perIp: 15, perAccount: 5, countAll: true },
  'POST /api/auth/register': { windowMs: 60 * 60e3, perIp: 15, countAll: true },
  'POST /api/organization/register': { windowMs: 60 * 60e3, perIp: 10, countAll: true },
  'POST /api/auth/password/reset': { windowMs: 15 * 60e3, perIp: 20 },
  'POST /api/auth/email/verify': { windowMs: 15 * 60e3, perIp: 20 },
  'POST /api/consents': { windowMs: 60 * 60e3, perIp: 60, countAll: true },
};

const accountOf = (req) => String(req.body?.email || '').trim().toLowerCase() || null;

export function attemptLimiter(req, res, next) {
  const rule = RULES[`${req.method} ${req.path}`];
  if (!rule) return next();
  const ipKey = `${req.path}|ip|${req.ip}`;
  const account = rule.perAccount ? accountOf(req) : null;
  const accKey = account ? `${req.path}|acc|${account}` : null;

  const ipList = count(ipKey, rule.windowMs);
  const accList = accKey ? count(accKey, rule.windowMs) : [];
  const blocked = ipList.length >= rule.perIp || (accKey && accList.length >= rule.perAccount);
  if (blocked) {
    const oldest = Math.min(...(accKey && accList.length >= rule.perAccount ? accList : ipList));
    const retry = Math.max(1, Math.ceil((oldest + rule.windowMs - Date.now()) / 1000));
    res.set('Retry-After', String(retry));
    return res.status(429).json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.', code: 'TOO_MANY_ATTEMPTS', retryAfterSeconds: retry });
  }

  res.on('finish', () => {
    const failed = [400, 401, 403, 404].includes(res.statusCode);
    if (rule.countAll || failed) {
      hit(ipKey, rule.windowMs);
      if (accKey && failed) hit(accKey, rule.windowMs);
    }
    if (accKey && res.statusCode < 300) buckets.delete(accKey);
  });
  next();
}

/** Pour les tests. */
export function resetAttemptLimiter() {
  buckets.clear();
}
