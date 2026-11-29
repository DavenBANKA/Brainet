/**
 * Sécurité des accès administrateur : sessions révocables, limites de tentatives,
 * codes de vérification à usage unique et liens de récupération du mot de passe.
 *
 * Toutes les valeurs secrètes (identifiant de session, code, jeton de lien) sont
 * stockées sous forme d'empreinte SHA-256 : la base ne contient jamais la valeur.
 * Le stockage passe par `store` (Supabase par défaut) pour rester testable.
 */
import { publish } from '../../platform/realtime.js';
import crypto from 'node:crypto';
import { supabase } from '../../config/supabase.js';

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // session standard : 12 h
export const SESSION_REMEMBER_TTL_MS = 7 * 24 * 60 * 60 * 1000; // « Rester connecté » : 7 jours
export const CODE_TTL_MS = 10 * 60 * 1000;
export const CODE_RESEND_DELAY_MS = 45 * 1000;
export const CODE_MAX_ATTEMPTS = 5;
export const RESET_TTL_MS = 30 * 60 * 1000;

export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('base64url');
export const randomCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

export function maskEmail(email = '') {
  const [local, domain] = String(email).split('@');
  if (!domain) return '';
  return `${local.slice(0, 1)}•••@${domain}`;
}

/* ------------------------------------------------------------------ */
/* Limiteur de tentatives (fenêtre glissante, en mémoire par instance) */
/* ------------------------------------------------------------------ */
export function createLimiter({ max, windowMs }) {
  const hits = new Map();
  const prune = (key, now) => {
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length) hits.set(key, list);
    else hits.delete(key);
    return list;
  };
  return {
    blocked(keys, now = Date.now()) {
      return keys.some((key) => prune(key, now).length >= max);
    },
    retryAfterSeconds(keys, now = Date.now()) {
      const oldest = keys.flatMap((key) => prune(key, now)).sort((a, b) => a - b)[0];
      return oldest ? Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) : 0;
    },
    hit(keys, now = Date.now()) {
      for (const key of keys) hits.set(key, [...prune(key, now), now]);
    },
    reset(keys) {
      for (const key of keys) hits.delete(key);
    },
    clear() {
      hits.clear();
    },
  };
}

export const loginLimiter = createLimiter({ max: 5, windowMs: 15 * 60 * 1000 });
export const resetLimiter = createLimiter({ max: 3, windowMs: 60 * 60 * 1000 });

/* ------------------------------------------------------------------ */
/* Stockage                                                            */
/* ------------------------------------------------------------------ */
function fail(error) {
  if (error) throw error;
}

const supabaseStore = {
  async audit(entry) {
    const { error } = await supabase.from('admin_audit_log').insert(entry);
    if (error) throw error;
    publish({ type: 'admin:activity', audience: 'admins', data: { action: entry.action, actor: entry.admin_id || entry.actor_id || null, at: new Date().toISOString() } });
  },
  async findAdminByEmail(email) {
    const { data, error } = await supabase.from('super_admins').select('*').eq('email', email).maybeSingle();
    fail(error);
    return data;
  },
  async findAdminById(id) {
    const { data, error } = await supabase.from('super_admins').select('*').eq('id', id).maybeSingle();
    fail(error);
    return data;
  },
  async updateAdmin(id, values) {
    const { error } = await supabase.from('super_admins').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id);
    fail(error);
  },
  async createSession(row) {
    const { data, error } = await supabase.from('admin_sessions').insert(row).select('id').single();
    fail(error);
    return data;
  },
  async findSession(tokenHash) {
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('id,admin_id,expires_at,revoked_at,last_seen_at,super_admins(id,email,name,role,status)')
      .eq('token_hash', tokenHash)
      .maybeSingle();
    fail(error);
    if (!data) return null;
    return { ...data, admin: data.super_admins || null };
  },
  async touchSession(id) {
    await supabase.from('admin_sessions').update({ last_seen_at: new Date().toISOString() }).eq('id', id);
  },
  async revokeSession(id) {
    const { error } = await supabase.from('admin_sessions').update({ revoked_at: new Date().toISOString() }).eq('id', id).is('revoked_at', null);
    fail(error);
  },
  async revokeAdminSessions(adminId, exceptId = null) {
    let query = supabase.from('admin_sessions').update({ revoked_at: new Date().toISOString() }).eq('admin_id', adminId).is('revoked_at', null);
    if (exceptId) query = query.neq('id', exceptId);
    const { error } = await query;
    fail(error);
  },
  async listSessions(adminId) {
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('id,created_at,last_seen_at,expires_at,revoked_at,user_agent')
      .eq('admin_id', adminId)
      .order('created_at', { ascending: false })
      .limit(50);
    fail(error);
    return data || [];
  },
  async createChallenge(row) {
    const { data, error } = await supabase.from('admin_login_challenges').insert(row).select('id').single();
    fail(error);
    return data;
  },
  async findChallenge(id) {
    const { data, error } = await supabase.from('admin_login_challenges').select('*').eq('id', id).maybeSingle();
    fail(error);
    return data;
  },
  async updateChallenge(id, values) {
    const { error } = await supabase.from('admin_login_challenges').update(values).eq('id', id);
    fail(error);
  },
  async createReset(row) {
    const { error } = await supabase.from('admin_password_resets').insert(row);
    fail(error);
  },
  async findReset(tokenHash) {
    const { data, error } = await supabase.from('admin_password_resets').select('*').eq('token_hash', tokenHash).maybeSingle();
    fail(error);
    return data;
  },
  async useReset(id) {
    const { error } = await supabase.from('admin_password_resets').update({ used_at: new Date().toISOString() }).eq('id', id);
    fail(error);
  },
};

