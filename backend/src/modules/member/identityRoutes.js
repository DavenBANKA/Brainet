/**
 * Connexion par Firebase Authentication — tous fournisseurs :
 * Google, Apple, Microsoft, Facebook, GitHub, e-mail + mot de passe (Firebase).
 *
 *   POST /api/auth/firebase   { idToken, firstName?, lastName? }  → JWT Yann
 *   POST /api/auth/google     (alias historique)
 *
 * Règles :
 * - un compte Firebase déjà relié → connexion ;
 * - sinon, si l'e-mail est VÉRIFIÉ par le fournisseur et correspond à un compte
 *   existant → le fournisseur est relié à ce compte (alerte e-mail envoyée) ;
 * - sinon → création du compte (e-mail de bienvenue).
 * Un compte « e-mail + mot de passe » Firebase doit avoir vérifié son adresse.
 *
 * Moyens de connexion du membre : GET/POST/DELETE /api/me/identities.
 * Vérification d'e-mail des comptes à mot de passe Yann :
 *   POST /api/auth/email/verify/send (connecté) · POST /api/auth/email/verify { token }
 */
import { publish } from '../../platform/realtime.js';
import express from 'express';
import crypto from 'node:crypto';
import { db, handler, httpError, must, nowIso } from './db.js';
import { requireMember, findStudent } from './context.js';
import { issueMemberToken } from './sessions.js';
import { verifyFirebaseToken, isFirebaseConfigured } from '../../platform/firebaseAdmin.js';
import { emails } from '../../platform/emails.js';
import { isMailConfigured } from '../../platform/mailer.js';
import bcrypt from 'bcrypt';
import {
  firebasePasswordReady, firebaseUserByEmail, hasPasswordProvider, checkFirebasePassword, setFirebasePassword, randomPassword,
} from '../../platform/firebasePassword.js';

export const authRouter = express.Router();
export const meIdentityRouter = express.Router();

const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const PROVIDERS = {
  'google.com': 'Google', 'apple.com': 'Apple', 'microsoft.com': 'Microsoft', 'facebook.com': 'Facebook',
  'github.com': 'GitHub', 'twitter.com': 'X', password: 'E-mail et mot de passe', phone: 'Téléphone',
};
export const providerLabel = (p) => PROVIDERS[p] || p;

/** Vérification injectable (tests). */
let verify = (token) => verifyFirebaseToken(token);
let customVerifier = false;
export function setFirebaseVerifier(fn) {
  customVerifier = Boolean(fn);
  verify = fn || ((token) => verifyFirebaseToken(token));
}

function splitName(decoded, body) {
  const given = String(body?.firstName || '').trim();
  const family = String(body?.lastName || '').trim();
  if (given) return { first: given.slice(0, 60), last: family.slice(0, 60) };
  const parts = String(decoded.name || '').trim().split(/\s+/).filter(Boolean);
  const fallback = String(decoded.email || 'membre').split('@')[0];
  return { first: (parts[0] || fallback).slice(0, 60), last: parts.slice(1).join(' ').slice(0, 60) };
}

async function linkIdentity(memberId, provider, providerUid, email) {
  must(await db().from('member_identities').upsert(
    { member_id: String(memberId), provider, provider_uid: providerUid, email: email || null, last_used_at: nowIso() },
    { onConflict: 'provider,provider_uid' },
  ).select('id'));
}

const studentOut = (s, id) => ({ id: String(id), firstName: s.first_name, lastName: s.last_name, email: s.email, avatar_url: s.avatar_url || null });

