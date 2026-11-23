/**
 * Accès base du module membre. En production : le client Supabase (service_role).
 * Les tests remplacent le client par une base PGlite via `setMemberDb`.
 */
import { supabase } from '../../config/supabase.js';

let client = supabase;

export const db = () => client;

/** Tests uniquement. */
export function setMemberDb(next) {
  client = next || supabase;
}

/** Erreur HTTP métier (le gestionnaire central renvoie `status` et `message`). */
export function httpError(status, message, code) {
  return Object.assign(new Error(message), { status, ...(code && { code }) });
}

/** Lève l'erreur Supabase si présente, sinon renvoie les données. */
export function must({ data, error }) {
  if (error) throw Object.assign(new Error(error.message || 'Erreur base de données'), { status: 500, dbCode: error.code });
  return data;
}

/** Erreur « table ou colonne absente » : migration membre pas encore appliquée. */
const MISSING = new Set(['42P01', '42703', 'PGRST204', 'PGRST205']);
export const isMissingSchema = (error) => Boolean(error && (MISSING.has(error.code) || MISSING.has(error.dbCode)));

/** Comme must(), mais renvoie `fallback` si le schéma membre n'est pas encore en place. */
export function mustOr({ data, error }, fallback) {
  if (isMissingSchema(error)) return fallback;
  return must({ data, error });
}

/** Enveloppe un handler async : erreurs → middleware d'erreurs Express. */
export const handler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res))
    .then((body) => {
      if (res.headersSent) return;
      if (body === undefined) return res.status(204).end();
      res.json(body);
    })
    .catch(next);
};

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v) => UUID_RE.test(String(v || ''));

export const nowIso = () => new Date().toISOString();