/** Stockage en mémoire : tests et démonstrations locales uniquement. */
export function createMemoryStore({ admins = [] } = {}) {
  const db = { admins: admins.map((a) => ({ status: 'active', role: 'super_admin', ...a })), sessions: [], challenges: [], resets: [] };
  const id = () => crypto.randomUUID();
  return {
    db,
    async findAdminByEmail(email) { return db.admins.find((a) => a.email === email) || null; },
    async findAdminById(adminId) { return db.admins.find((a) => a.id === adminId) || null; },
    async updateAdmin(adminId, values) { Object.assign(db.admins.find((a) => a.id === adminId) || {}, values); },
    async createSession(row) { const s = { id: id(), revoked_at: null, created_at: new Date().toISOString(), ...row }; db.sessions.push(s); return { id: s.id }; },
    async findSession(tokenHash) {
      const s = db.sessions.find((x) => x.token_hash === tokenHash);
      return s ? { ...s, admin: db.admins.find((a) => a.id === s.admin_id) || null } : null;
    },
    async touchSession() {},
    async revokeSession(sessionId) { const s = db.sessions.find((x) => x.id === sessionId); if (s && !s.revoked_at) s.revoked_at = new Date().toISOString(); },
    async revokeAdminSessions(adminId, exceptId = null) { for (const s of db.sessions) if (s.admin_id === adminId && s.id !== exceptId && !s.revoked_at) s.revoked_at = new Date().toISOString(); },
    async listSessions(adminId) { return db.sessions.filter((s) => s.admin_id === adminId); },
    async createChallenge(row) { const c = { id: id(), attempts: 0, used_at: null, ...row }; db.challenges.push(c); return { id: c.id }; },
    async findChallenge(challengeId) { return db.challenges.find((c) => c.id === challengeId) || null; },
    async updateChallenge(challengeId, values) { Object.assign(db.challenges.find((c) => c.id === challengeId) || {}, values); },
    async createReset(row) { db.resets.push({ id: id(), used_at: null, ...row }); },
    async findReset(tokenHash) { return db.resets.find((r) => r.token_hash === tokenHash) || null; },
    async useReset(resetId) { const r = db.resets.find((x) => x.id === resetId); if (r) r.used_at = new Date().toISOString(); },
  };
}

let activeStore = supabaseStore;
export const store = new Proxy({}, { get: (_, key) => activeStore[key] });
export function setAdminStore(next) {
  activeStore = next || supabaseStore;
  sessionCache.clear();
}

/* ------------------------------------------------------------------ */
/* Vérification de session à chaque requête                            */
/* ------------------------------------------------------------------ */
const SESSION_CACHE_MS = 10 * 1000;
const sessionCache = new Map();

/** Vide le cache : un changement d'accès prend effet à la requête suivante. */
export function forgetSessionsOf() {
  sessionCache.clear();
}

export function forgetSession(sid) {
  sessionCache.delete(sha256(sid));
}

/**
 * Recharge la session et le compte : un accès suspendu, désactivé, rétrogradé
 * ou une session révoquée prend effet en 10 s au plus, quel que soit le jeton.
 */
export async function loadActiveSession(sid) {
  const hash = sha256(sid);
  const cached = sessionCache.get(hash);
  if (cached && Date.now() - cached.at < SESSION_CACHE_MS) return cached.value;
  const session = await store.findSession(hash);
  let value = null;
  if (session && !session.revoked_at && new Date(session.expires_at).getTime() > Date.now() && session.admin) {
    value = { sessionId: session.id, admin: session.admin };
    const lastSeen = session.last_seen_at ? new Date(session.last_seen_at).getTime() : 0;
    if (Date.now() - lastSeen > 60 * 1000) store.touchSession(session.id).catch(() => {});
  }
  sessionCache.set(hash, { at: Date.now(), value });
  return value;
}

export const PASSWORD_RULES = Object.freeze([
  { id: 'length', label: 'Au moins 12 caractères', test: (v) => v.length >= 12 },
  { id: 'upper', label: 'Une majuscule', test: (v) => /[A-Z]/.test(v) },
  { id: 'digit', label: 'Un chiffre', test: (v) => /[0-9]/.test(v) },
]);

export function passwordMeetsPolicy(value) {
  return typeof value === 'string' && value.length <= 500 && PASSWORD_RULES.every((rule) => rule.test(value));
}