/** Cœur de la connexion Firebase. Renvoie { status, body }. */
export async function firebaseSignIn(req) {
  const idToken = String(req.body?.idToken || '').trim();
  if (!idToken) throw httpError(400, 'Jeton Firebase requis.');
  if (!customVerifier && !isFirebaseConfigured()) throw httpError(503, 'La connexion par fournisseur externe n’est pas encore activée.');
  let decoded;
  try {
    decoded = await verify(idToken);
  } catch {
    decoded = null;
  }
  if (!decoded?.uid) throw httpError(401, 'Connexion invalide ou expirée. Réessayez.');

  const provider = decoded.firebase?.sign_in_provider || 'unknown';
  if (provider === 'anonymous' || provider === 'custom') throw httpError(400, 'Mode de connexion non pris en charge.');
  const email = decoded.email ? String(decoded.email).toLowerCase() : null;
  const emailVerified = decoded.email_verified === true;
  if (provider === 'password' && !emailVerified) {
    throw httpError(403, 'Confirmez votre adresse e-mail (lien envoyé par e-mail) avant de vous connecter.', 'EMAIL_NOT_VERIFIED');
  }

  // 1. Identité déjà reliée, ou compte historique créé avec cet uid Firebase.
  let student = null;
  const identity = must(await db().from('member_identities').select('member_id').eq('provider', provider).eq('provider_uid', decoded.uid).maybeSingle());
  if (identity) student = await findStudent(identity.member_id);
  if (!student) {
    const byUid = must(await db().from('students').select('*').eq('uid', decoded.uid).maybeSingle());
    if (byUid) student = byUid;
  }

  let created = false;
  let linked = false;
  if (!student) {
    if (!email) throw httpError(400, 'Ce fournisseur n’a pas communiqué d’adresse e-mail. Autorisez le partage de l’e-mail puis réessayez.', 'EMAIL_REQUIRED');
    const byEmail = must(await db().from('students').select('*').eq('email', email).maybeSingle());
    if (byEmail) {
      if (!emailVerified) throw httpError(409, 'Un compte existe déjà avec cette adresse. Connectez-vous avec votre mot de passe puis ajoutez ce moyen de connexion depuis vos paramètres.', 'ACCOUNT_EXISTS');
      student = byEmail;
      linked = true;
    } else {
      const { first, last } = splitName(decoded, req.body);
      student = must(await db().from('students').insert({
        uid: decoded.uid, first_name: first, last_name: last || '', email, avatar_url: decoded.picture || null,
        auth_provider: provider, email_verified_at: emailVerified ? nowIso() : null,
      }).select('*').single());
      created = true;
      publish({ type: 'admin:signup', audience: 'admins', data: { id: student.id, provider } });
    }
  }

  if (student.status === 'banned') throw httpError(403, 'Ce compte a été suspendu définitivement.', 'ACCOUNT_BANNED');
  await linkIdentity(student.id, provider, decoded.uid, email);
  if (emailVerified && !student.email_verified_at && email === String(student.email).toLowerCase()) {
    await db().from('students').update({ email_verified_at: nowIso() }).eq('id', student.id);
  }

  if (created) emails.welcome({ to: student.email, firstName: student.first_name }).catch(() => {});
  if (linked) emails.providerLinked({ to: student.email, firstName: student.first_name, provider: providerLabel(provider) }).catch(() => {});

  // Identifiant historique conservé : uid Firebase si présent (compatibilité des données existantes).
  const userId = student.uid || student.id;
  const token = await issueMemberToken(req, student, {
    userId,
    claims: { emailVerified, authProvider: provider, firebaseUid: decoded.uid },
  });
  return { status: created ? 201 : 200, body: { token, created, linked, provider, student: studentOut(student, userId) } };
}

authRouter.post(['/firebase', '/google'], handler(async (req, res) => {
  const { status, body } = await firebaseSignIn(req);
  res.status(status);
  return body;
}));

// --- Mots de passe gérés par Firebase ------------------------------------------------
const pattern = (email) => String(email || '').trim().replace(/[\\%_]/g, (c) => '\\' + c);
const fullName = (s) => [s.first_name, s.last_name].filter(Boolean).join(' ').trim();

/**
 * Vérifie le mot de passe d'un membre : Firebase s'il y a un mot de passe Firebase,
 * sinon l'ancien mot de passe Yann (repris alors dans Firebase).
 * Renvoie { ok, firebase: bool, hasPassword: bool }.
 */
