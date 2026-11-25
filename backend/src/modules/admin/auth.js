/**
 * Accès administrateur : connexion, code de vérification, récupération du mot de
 * passe, sessions révocables. Écrans Figma A002 → A012.
 *
 * Codes d'erreur stables renvoyés à la console (`code`) :
 *   ADMIN_LOGIN_INVALID, ADMIN_LOGIN_LOCKED, ACCOUNT_SUSPENDED, ACCOUNT_DISABLED,
 *   ACCOUNT_REVIEW, MFA_UNAVAILABLE, CODE_INVALID, CODE_EXPIRED, CODE_USED,
 *   CODE_LOCKED, CODE_RESEND_WAIT, RESET_LIMIT, MAIL_UNAVAILABLE, EMAIL_INVALID,
 *   RESET_INVALID, RESET_EXPIRED, RESET_USED, PASSWORD_POLICY, PASSWORD_MISMATCH,
 *   SESSION_EXPIRED, SESSION_CLOSED.
 */
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../../platform/config.js';
import { isMailConfigured, sendMail } from '../../platform/mailer.js';
import { ROLE_PERMISSIONS } from './roles.js';
import {
  CODE_MAX_ATTEMPTS, CODE_RESEND_DELAY_MS, CODE_TTL_MS, PASSWORD_RULES, RESET_TTL_MS,
  SESSION_REMEMBER_TTL_MS, SESSION_TTL_MS, forgetSession, loadActiveSession, loginLimiter,
  maskEmail, passwordMeetsPolicy, randomCode, randomToken, resetLimiter, sha256, store,
} from './security.js';

