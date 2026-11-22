/** Mode démo (hébergement de test sans backend) : actif si VITE_DEMO_SHA256 est défini au build.
 *  La connexion compare SHA-256(« e-mail en minuscules:mot de passe ») à cette empreinte ; aucun identifiant en clair dans le code. */
const DEMO_SHA256 = (import.meta.env.VITE_DEMO_SHA256 || '').toLowerCase()

export const demoMode = DEMO_SHA256.length === 64
export const DEMO_TOKEN = 'demo-session'

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function demoLogin(email: string, password: string): Promise<boolean> {
  if (!demoMode) return false
  return (await sha256(`${email.trim().toLowerCase()}:${password}`)) === DEMO_SHA256
}