export async function verifyMemberPassword(student, password) {
  const fb = await firebaseUserByEmail(student.email).catch(() => null);
  if (fb && hasPasswordProvider(fb)) {
    return { ok: Boolean(await checkFirebasePassword(student.email, password)), firebase: true, hasPassword: true };
  }
  const hash = String(student.password_hash || '');
  const ok = hash.startsWith('$2') ? await bcrypt.compare(String(password || ''), hash).catch(() => false) : false;
  if (ok && firebasePasswordReady()) {
    setFirebasePassword({ email: student.email, password: String(password), displayName: fullName(student), emailVerified: true }).catch(() => {});
  }
  return { ok, firebase: false, hasPassword: hash.startsWith('$2') };
}

/**
 * Reprise d'un ancien compte : le site ou l'app n'a pas pu se connecter à Firebase avec ce mot de passe.
 * Si c'est le bon mot de passe Yann, le compte Firebase est créé (adresse considérée comme vérifiée)
 * et l'app se reconnecte à Firebase.
 */
authRouter.post('/firebase/legacy', handler(async (req) => {
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  if (!email || !password) throw httpError(400, 'Email et mot de passe requis');
  const student = must(await db().from('students').select('*').ilike('email', pattern(email)).maybeSingle());
  if (!student) throw httpError(401, 'Email ou mot de passe incorrect');
  if (student.status === 'banned') throw httpError(403, 'Ce compte a été suspendu définitivement.', 'ACCOUNT_BANNED');
  const fb = await firebaseUserByEmail(student.email);
  if (fb && hasPasswordProvider(fb)) throw httpError(401, 'Email ou mot de passe incorrect');
  const hash = String(student.password_hash || '');
  if (!hash.startsWith('$2')) {
    throw httpError(401, 'Ce compte a été créé avec Google. Connectez-vous avec Google, ou choisissez un mot de passe avec « Mot de passe oublié ».', 'GOOGLE_ACCOUNT');
  }
  if (!(await bcrypt.compare(password, hash).catch(() => false))) throw httpError(401, 'Email ou mot de passe incorrect');
  if (!firebasePasswordReady()) throw httpError(503, 'La connexion est momentanément indisponible. Réessayez dans quelques minutes.');
  await setFirebasePassword({ email: student.email, password, displayName: fullName(student), emailVerified: true });
  return { migrated: true };
}));

/**
 * Avant « Mot de passe oublié » (e-mail envoyé par Firebase depuis le site ou l'app) :
 * un compte Yann sans compte Firebase en reçoit un, pour que Firebase puisse envoyer le lien.
 * Réponse identique que l'adresse existe ou non.
 */
authRouter.post('/firebase/prepare-reset', handler(async (req) => {
  const email = String(req.body?.email || '').trim();
  if (!email || !email.includes('@')) throw httpError(400, 'Adresse e-mail invalide.');
  if (!firebasePasswordReady()) return { ok: true };
  const student = must(await db().from('students').select('id, email, first_name, last_name, status').ilike('email', pattern(email)).maybeSingle());
  if (!student || student.status === 'banned') return { ok: true };
  const fb = await firebaseUserByEmail(student.email);
  if (!fb || !hasPasswordProvider(fb)) {
    await setFirebasePassword({ email: student.email, password: randomPassword(), displayName: fullName(student), emailVerified: true });
  }
  return { ok: true };
}));

// --- Vérification d'e-mail (comptes à mot de passe Yann) -------------------------
/** Envoie un lien de vérification (24 h) à l'adresse actuelle du membre. */
export async function sendVerificationEmail(student) {
  const token = crypto.randomBytes(32).toString('base64url');
  must(await db().from('member_email_verifications').insert({ member_id: String(student.id), email: student.email, token_hash: sha256(token), expires_at: new Date(Date.now() + 24 * 3600e3).toISOString() }).select('id'));
  return emails.verifyEmail({ to: student.email, firstName: student.first_name, token });
}

authRouter.post('/email/verify/send', requireMember, handler(async (req) => {
  const s = must(await db().from('students').select('id, email, first_name, email_verified_at').eq('id', req.member.id).single());
  if (s.email_verified_at) return { alreadyVerified: true };
  if (!isMailConfigured()) throw httpError(503, 'L’envoi d’e-mails est momentanément indisponible.');
  const recent = must(await db().from('member_email_verifications').select('created_at').eq('member_id', req.member.id).order('created_at', { ascending: false }).limit(1));
  if (recent?.[0] && Date.now() - new Date(recent[0].created_at).getTime() < 60_000) throw httpError(429, 'Patientez une minute avant de demander un nouveau lien.');
  await sendVerificationEmail(s);
  return { sent: true };
}));

