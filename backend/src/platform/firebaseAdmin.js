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
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { logger } from './logger.js';

let firebaseReady = false;

/** Projet Firebase de Brainet (identifiant public, pas un secret). */
const DEFAULT_PROJECT_ID = 'brainet-de5f7';

/** Parse le compte de service (JSON brut ou base64) ; renvoie null si absent/invalide. */
function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return null;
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
