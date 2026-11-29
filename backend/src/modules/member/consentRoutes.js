/**
 * /api/consents — preuve des choix de cookies (sans compte requis).
 * Conserve : identifiant de consentement aléatoire, choix par catégorie, version,
 * méthode (tout accepter / tout refuser / personnalisé / continuer sans accepter),
 * page, signal GPC, empreintes (sel serveur) de l'IP et du navigateur, et le membre s'il est connecté.
 */
import express from 'express';
import crypto from 'node:crypto';
import { supabase } from '../../config/supabase.js';
import { optionalAuth } from '../../middleware/auth.js';
import { logger } from '../../platform/logger.js';

const router = express.Router();
const METHODS = new Set(['accept_all', 'reject_all', 'custom', 'dismiss']);
const CATEGORIES = ['necessary', 'preferences', 'analytics'];
const salt = () => process.env.CONSENT_HASH_SALT || process.env.JWT_SECRET || 'brainet-consent';
const digest = (v) => (v ? crypto.createHash('sha256').update(`${salt()}:${v}`).digest('hex').slice(0, 32) : null);

router.post('/', optionalAuth, async (req, res) => {
  const b = req.body || {};
  const consentId = String(b.consentId || '').trim();
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(consentId)) return res.status(400).json({ error: 'Identifiant de consentement invalide.' });
  const method = METHODS.has(b.method) ? b.method : 'custom';
  const raw = b.choices && typeof b.choices === 'object' ? b.choices : {};
  const choices = Object.fromEntries(CATEGORIES.map((c) => [c, c === 'necessary' ? true : raw[c] === true]));
  const row = {
    consent_id: consentId,
    member_id: req.user?.userId ? String(req.user.userId) : null,
    version: Math.max(1, Math.min(1000, Number.parseInt(b.version, 10) || 1)),
    choices,
    method,
    page: typeof b.page === 'string' ? b.page.slice(0, 120) : null,
    gpc: b.gpc === true,
    ip_hash: digest(req.ip),
    ua_hash: digest(String(req.headers['user-agent'] || '').slice(0, 400)),
  };
  const { error } = await supabase.from('cookie_consents').insert(row);
  if (error) {
    logger.warn({ err: error.message }, '[consents] preuve non enregistrée');
    return res.status(503).json({ error: 'Preuve momentanément indisponible.' });
  }
  return res.status(201).json({ recorded: true });
});

/** Purge des preuves au-delà de 13 mois (appelée par le worker de maintenance). */
export async function purgeCookieConsents() {
  const months = Number(process.env.CONSENT_RETENTION_MONTHS || 13);
  const cutoff = new Date(Date.now() - months * 30.44 * 86400e3).toISOString();
  const { error, count } = await supabase.from('cookie_consents').delete({ count: 'exact' }).lt('created_at', cutoff);
  if (error) throw error;
  return count || 0;
}

export default router;
