import { initializeApp, getApps } from 'firebase/app'
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, signInWithEmailAndPassword, createUserWithEmailAndPassword,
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
  if (code.startsWith('gis/') && reason instanceof Error) return reason.message
  return reason instanceof Error && !code ? reason.message : fallback
}

const CREDENTIAL_ERRORS = new Set(['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'])
export const isCredentialError = (reason: unknown) => CREDENTIAL_ERRORS.has((reason as { code?: string })?.code || '')

/* Connexion Google sur téléphone : la fenêtre Firebase (firebaseapp.com) échoue dans les navigateurs
   mobiles qui cloisonnent le stockage (« missing initial state »). On passe alors par Google Identity
   Services, qui ouvre directement accounts.google.com et rend la main au site sans redirection. */
const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || '660766549988-g4mco8qnessagidaq98kpc8i86d4k0f4.apps.googleusercontent.com'
type GisTokenResponse = { access_token?: string; error?: string; error_description?: string }
type GisWindow = { google?: { accounts?: { oauth2?: { initTokenClient: (cfg: {
  client_id: string; scope: string; prompt?: string
  callback: (r: GisTokenResponse) => void
  error_callback?: (e: { type?: string }) => void
}) => { requestAccessToken: (o?: { prompt?: string }) => void } } } } }

let gis: Promise<void> | null = null
/** Charge Google Identity Services à l'avance (le clic doit ouvrir la fenêtre sans attendre). */
export function preloadGoogle(): Promise<void> {
  if ((window as unknown as GisWindow).google?.accounts?.oauth2) return Promise.resolve()
  if (!gis) {
    gis = new Promise((resolve, reject) => {
      const tag = document.createElement('script')
      tag.src = 'https://accounts.google.com/gsi/client'
      tag.async = true
      tag.onload = () => resolve()
      tag.onerror = () => { gis = null; reject(new Error('Connexion Google indisponible. Vérifiez votre connexion Internet.')) }
      document.head.appendChild(tag)
    })
  }
  return gis
}

const mobile = () => typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent))

function googleAccessToken(): Promise<string> {
  const oauth2 = (window as unknown as GisWindow).google?.accounts?.oauth2
  if (!oauth2) return Promise.reject(new Error('Connexion Google indisponible. Réessayez.'))
  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_WEB_CLIENT_ID,
      scope: 'openid email profile',
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(Object.assign(new Error('Connexion Google impossible.'), { code: `gis/${r.error || 'inconnu'}` }))),
      error_callback: (e) => reject(Object.assign(new Error(e?.type === 'popup_closed' ? 'Connexion annulée.' : e?.type === 'popup_failed_to_open' ? 'Autorisez les fenêtres pour ce site, puis réessayez.' : 'Connexion Google impossible.'), { code: `gis/${e?.type || 'inconnu'}` })),
    })
    client.requestAccessToken({ prompt: 'select_account' })
  })
}

export async function signInWithGoogle() {
  if (mobile() && (window as unknown as GisWindow).google?.accounts?.oauth2) {
    const token = await googleAccessToken()
    const credential = await signInWithCredential(auth(), GoogleAuthProvider.credential(null, token))
    return { idToken: await credential.user.getIdToken(), user: credential.user }
  }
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