authRouter.post('/email/verify', handler(async (req) => {
  const token = String(req.body?.token || '');
  if (token.length < 20) throw httpError(400, 'Lien de vérification invalide.');
  const row = must(await db().from('member_email_verifications').select('*').eq('token_hash', sha256(token)).maybeSingle());
  if (!row || row.used_at || new Date(row.expires_at) < new Date()) throw httpError(410, 'Ce lien a expiré. Demandez-en un nouveau depuis vos paramètres.');
  const s = must(await db().from('students').select('id, email').eq('id', row.member_id).maybeSingle());
  if (!s || String(s.email).toLowerCase() !== String(row.email).toLowerCase()) throw httpError(410, 'L’adresse du compte a changé depuis l’envoi de ce lien.');
  must(await db().from('students').update({ email_verified_at: nowIso() }).eq('id', s.id).select('id'));
  must(await db().from('member_email_verifications').update({ used_at: nowIso() }).eq('id', row.id).select('id'));
  return { verified: true };
}));

// --- Moyens de connexion du membre ----------------------------------------------------
meIdentityRouter.use(requireMember);

async function identitiesOf(member) {
  const rows = must(await db().from('member_identities').select('provider, email, created_at, last_used_at').eq('member_id', member.id).order('created_at', { ascending: true })) || [];
  const list = rows.map((r) => ({ provider: r.provider, label: providerLabel(r.provider), email: r.email, linkedAt: r.created_at, lastUsedAt: r.last_used_at }));
  const me = must(await db().from('students').select('password_hash').eq('id', member.id).single());
  const hasPassword = String(me?.password_hash || '').startsWith('$2');
  if (hasPassword) list.unshift({ provider: 'brainet-password', label: 'Mot de passe Yann', email: member.student.email, linkedAt: null, lastUsedAt: null });
  return list;
}

meIdentityRouter.get('/', handler(async (req) => identitiesOf(req.member)));

meIdentityRouter.post('/', handler(async (req) => {
  const idToken = String(req.body?.idToken || '').trim();
  if (!idToken) throw httpError(400, 'Jeton Firebase requis.');
  let decoded = null;
  try { decoded = await verify(idToken); } catch { decoded = null; }
  if (!decoded?.uid) throw httpError(401, 'Connexion invalide ou expirée.');
  const provider = decoded.firebase?.sign_in_provider || 'unknown';
  const taken = must(await db().from('member_identities').select('member_id').eq('provider', provider).eq('provider_uid', decoded.uid).maybeSingle());
  if (taken && taken.member_id !== req.member.id) throw httpError(409, 'Ce compte est déjà relié à un autre profil Yann.', 'IDENTITY_TAKEN');
  await linkIdentity(req.member.id, provider, decoded.uid, decoded.email ? String(decoded.email).toLowerCase() : null);
  if (!taken) emails.providerLinked({ to: req.member.student.email, firstName: req.member.student.first_name, provider: providerLabel(provider) }).catch(() => {});
  return identitiesOf(req.member);
}));

meIdentityRouter.delete('/:provider', handler(async (req) => {
  const list = await identitiesOf(req.member);
  if (!list.some((i) => i.provider === req.params.provider)) throw httpError(404, 'Moyen de connexion introuvable.');
  if (list.length <= 1) throw httpError(400, 'Gardez au moins un moyen de connexion (ajoutez-en un autre avant de retirer celui-ci).');
  if (req.params.provider === 'brainet-password') {
    must(await db().from('students').update({ password_hash: null }).eq('id', req.member.id).select('id'));
  } else {
    must(await db().from('member_identities').delete().eq('member_id', req.member.id).eq('provider', req.params.provider).select('id'));
  }
  return identitiesOf(req.member);
}));
