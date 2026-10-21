import { initializeApp, getApps } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth'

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

export async function signInWithGoogle() {
  if (!firebaseAuth) throw new Error('La connexion Google Firebase n’est pas configurée.')
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const credential = await signInWithPopup(firebaseAuth, provider)
  return { idToken: await credential.user.getIdToken(), user: credential.user }
}

export async function signOutFirebase() {
  if (firebaseAuth) await firebaseAuth.signOut()
}