const STATUS_CODES = { suspended: 'ACCOUNT_SUSPENDED', disabled: 'ACCOUNT_DISABLED', review: 'ACCOUNT_REVIEW' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Inscrit les connexions au journal d'audit (sans jamais bloquer la connexion). */
const auditAuth = (adminId, action, result = 'success', metadata = {}) => {
  if (!adminId || typeof store.audit !== 'function') return Promise.resolve();
  return store.audit({ admin_id: adminId, action, target_type: 'admin', target_id: adminId, result, metadata }).catch(() => null);
};

const secret = () => config.auth.jwtSecret || process.env.JWT_SECRET;
const mfaRequired = (admin) => admin.mfa_enabled === true || process.env.ADMIN_MFA_REQUIRED === 'true';
const consoleUrl = () => (process.env.ADMIN_CONSOLE_URL || 'http://localhost:5173').replace(/\/$/, '');

function reply(res, status, code, error, extra = {}) {
  return res.status(status).json({ error, code, ...extra });
}

function signAdminToken(admin, sid, ttlMs, extra = {}) {
  return jwt.sign(
    { userId: admin.id, email: admin.email, role: admin.role || 'super_admin', admin: true, sid, ...extra },
    secret(),
    { expiresIn: Math.floor(ttlMs / 1000) },
  );
}

function publicAdmin(admin) {
  return { id: admin.id, email: admin.email, name: admin.name, role: admin.role || 'super_admin', rulesAcceptedAt: admin.rules_accepted_at || null };
}

async function openSession(req, admin, remember) {
  const ttl = remember ? SESSION_REMEMBER_TTL_MS : SESSION_TTL_MS;
  const sid = randomToken();
  await store.createSession({
    admin_id: admin.id,
    token_hash: sha256(sid),
    user_agent: String(req.headers['user-agent'] || '').slice(0, 300),
    ip_hash: sha256(req.ip || ''),
    expires_at: new Date(Date.now() + ttl).toISOString(),
    last_seen_at: new Date().toISOString(),
  });
  await store.updateAdmin(admin.id, { last_login_at: new Date().toISOString() });
  await auditAuth(admin.id, 'auth.login', 'success', { remember: Boolean(remember) });
  return { token: signAdminToken(admin, sid, ttl), admin: publicAdmin(admin), needsRules: !admin.rules_accepted_at, expiresInSeconds: Math.floor(ttl / 1000) };
}

async function sendCode(admin, code) {
  return sendMail({
    to: admin.email,
    subject: 'Votre code de sécurité Brainet Admin',
    text: `Votre code de sécurité : ${code}\n\nIl expire dans 10 minutes. Si vous n’êtes pas à l’origine de cette connexion, contactez un responsable.`,
  });
}

const wrap = (fn) => async (req, res, next) => {
  try { await fn(req, res); } catch (error) { next(error); }
};

/** Garde des routes admin : JWT valide + session active + compte actif (rôle relu en base). */
export async function requireAdminSession(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return reply(res, 401, 'SESSION_EXPIRED', 'Session requise');
  let claims;
  try {
    claims = jwt.verify(token, secret(), { algorithms: ['HS256'] });
  } catch {
    return reply(res, 401, 'SESSION_EXPIRED', 'Votre session a expiré');
  }
  if (!claims?.admin || !claims.sid) return reply(res, 401, 'SESSION_EXPIRED', 'Votre session a expiré');
  try {
    const session = await loadActiveSession(claims.sid);
    if (!session) return reply(res, 401, 'SESSION_CLOSED', 'Votre session est fermée');
    const status = session.admin.status || 'active';
    if (status !== 'active') return reply(res, 403, STATUS_CODES[status] || 'ACCOUNT_SUSPENDED', 'Accès administrateur indisponible');
    const role = session.admin.role || 'super_admin';
    if (!ROLE_PERMISSIONS[role]) return reply(res, 403, 'PERMISSION_DENIED', 'Accès réservé à l’administration');
    req.user = { userId: session.admin.id, email: session.admin.email, role, admin: true, sid: claims.sid, sessionId: session.sessionId, reauthAt: claims.reauthAt || 0 };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function createAdminAuthRouter() {
  const router = express.Router();

  router.post('/auth/login', wrap(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 320);
    const password = String(req.body?.password || '').slice(0, 500);
    const keys = [`email:${email}`, `ip:${req.ip}`];
    if (loginLimiter.blocked(keys)) {
      return reply(res, 429, 'ADMIN_LOGIN_LOCKED', 'Connexion temporairement bloquée après plusieurs tentatives.', { retryAfterSeconds: loginLimiter.retryAfterSeconds(keys) });
    }
    const admin = email && password ? await store.findAdminByEmail(email) : null;
    const ok = admin?.password_hash ? await bcrypt.compare(password, admin.password_hash) : false;
    if (!ok) {
      loginLimiter.hit(keys);
      if (admin) await auditAuth(admin.id, 'auth.login.failed', 'failed');
      return reply(res, 401, 'ADMIN_LOGIN_INVALID', 'Les informations saisies ne permettent pas de vous connecter.');
    }
    loginLimiter.reset([`email:${email}`]);
    const status = admin.status || 'active';
    if (status !== 'active') return reply(res, 403, STATUS_CODES[status] || 'ACCOUNT_SUSPENDED', 'Accès administrateur indisponible');
    const remember = req.body?.remember === true;
    if (mfaRequired(admin)) {
      if (!isMailConfigured()) return reply(res, 503, 'MFA_UNAVAILABLE', 'Le service de vérification est momentanément indisponible.');
      const code = randomCode();
      const now = Date.now();
      const challenge = await store.createChallenge({
        admin_id: admin.id,
        code_hash: sha256(code),
        remember,
        expires_at: new Date(now + CODE_TTL_MS).toISOString(),
        resend_after: new Date(now + CODE_RESEND_DELAY_MS).toISOString(),
      });
      if (!(await sendCode(admin, code))) return reply(res, 503, 'MFA_UNAVAILABLE', 'Le service de vérification est momentanément indisponible.');
      return res.json({ challenge: { id: challenge.id, method: 'email', destination: maskEmail(admin.email), resendInSeconds: CODE_RESEND_DELAY_MS / 1000 } });
    }
    return res.json(await openSession(req, admin, remember));
  }));

  router.post('/auth/verify', wrap(async (req, res) => {
    const challenge = await store.findChallenge(String(req.body?.challengeId || ''));
    const code = String(req.body?.code || '').replace(/\D/g, '');
    if (!challenge) return reply(res, 400, 'CODE_EXPIRED', 'Ce code a expiré');
    if (challenge.used_at) return reply(res, 409, 'CODE_USED', 'Ce code a déjà été utilisé');
    if ((challenge.attempts || 0) >= CODE_MAX_ATTEMPTS) return reply(res, 429, 'CODE_LOCKED', 'Vérification temporairement bloquée');
    if (new Date(challenge.expires_at).getTime() < Date.now()) return reply(res, 410, 'CODE_EXPIRED', 'Ce code a expiré');
    if (code.length !== 6 || sha256(code) !== challenge.code_hash) {
      const attempts = (challenge.attempts || 0) + 1;
      await store.updateChallenge(challenge.id, { attempts });
      if (attempts >= CODE_MAX_ATTEMPTS) return reply(res, 429, 'CODE_LOCKED', 'Vérification temporairement bloquée');
      return reply(res, 400, 'CODE_INVALID', 'Le code saisi n’est pas valide.', { attemptsLeft: CODE_MAX_ATTEMPTS - attempts });
    }
    await store.updateChallenge(challenge.id, { used_at: new Date().toISOString() });
    const admin = await store.findAdminById(challenge.admin_id);
    if (!admin || (admin.status || 'active') !== 'active') return reply(res, 403, STATUS_CODES[admin?.status] || 'ACCOUNT_SUSPENDED', 'Accès administrateur indisponible');
    return res.json(await openSession(req, admin, challenge.remember === true));
  }));

  router.post('/auth/verify/resend', wrap(async (req, res) => {
    const challenge = await store.findChallenge(String(req.body?.challengeId || ''));
    if (!challenge || challenge.used_at) return reply(res, 400, 'CODE_EXPIRED', 'Ce code a expiré');
    if ((challenge.attempts || 0) >= CODE_MAX_ATTEMPTS) return reply(res, 429, 'CODE_LOCKED', 'Vérification temporairement bloquée');
    const wait = new Date(challenge.resend_after).getTime() - Date.now();
    if (wait > 0) return reply(res, 429, 'CODE_RESEND_WAIT', 'Un nouveau code sera bientôt disponible.', { retryAfterSeconds: Math.ceil(wait / 1000) });
    const admin = await store.findAdminById(challenge.admin_id);
    if (!admin) return reply(res, 400, 'CODE_EXPIRED', 'Ce code a expiré');
    const code = randomCode();
    const now = Date.now();
    await store.updateChallenge(challenge.id, { code_hash: sha256(code), expires_at: new Date(now + CODE_TTL_MS).toISOString(), resend_after: new Date(now + CODE_RESEND_DELAY_MS).toISOString() });
    if (!(await sendCode(admin, code))) return reply(res, 503, 'MFA_UNAVAILABLE', 'Le service de vérification est momentanément indisponible.');
    return res.json({ resendInSeconds: CODE_RESEND_DELAY_MS / 1000, destination: maskEmail(admin.email) });
  }));

  router.post('/auth/password/forgot', wrap(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 320);
    if (!EMAIL_RE.test(email)) return reply(res, 400, 'EMAIL_INVALID', 'Saisissez une adresse e-mail valide.');
    const keys = [`reset:${email}`, `reset-ip:${req.ip}`];
    if (resetLimiter.blocked(keys)) return reply(res, 429, 'RESET_LIMIT', 'L’envoi est temporairement indisponible après plusieurs demandes.', { retryAfterSeconds: resetLimiter.retryAfterSeconds(keys) });
    if (!isMailConfigured()) return reply(res, 503, 'MAIL_UNAVAILABLE', 'Le lien n’a pas pu être envoyé. Réessayez.');
    resetLimiter.hit(keys);
    const admin = await store.findAdminByEmail(email);
    if (admin && (admin.status || 'active') === 'active') {
      const token = randomToken();
      await store.createReset({ admin_id: admin.id, token_hash: sha256(token), expires_at: new Date(Date.now() + RESET_TTL_MS).toISOString() });
      const sent = await sendMail({
        to: admin.email,
        subject: 'Réinitialisation de votre mot de passe Brainet Admin',
        text: `Pour choisir un nouveau mot de passe, ouvrez ce lien sécurisé (valable 30 minutes) :\n${consoleUrl()}/mot-de-passe?jeton=${token}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez ce message.`,
      });
      if (!sent) return reply(res, 503, 'MAIL_UNAVAILABLE', 'Le lien n’a pas pu être envoyé. Réessayez.');
    }
    // Même réponse que l'adresse existe ou non : aucune énumération des comptes.
    return res.status(202).json({ sent: true, destination: maskEmail(email) });
  }));

  async function resetState(token) {
    const reset = token ? await store.findReset(sha256(token)) : null;
    if (!reset) return { state: 'invalid' };
    if (reset.used_at) return { state: 'used', reset };
    if (new Date(reset.expires_at).getTime() < Date.now()) return { state: 'expired', reset };
    return { state: 'valid', reset };
  }

  router.get('/auth/password/reset/:token', wrap(async (req, res) => {
    const { state } = await resetState(req.params.token);
    return res.json({ state, rules: PASSWORD_RULES.map(({ id, label }) => ({ id, label })) });
  }));

  router.post('/auth/password/reset', wrap(async (req, res) => {
    const { state, reset } = await resetState(String(req.body?.token || ''));
    if (state === 'used') return reply(res, 409, 'RESET_USED', 'Ce lien a déjà été utilisé');
    if (state === 'expired') return reply(res, 410, 'RESET_EXPIRED', 'Ce lien a expiré');
    if (state !== 'valid') return reply(res, 400, 'RESET_INVALID', 'Ce lien n’est pas valide');
    const password = String(req.body?.password || '');
    if (!passwordMeetsPolicy(password)) return reply(res, 400, 'PASSWORD_POLICY', 'Ce mot de passe ne respecte pas les exigences de sécurité.');
    if (password !== String(req.body?.confirmation || '')) return reply(res, 400, 'PASSWORD_MISMATCH', 'Les mots de passe ne correspondent pas.');
    await store.updateAdmin(reset.admin_id, { password_hash: await bcrypt.hash(password, 12) });
    await store.useReset(reset.id);
    await store.revokeAdminSessions(reset.admin_id);
    return res.json({ updated: true });
  }));

  return router;
}

