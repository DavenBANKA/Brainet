import { initializeApp, getApps } from 'firebase/app'
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, updateProfile, confirmPasswordReset, verifyPasswordResetCode,
  applyActionCode, onAuthStateChanged, type User,
} from 'firebase/auth'
import { getLang } from './i18n'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId)
const app = configured ? (getApps()[0] || initializeApp(firebaseConfig)) : null
export const firebaseAuth = app ? getAuth(app) : null
// E-mails Firebase (vérification, récupération) dans la langue de l'interface.
if (firebaseAuth) firebaseAuth.languageCode = getLang()

function auth() {
  if (!firebaseAuth) throw new Error('La connexion est momentanément indisponible. Réessayez dans quelques minutes.')
  return firebaseAuth
}

/** Après un lien Firebase (vérification, récupération), retour sur la page de connexion du site. */
const retour = (path: string) => ({ url: `${window.location.origin}${path}` })

/** Message clair pour chaque erreur Firebase. */
export function firebaseMessage(reason: unknown, fallback = 'Une erreur est survenue. Réessayez.'): string {
  const code = (reason as { code?: string })?.code || ''
  const messages: Record<string, string> = {
    'auth/invalid-email': 'Adresse e-mail invalide.',
    'auth/missing-email': 'Indiquez votre adresse e-mail.',
    'auth/missing-password': 'Indiquez votre mot de passe.',
    'auth/email-already-in-use': 'Un compte existe déjà avec cette adresse. Connectez-vous, ou utilisez « Mot de passe oublié ».',
    'auth/weak-password': 'Mot de passe trop faible.',
    'auth/invalid-credential': 'Email ou mot de passe incorrect',
    'auth/invalid-login-credentials': 'Email ou mot de passe incorrect',
    'auth/wrong-password': 'Email ou mot de passe incorrect',
    'auth/user-not-found': 'Email ou mot de passe incorrect',
    'auth/user-disabled': 'Ce compte a été désactivé. Contactez le support.',
    'auth/too-many-requests': 'Trop de tentatives. Patientez quelques minutes puis réessayez.',
    'auth/network-request-failed': 'Connexion réseau impossible. Vérifiez votre connexion Internet.',
    'auth/expired-action-code': 'Ce lien a expiré. Demandez-en un nouveau.',
    'auth/invalid-action-code': 'Ce lien est invalide ou a déjà été utilisé.',
    'auth/popup-closed-by-user': 'Connexion annulée.',
    'auth/operation-not-allowed': 'Ce mode de connexion n’est pas activé. Contactez le support.',
  }
  if (messages[code]) return messages[code]
  return reason instanceof Error && !code ? reason.message : fallback
}

const CREDENTIAL_ERRORS = new Set(['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'])
export const isCredentialError = (reason: unknown) => CREDENTIAL_ERRORS.has((reason as { code?: string })?.code || '')

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const credential = await signInWithPopup(auth(), provider)
  return { idToken: await credential.user.getIdToken(), user: credential.user }
}

export async function signInEmail(email: string, password: string) {
  return (await signInWithEmailAndPassword(auth(), email.trim(), password)).user
}

export async function createEmailAccount(email: string, password: string, displayName: string) {
  const { user } = await createUserWithEmailAndPassword(auth(), email.trim(), password)
  if (displayName) await updateProfile(user, { displayName }).catch(() => undefined)
  await sendEmailVerification(user, retour('/verify-email')).catch(() => undefined)
  return user
}

export async function resendVerification(user: User) {
  await sendEmailVerification(user, retour('/verify-email'))
}

export async function sendResetEmail(email: string) {
  await sendPasswordResetEmail(auth(), email.trim(), retour('/login'))
}

export const checkResetCode = (code: string) => verifyPasswordResetCode(auth(), code)
export const confirmReset = (code: string, password: string) => confirmPasswordReset(auth(), code, password)
export const applyCode = (code: string) => applyActionCode(auth(), code)

/** Utilisateur Firebase actuel, une fois la session restaurée. */
export function currentFirebaseUser(): Promise<User | null> {
  const a = firebaseAuth
  if (!a) return Promise.resolve(null)
  return new Promise((resolve) => {
    const stop = onAuthStateChanged(a, (u) => { stop(); resolve(u) })
  })
}

export async function signOutFirebase() {
  if (firebaseAuth) await firebaseAuth.signOut()
}
