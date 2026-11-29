/**
 * Firebase Admin partagé (platform).
 *
 * Initialise le SDK `firebase-admin` une seule fois à partir de
 * `FIREBASE_SERVICE_ACCOUNT_JSON` (compte de service JSON, en clair ou base64).
 * Sert à la fois à la vérification des ID tokens (middleware d'auth) et à
 * l'envoi de notifications push (pushNotificationService).
 *
 * ⚠️ Sans compte de service configuré, `verifyIdToken` échoue volontairement :
 * on refuse d'authentifier un utilisateur Firebase dont on ne peut pas vérifier
 * cryptographiquement le token (fini le `jwt.decode` sans signature).
 */
// API modulaire : depuis firebase-admin 13/14, l'export par défaut n'a plus `apps`, `auth()`, `credential`…
import { cert, deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { logger } from './logger.js';

let firebaseReady = false;
/** Compte de service enregistré depuis la console (coffre chiffré), si pas de variable d'environnement. */
let compteConsole = null;
let avecCompte = false;

/** Projet Firebase de Yann (identifiant public, pas un secret). */
const DEFAULT_PROJECT_ID = 'brainet-de5f7';

/** Parse le compte de service (JSON brut ou base64) ; renvoie null si absent/invalide. */
function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return compteConsole;
  const trimmed = raw.trim();
  const candidate = trimmed.startsWith('{')
    ? trimmed
    : Buffer.from(trimmed, 'base64').toString('utf8');
  try {
    return JSON.parse(candidate);
  } catch (e) {
    logger.warn({ err: e.message }, '[firebase] FIREBASE_SERVICE_ACCOUNT_JSON invalide');
    return null;
  }
}

/** Initialise (idempotent) le SDK admin. Renvoie true si prêt. */
export function initFirebaseAdmin() {
  if (firebaseReady) return true;
  if (getApps().length) {
    firebaseReady = true;
    return true;
  }
  const cred = loadServiceAccount();
  try {
    if (cred) {
      initializeApp({ credential: cert(cred) });
      avecCompte = true;
      logger.info('[firebase] SDK admin initialisé (compte de service)');
    } else {
      // Sans compte de service, la vérification des ID tokens reste possible et
      // sûre : signature contrôlée avec les clés publiques de Google, audience =
      // identifiant du projet. Seules les notifications push restent désactivées.
      const projectId = (process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID).trim();
      if (!projectId) return false;
      initializeApp({ projectId });
      logger.info({ projectId }, '[firebase] vérification des connexions active (sans compte de service : push désactivé)');
    }
    firebaseReady = true;
    return true;
  } catch (e) {
    logger.warn({ err: e.message }, '[firebase] initialisation admin échouée');
    return false;
  }
}

/** true si la vérification des ID tokens Firebase est possible. */
export function isFirebaseConfigured() {
  return initFirebaseAdmin();
}

/**
 * Vérifie cryptographiquement un ID token Firebase.
 * @returns {Promise<import('firebase-admin/auth').DecodedIdToken>}
 * @throws si le SDK n'est pas configuré ou si le token est invalide/expiré.
 */
export async function verifyFirebaseToken(idToken) {
  if (!initFirebaseAdmin()) {
    const err = new Error('Vérification Firebase indisponible (compte de service non configuré)');
    err.code = 'firebase-not-configured';
    throw err;
  }
  return getAuth().verifyIdToken(idToken);
}

/** true si un compte de service est chargé (notifications push possibles). */
export function hasServiceAccount() {
  initFirebaseAdmin();
  return avecCompte;
}

/** Contrôle minimal d'un compte de service Firebase ; renvoie l'objet réduit. */
export function validerCompteService(brut) {
  let j = brut;
  if (typeof j === 'string') {
    const t = j.trim();
    try {
      j = JSON.parse(t.startsWith('{') ? t : Buffer.from(t, 'base64').toString('utf8'));
    } catch {
      j = null;
    }
  }
  if (!j || j.type !== 'service_account' || !j.client_email || !String(j.private_key || '').includes('PRIVATE KEY') || !j.project_id) {
    throw Object.assign(new Error('Ce fichier n’est pas un compte de service Firebase valide.'), { status: 400 });
  }
  return { type: 'service_account', project_id: j.project_id, client_email: j.client_email, private_key: j.private_key };
}

/** Remplace le compte de service (depuis la console) et réinitialise le SDK. */
export async function utiliserCompteService(cred) {
  compteConsole = cred;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) return hasServiceAccount();
  await Promise.all(getApps().map((a) => deleteApp(a)));
  firebaseReady = false;
  avecCompte = false;
  return initFirebaseAdmin() && avecCompte;
}

/** Au démarrage : charge le compte enregistré depuis la console, s'il existe. */
export async function chargerCompteConsole() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) return;
  try {
    const { lireSecret } = await import('./secretStore.js');
    const s = await lireSecret('firebase_service_account');
    if (s) await utiliserCompteService(JSON.parse(s.valeur));
  } catch (e) {
    logger.warn({ err: e.message }, '[firebase] compte de service de la console illisible');
  }
}
