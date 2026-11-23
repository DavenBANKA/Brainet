/**
 * /api/auth — compléments membre : mot de passe oublié, réinitialisation,
 * déconnexion (révocation de la session côté serveur).
 */
import express from 'express';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { authenticateToken } from '../../middleware/auth.js';
import { db, handler, httpError, must, nowIso } from './db.js';
import { revokeSessions, forgetSession } from './sessions.js';
import { sendMail, isMailConfigured } from '../../platform/mailer.js';

const router = express.Router();
const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const RESET_TTL_MS = 60 * 60 * 1000;
export const MIN_PASSWORD = 8;

// Limite simple anti-abus : 5 demandes par adresse et par heure (mémoire du processus).
const attempts = new Map();
function throttle(key) {
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < 3600e3);
  if (list.length >= 5) return false;
  list.push(now);
  attempts.set(key, list);
  return true;
}

async function validReset(token) {
  if (String(token || '').length < 20) return null;
  const row = must(await db().from('member_password_resets').select('*').eq('token_hash', sha256(token)).maybeSingle());
  if (!row || row.used_at || new Date(row.expires_at) < new Date()) return null;
  return row;
}

router.post('/password/forgot', handler(async (req) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw httpError(400, 'Adresse e-mail invalide.');
  if (!isMailConfigured()) throw httpError(503, 'L’envoi d’e-mails est momentanément indisponible.');
  // Réponse identique que le compte existe ou non (pas de divulgation).
  const answer = { sent: true, message: 'Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.' };
  if (!throttle(email)) return answer;
  const student = must(await db().from('students').select('id, email, password_hash').eq('email', email).maybeSingle());
  if (!student) return answer;
  const token = crypto.randomBytes(32).toString('base64url');
  must(await db().from('member_password_resets').insert({ member_id: String(student.id), token_hash: sha256(token), expires_at: new Date(Date.now() + RESET_TTL_MS).toISOString() }).select('id'));
  const site = (process.env.PUBLIC_SITE_URL || '').replace(/\/$/, '');
  await sendMail({
    to: student.email,
    subject: 'Réinitialisez votre mot de passe Brainet',
    text: `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${site}/reset-password?token=${token}\n\nSi vous n’avez rien demandé, ignorez ce message : votre mot de passe reste inchangé.`,
  });
  return answer;
}));

router.get('/password/reset/:token', handler(async (req) => ({ valid: Boolean(await validReset(req.params.token)) })));

router.post('/password/reset', handler(async (req) => {
  const password = String(req.body?.password || '');
  if (password.length < MIN_PASSWORD) throw httpError(400, `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`);
  const reset = await validReset(req.body?.token);
  if (!reset) throw httpError(410, 'Ce lien a expiré ou a déjà été utilisé. Faites une nouvelle demande.');
  const hash = await bcrypt.hash(password, 10);
  must(await db().from('students').update({ password_hash: hash }).eq('id', reset.member_id).select('id'));
  must(await db().from('member_password_resets').update({ used_at: nowIso() }).eq('member_id', reset.member_id).is('used_at', null).select('id'));
  // Par sécurité, tous les appareils sont déconnectés.
  await revokeSessions(reset.member_id, { reason: 'password_reset' });
  return { reset: true };
}));

/** Déconnexion : révoque la session du token utilisé (les autres appareils restent connectés). */
router.post('/logout', authenticateToken, handler(async (req) => {
  if (req.user?.sid && req.user.role === 'student' && !req.user.admin) {
    await db().from('member_sessions').update({ revoked_at: nowIso(), revoked_reason: 'logout' }).eq('id', req.user.sid).is('revoked_at', null);
    forgetSession(req.user.sid);
  }
  return { loggedOut: true };
}));

export default router;
