/**
 * Sessions membre : chaque connexion par e-mail / Google crée une session dont
 * l'id (`sid`) est inscrit dans le JWT. Déconnecter un appareil = révoquer sa
 * session ; le middleware refuse ensuite son token.
 *
 * Les ID tokens Firebase n'ont pas de `sid` : ils restent gérés par Firebase.
 */
import { generateToken } from '../../middleware/auth.js';
import { db, must, nowIso } from './db.js';

const CACHE_MS = 30_000;
const TOUCH_MS = 5 * 60_000;
const cache = new Map(); // sid → { active, at, touchedAt }

function clientInfo(req) {
  const ua = String(req?.headers?.['user-agent'] || '').slice(0, 300) || null;
  const ip = String(req?.ip || req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 64) || null;
  return { user_agent: ua, ip };
}

/** Crée une session et renvoie un JWT membre qui la porte. */
export async function issueMemberToken(req, student, { userId = student.id, claims = {} } = {}) {
  let sid = null;
  try {
    const info = clientInfo(req);
    const previous = must(await db().from('member_sessions').select('user_agent').eq('member_id', String(student.id)).order('created_at', { ascending: false }).limit(50)) || [];
    const row = must(await db().from('member_sessions').insert({ member_id: String(student.id), ...info }).select('id').single());
    sid = row.id;
    // Alerte « nouvelle connexion » : appareil jamais vu (pas à la toute première connexion).
    const device = deviceLabel(info.user_agent);
    if (previous.length && !previous.some((p) => deviceLabel(p.user_agent) === device) && student.email) {
      const { emails } = await import('../../platform/emails.js');
      emails.newLogin({ to: student.email, firstName: student.first_name, device, ip: info.ip }).catch(() => {});
    }
  } catch {
    // Table absente (migration non appliquée) : connexion sans session, comme avant.
  }
  return generateToken(userId, student.email, 'student', { ...claims, ...(sid && { sid }) });
}

/** Le token portant ce `sid` est-il encore valable ? (résultat mis en cache 30 s) */
export async function isSessionActive(sid) {
  const hit = cache.get(sid);
  const now = Date.now();
  if (hit && now - hit.at < CACHE_MS) return hit.active;
  try {
    const row = must(await db().from('member_sessions').select('id, revoked_at, last_seen_at').eq('id', sid).maybeSingle());
    const active = Boolean(row && !row.revoked_at);
    const entry = { active, at: now, touchedAt: hit?.touchedAt || 0 };
    cache.set(sid, entry);
    if (active && now - entry.touchedAt > TOUCH_MS) {
      entry.touchedAt = now;
      await db().from('member_sessions').update({ last_seen_at: nowIso() }).eq('id', sid);
    }
    return active;
  } catch {
    return true; // base injoignable : ne pas déconnecter tout le monde
  }
}

export function forgetSession(sid) {
  cache.delete(sid);
}

export async function revokeSessions(memberId, { except = null, only = null, reason = 'member' } = {}) {
  let q = db().from('member_sessions').update({ revoked_at: nowIso(), revoked_reason: reason }).eq('member_id', String(memberId)).is('revoked_at', null);
  if (only) q = q.eq('id', only);
  if (except) q = q.neq('id', except);
  const rows = must(await q.select('id')) || [];
  rows.forEach((r) => forgetSession(r.id));
  return rows.length;
}

/** Libellé lisible d'un user-agent : « Chrome · Windows ». */
export function deviceLabel(ua) {
  const s = String(ua || '');
  const browser = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /Firefox\//.test(s) ? 'Firefox' : /Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : /Dart|okhttp|Flutter/i.test(s) ? 'Application Brainet' : 'Navigateur';
  const os = /Android/.test(s) ? 'Android' : /iPhone|iPad|iOS/.test(s) ? 'iOS' : /Windows/.test(s) ? 'Windows' : /Mac OS X|Macintosh/.test(s) ? 'macOS' : /Linux/.test(s) ? 'Linux' : null;
  return os ? `${browser} · ${os}` : browser;
}
