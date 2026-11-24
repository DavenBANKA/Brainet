/**
 * Journal de sécurité (table security_events, conservé 90 jours).
 *
 * Enregistre automatiquement, à la fin de la requête, les actions sensibles :
 * connexions (réussies ou non), inscriptions, mots de passe, adresse e-mail,
 * moyens de connexion, sessions, suppression de compte. L'admin a déjà son
 * propre journal (admin_audit_log).
 *
 * Alerte : au-delà de SECURITY_ALERT_FAILED_LOGINS échecs de connexion en
 * 10 minutes (défaut 50), un e-mail part vers SECURITY_ALERT_EMAIL (ou
 * SUPPORT_EMAIL), au plus une fois par heure.
 */
import { supabase } from './db.js';
import { logger } from './logger.js';

const RULES = [
  ['POST', /^\/api\/auth\/(login|unified-login)$/, 'member.login'],
  ['POST', /^\/api\/auth\/(firebase|google)$/, 'member.login.provider'],
  ['POST', /^\/api\/organization\/login$/, 'organization.login'],
  ['POST', /^\/api\/admin\/auth\/(login|verify)$/, 'admin.login'],
  ['POST', /^\/api\/auth\/register$/, 'member.register'],
  ['POST', /^\/api\/organization\/register$/, 'organization.register'],
  ['POST', /^\/api\/auth\/password\/(forgot|reset)$/, 'member.password.reset'],
  ['POST', /^\/api\/admin\/auth\/password\/(forgot|reset)$/, 'admin.password.reset'],
  ['POST', /^\/api\/auth\/change-password$/, 'member.password.change'],
  ['POST', /^\/api\/me\/email(\/confirm)?$/, 'member.email.change'],
  ['POST', /^\/api\/me\/identities$/, 'member.identity.link'],
  ['DELETE', /^\/api\/me\/identities\/[^/]+$/, 'member.identity.unlink'],
  ['DELETE', /^\/api\/me\/sessions\/[^/]+$/, 'member.session.revoke'],
  ['POST', /^\/api\/me\/sessions\/revoke-others$/, 'member.session.revoke_others'],
  ['POST', /^\/api\/me\/account\/deletion$/, 'member.account.deletion_requested'],
  ['DELETE', /^\/api\/me\/account\/deletion$/, 'member.account.deletion_cancelled'],
  ['DELETE', /^\/api\/students\/[^/]+\/account$/, 'member.account.deleted'],
];

const LOGIN_EVENTS = new Set(['member.login', 'member.login.provider', 'organization.login', 'admin.login']);
const failures = [];
let lastAlertAt = 0;
let mailer = null;

async function maybeAlert() {
  const now = Date.now();
  while (failures.length && now - failures[0] > 10 * 60e3) failures.shift();
  const threshold = Number(process.env.SECURITY_ALERT_FAILED_LOGINS || 50);
  if (failures.length < threshold || now - lastAlertAt < 60 * 60e3) return;
  lastAlertAt = now;
  const to = process.env.SECURITY_ALERT_EMAIL || process.env.SUPPORT_EMAIL;
  logger.warn({ failures: failures.length }, '[sécurité] pic de connexions échouées');
  if (!to) return;
  try {
    mailer ||= await import('./mailer.js');
    await mailer.sendMail({
      to,
      subject: `Brainet — alerte sécurité : ${failures.length} connexions échouées en 10 min`,
      text: `${failures.length} tentatives de connexion ont échoué ces 10 dernières minutes sur l'API Brainet.\n\nCela peut indiquer une attaque par essais de mots de passe. Les limites de tentatives et Cloudflare bloquent déjà les abus ; consultez la table security_events et le tableau de bord Cloudflare (Security → Events) pour voir les adresses en cause.`,
      tag: 'security-alert',
    });
  } catch (err) {
    logger.warn({ err: err?.message }, '[sécurité] alerte non envoyée');
  }
}

export function securityLog(req, res, next) {
  const rule = RULES.find(([m, re]) => m === req.method && re.test(req.path));
  if (!rule) return next();
  const type = rule[2];
  res.on('finish', () => {
    const success = res.statusCode < 400;
    if (LOGIN_EVENTS.has(type) && !success && res.statusCode !== 429) {
      failures.push(Date.now());
      maybeAlert();
    }
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 200) || null;
    const row = {
      event_type: type,
      success,
      status_code: res.statusCode,
      member_id: req.member?.id || req.user?.studentId || req.user?.userId || null,
      email,
      ip: req.ip || null,
      user_agent: String(req.headers['user-agent'] || '').slice(0, 300) || null,
      country: req.headers['cf-ipcountry'] || null,
    };
    try {
      Promise.resolve(supabase.from('security_events').insert(row))
        .then((r) => r?.error && logger.debug({ err: r.error.message }, '[sécurité] journal non écrit'))
        .catch(() => {});
    } catch {
      /* journal indisponible : ne jamais casser la requête */
    }
  });
  next();
}

/** Supprime les événements de plus de SECURITY_LOG_RETENTION_DAYS jours (défaut 90). */
export async function purgeSecurityEvents() {
  const days = Number(process.env.SECURITY_LOG_RETENTION_DAYS || 90);
  const cutoff = new Date(Date.now() - days * 86400e3).toISOString();
  const { error, count } = await supabase.from('security_events').delete({ count: 'exact' }).lt('created_at', cutoff);
  if (error) throw error;
  return count || 0;
}