/** Routes protégées liées à la session (montées après `requireAdminSession`). */
export function registerSessionRoutes(router, { audit }) {
  router.post('/auth/reauthenticate', wrap(async (req, res) => {
    const password = String(req.body?.password || '').slice(0, 500);
    const admin = await store.findAdminById(req.user.userId);
    if (!admin || !(await bcrypt.compare(password, admin.password_hash || ''))) {
      return reply(res, 401, 'REAUTH_INVALID', 'Les informations saisies ne permettent pas de confirmer votre identité.');
    }
    const reauthAt = Date.now();
    return res.json({ token: signAdminToken(admin, req.user.sid, SESSION_TTL_MS, { reauthAt }), expiresInSeconds: 300 });
  }));

  router.post('/auth/logout', wrap(async (req, res) => {
    await store.revokeSession(req.user.sessionId);
    forgetSession(req.user.sid);
    await auditAuth(req.user.userId, 'auth.logout');
    return res.json({ closed: true });
  }));

  router.post('/me/rules/accept', wrap(async (req, res) => {
    const acceptedAt = new Date().toISOString();
    await store.updateAdmin(req.user.userId, { rules_accepted_at: acceptedAt });
    await audit({ adminId: req.user.userId, action: 'admin.rules.accept', targetType: 'admin', targetId: req.user.userId });
    return res.json({ rulesAcceptedAt: acceptedAt });
  }));

  router.get('/settings/sessions', wrap(async (req, res) => {
    const sessions = await store.listSessions(req.user.userId);
    return res.json({ sessions: sessions.map((s) => ({ ...s, current: s.id === req.user.sessionId })) });
  }));
}
