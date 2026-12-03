/**
 * Comptes « e-mail + mot de passe » gérés par Firebase Authentication.
 *
 * Firebase est la référence du mot de passe des membres : création, connexion,
 * vérification de l'adresse et récupération (e-mails envoyés par Firebase).
 * Les anciens comptes (mot de passe bcrypt dans `students.password_hash`) sont
 * repris dans Firebase à leur première connexion réussie.
 */
import crypto from 'node:crypto';
import { getAuth } from 'firebase-admin/auth';
import { initFirebaseAdmin, hasServiceAccount } from './firebaseAdmin.js';

/** Clé web Firebase (publique par conception, protégée par les domaines autorisés). */
const WEB_API_KEY = () =>
  process.env.FIREBASE_WEB_API_KEY || process.env.FIREBASE_API_KEY || 'AIzaSyDOanVIxAkyccTSfVkb0Y9LrC4QwXLiLrg';

const norm = (email) => String(email || '').trim().toLowerCase();

let ready = () => initFirebaseAdmin() && hasServiceAccount();
let admin = () => getAuth();
let checker = defaultCheck;

/** Pour les tests : remplace l'accès à Firebase. */
export function setFirebasePasswordBackend({ isReady, auth, check } = {}) {
  ready = isReady || (() => initFirebaseAdmin() && hasServiceAccount());
  admin = auth || (() => getAuth());
  checker = check || defaultCheck;
}

/** true si le SDK admin peut créer et modifier des comptes (compte de service chargé). */
export const firebasePasswordReady = () => Boolean(ready());

export async function firebaseUserByEmail(email) {
  if (!firebasePasswordReady() || !norm(email)) return null;
  try {
    return await admin().getUserByEmail(norm(email));
  } catch (e) {
    if (e?.code === 'auth/user-not-found') return null;
    throw e;
  }
}

export const hasPasswordProvider = (user) => Boolean(user?.providerData?.some((p) => p.providerId === 'password'));

async function defaultCheck(email, password) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${WEB_API_KEY()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: norm(email), password: String(password || ''), returnSecureToken: false }),
      signal: ctrl.signal,
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.localId || null;
  } finally {
    clearTimeout(timer);
  }
}

/** Vérifie un mot de passe auprès de Firebase. Renvoie l'uid Firebase, ou null. */
export async function checkFirebasePassword(email, password) {
  if (!norm(email) || !password) return null;
  try {
    return await checker(email, password);
  } catch {
    return null;
  }
}

/** Crée le compte Firebase de l'adresse, ou lui fixe ce mot de passe. Renvoie l'uid. */
export async function setFirebasePassword({ email, password, displayName, emailVerified }) {
  const existing = await firebaseUserByEmail(email);
  if (existing) {
    await admin().updateUser(existing.uid, { password, ...(emailVerified ? { emailVerified: true } : {}) });
    return existing.uid;
  }
  const created = await admin().createUser({
    email: norm(email),
    password,
    emailVerified: Boolean(emailVerified),
    ...(displayName ? { displayName: String(displayName).slice(0, 120) } : {}),
  });
  return created.uid;
}

export const randomPassword = () => `${crypto.randomBytes(24).toString('base64url')}Aa1!`;
