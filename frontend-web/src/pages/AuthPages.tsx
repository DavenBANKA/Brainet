import { getConsent, saveConsent } from '../lib/consent'
import { holdBoot } from '../lib/boot'
import { Check as CheckIcon, CircleAlert, KeyRound, LoaderCircle } from 'lucide-react'
import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { Check, Field, PasswordField, PrimaryButton, SecondaryButton, TextButton } from '../components/Form'
import { api, ApiError, clearSession, persistSession } from '../lib/api'
import { useMe } from '../lib/session'
import { fetchMe, savePersonal, updateProfile } from '../lib/yann'
import type { User } from 'firebase/auth'
import { logoOfficiel } from '../lib/brandAssets'

type AsyncState = 'idle' | 'loading' | 'success' | 'error'
type Student = { id: string; firstName: string; lastName: string; email: string; avatar_url?: string }

/** Connexion Yann à partir d'un compte Firebase (Google ou e-mail + mot de passe). */
async function sessionFromFirebase(user: User, names?: { firstName?: string; lastName?: string }) {
  const idToken = await user.getIdToken(true)
  const result = await api<{ token: string; created?: boolean; student: Student }>('/auth/firebase', { method: 'POST', body: JSON.stringify({ idToken, ...names }) })
  persistSession(result.token, result.student)
  return result
}

/** Inscription ou connexion en attente de la confirmation de l'adresse e-mail. */
type Pending = { mode: 'register' | 'login'; email: string; returnTo?: string; profile?: { firstName: string; lastName: string; birthDate: string }; referralCode?: string }
const PENDING = 'brainet_pending'
const readPending = (): Pending | null => { try { return JSON.parse(sessionStorage.getItem(PENDING) || 'null') as Pending | null } catch { return null } }

function Title({ children, subtitle, small }: { children: React.ReactNode; subtitle?: string; small?: boolean }) {
  return <div className={'auth-intro' + (small ? ' auth-intro--27' : '')}><h1>{children}</h1>{subtitle && <p>{subtitle}</p>}</div>
}

function Feedback({ tone, children }: { tone: 'error' | 'success'; children: React.ReactNode }) {
  return <p className={`auth-feedback auth-feedback--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{tone === 'success' ? <CheckIcon size={16} /> : <CircleAlert size={16} />}{children}</p>
}

export function LaunchPage() {
  const navigate = useNavigate()
  useEffect(() => holdBoot(), [])
  useEffect(() => {
    let cancelled = false
    const token = localStorage.getItem('brainet_token')
    // Une session enregistrée ouvre directement l’app : on ne la retire que si le serveur la refuse (401).
    // Réseau lent ou hors ligne : on entre quand même, la session reste valable 30 jours.
    let nextPage = token ? '/home' : '/welcome'
    const controller = new AbortController()
    // `?fige` : aperçu figé (tests visuels), pas de redirection.
    const frozen = new URLSearchParams(window.location.search).has('fige')
    const redirectTimer = window.setTimeout(() => {
      if (!cancelled && !frozen) navigate(nextPage, { replace: true })
    }, token ? 600 : 2200)
    const requestTimer = window.setTimeout(() => controller.abort(), 4000)

    if (token && navigator.onLine) {
      api('/auth/me', { token, signal: controller.signal, suppressAuthEvent: true })
        .then(() => api<{ token: string }>('/auth/renew', { method: 'POST', token, suppressAuthEvent: true })
          .then((r) => { if (r?.token && localStorage.getItem('brainet_token') === token) localStorage.setItem('brainet_token', r.token) })
          .catch(() => undefined))
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) {
            clearSession()
            nextPage = '/welcome'
            if (!frozen) navigate('/login', { replace: true })
          }
        })
    }
    return () => {
      cancelled = true
      window.clearTimeout(redirectTimer)
      window.clearTimeout(requestTimer)
    }
  }, [navigate])

  return (
    <main className="launch" aria-busy="true" aria-label="Chargement de Yann">
      <img className="launch__logo bn-logo-static" src={logoOfficiel} alt="Yann" />
      <span className="sr-only">Vérification de la connexion</span>
    </main>
  )
}

export function WelcomePage() {
  useAlreadySignedIn()
  return (
    <AuthShell>
      <Title subtitle="Partagez vos idées, découvrez de nouveaux contenus et rejoignez des communautés qui vous ressemblent.">Votre monde. Vos connexions.</Title>
      <div className="auth-group auth-group--12">
        <Link className="auth-btn auth-btn--primary" to="/register">Créer un compte</Link>
        <Link className="auth-btn auth-btn--secondary" to="/login">Se connecter</Link>
      </div>
      <p className="auth-legal">En continuant, vous acceptez les <Link to="/terms">Conditions d’utilisation</Link>, la <Link to="/terms">Politique de confidentialité</Link> et l’utilisation des cookies décrite dans la <Link to="/cookies">Politique de cookies</Link>.</p>
      <a className="auth-help" href="#aide">Centre d’aide</a>
    </AuthShell>
  )
}

/** Déjà connecté (session enregistrée) : pas de nouvelle connexion, on entre directement. */
function useAlreadySignedIn() {
  const navigate = useNavigate()
  useEffect(() => {
    if (localStorage.getItem('brainet_token')) navigate(new URLSearchParams(window.location.search).get('returnTo') || '/home', { replace: true })
  }, [navigate])
}

export function LoginPage() {
  useAlreadySignedIn()
  const navigate = useNavigate()
  const [status, setStatus] = useState<AsyncState>('idle')
  const [error, setError] = useState('')
  const [remember, setRemember] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('loading'); setError('')
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') || '').trim()
    const password = String(data.get('password') || '')
    const returnTo = new URLSearchParams(window.location.search).get('returnTo') || '/home'
    try {
      const fb = await import('../lib/firebase')
      let user: User
      try {
        user = await fb.signInEmail(email, password)
      } catch (reason) {
        if (!fb.isCredentialError(reason)) throw new Error(fb.firebaseMessage(reason, 'Connexion impossible.'))
        // Compte créé avant Firebase : repris dans Firebase si le mot de passe est le bon.
        await api('/auth/firebase/legacy', { method: 'POST', body: JSON.stringify({ email, password }), suppressAuthEvent: true })
        user = await fb.signInEmail(email, password)
      }
      if (!user.emailVerified) {
        await fb.resendVerification(user).catch(() => undefined)
        sessionStorage.setItem(PENDING, JSON.stringify({ mode: 'login', email: user.email || email, returnTo } satisfies Pending))
        navigate('/home')
        return
      }
      await sessionFromFirebase(user)
      await fetchMe().catch(() => undefined); setStatus('success')
      // Cookies acceptés avec les Conditions (mention « En continuant… ») : plus de bandeau.
      if (!getConsent()) saveConsent({ preferences: true, analytics: true }, 'accept_all')
      navigate(returnTo)
    } catch (reason) { setStatus('error'); setError(reason instanceof Error ? reason.message : 'Connexion impossible.') }
  }
  return (
    <AuthShell narrow tight>
      <Title subtitle="Connectez-vous pour continuer sur Yann.">Heureux de vous retrouver</Title>
      <form onSubmit={submit}>
        <div className="auth-group auth-group--16">
          <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" required />
          <PasswordField label="Mot de passe" name="password" autoComplete="current-password" placeholder="Votre mot de passe" required />
        </div>
        <Check checked={remember} onChange={setRemember}>Rester connecté sur cet appareil</Check>
        <Link className="auth-link" to="/forgot-password">Mot de passe oublié ?</Link>
        {error && <Feedback tone="error">{error}</Feedback>}
        <PrimaryButton disabled={status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Se connecter</PrimaryButton>
        <p className="auth-or">ou</p>
        <GoogleButton onError={setError} />
      </form>
      <p className="auth-switch">Vous n’avez pas encore de compte ? <Link to="/register">Créer un compte</Link></p>
    </AuthShell>
  )
}

export function RegisterPage() {
  const [refParams] = useSearchParams()
  const invitedBy = (refParams.get('ref') || refParams.get('parrain') || (() => { try { return sessionStorage.getItem('brainet_ref') || '' } catch { return '' } })()).toUpperCase()
  const navigate = useNavigate(); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
  const criteria = {
    length: password.length >= 12,
    letters: /[a-z]/.test(password) && /[A-Z]/.test(password),
    complexity: /\d/.test(password) && /[^A-Za-z0-9]/.test(password),
  }
  const canSubmit = Boolean(email.trim() && Object.values(criteria).every(Boolean) && password === confirmPassword && accepted)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('')
    const data = new FormData(event.currentTarget)
    if (!Object.values(criteria).every(Boolean)) { setLoading(false); setError('Votre mot de passe ne respecte pas encore tous les critères.'); return }
    if (data.get('password') !== data.get('confirmPassword')) { setLoading(false); setError('Les mots de passe ne correspondent pas.'); return }
    sessionStorage.setItem('brainet_registration', JSON.stringify(Object.fromEntries(data.entries())))
    navigate('/onboarding')
  }
  const criterion = (met: boolean, label: string) => <span className={met ? 'met' : undefined}><b>{met ? '✓' : ''}</b>{'  '}{label}</span>
  return (
    <AuthShell narrow tight>
      <Title small subtitle="Quelques informations suffisent pour commencer.">Créez votre compte Yann</Title>
      <form onSubmit={submit}>
        <div className="auth-group auth-group--12">
          <Field label="Adresse e-mail" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="vous@exemple.com" required />
          <PasswordField label="Mot de passe" name="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="Créez un mot de passe" minLength={12} required />
          <div className="auth-criteria" aria-live="polite">{criterion(criteria.length, 'Au moins 12 caractères')}{criterion(criteria.letters, 'Une majuscule et une minuscule')}{criterion(criteria.complexity, 'Un chiffre et un caractère spécial')}</div>
          <PasswordField label="Confirmer le mot de passe" name="confirmPassword" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" placeholder="Saisissez-le à nouveau" required />
        </div>
        <details className="auth-referral" open={Boolean(invitedBy) || undefined}><summary>J’ai un code de parrainage</summary><Field label="Code de parrainage" name="referralCode" placeholder="Saisissez votre code" defaultValue={invitedBy} /></details>
        <Check checked={accepted} onChange={(v) => { setAccepted(v); if (v) saveConsent({ preferences: true, analytics: true }, 'accept_all') }}>J’accepte les Conditions d’utilisation, la Politique de confidentialité et l’utilisation des cookies décrite dans la Politique de cookies.</Check>
        {error && <Feedback tone="error">{error}</Feedback>}
        <PrimaryButton disabled={loading || !canSubmit}>Créer mon compte</PrimaryButton>
        <p className="auth-or">ou</p>
        <GoogleButton onError={setError} />
      </form>
      <p className="auth-switch auth-switch--18">Vous avez déjà un compte ? <Link to="/login">Se connecter</Link></p>
    </AuthShell>
  )
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<AsyncState>('idle')
  const [error, setError] = useState('')
  // Compte déjà créé (Google…) : pas d'inscription, on complète le profil puis on passe aux règles.
  const connecte = Boolean(localStorage.getItem('brainet_token')) && !sessionStorage.getItem('brainet_registration')
  const { me } = useMe()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  useEffect(() => {
    if (!connecte || !me) return
    setFirstName((v) => v || me.firstName || '')
    setLastName((v) => v || me.lastName || '')
  }, [connecte, me])
  const canContinue = Boolean(firstName.trim() && lastName.trim() && birthDate)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('loading'); setError('')
    const date = new Date(birthDate)
    const now = new Date()
    let age = now.getFullYear() - date.getFullYear()
    if (now < new Date(now.getFullYear(), date.getMonth(), date.getDate())) age -= 1
    if (!birthDate || Number.isNaN(date.getTime()) || date > now || age < 13) {
      setStatus('error'); setError('Vous devez indiquer une date valide et avoir au moins 13 ans.'); return
    }
    const registration = JSON.parse(sessionStorage.getItem('brainet_registration') || '{}')
    const profile = { firstName: firstName.trim(), lastName: lastName.trim(), birthDate }
    if (connecte) {
      try {
        await updateProfile({ firstName: profile.firstName, lastName: profile.lastName })
        await savePersonal({ birthDate }).catch(() => undefined)
        await fetchMe().catch(() => undefined)
        sessionStorage.setItem('brainet_profile', JSON.stringify(profile))
        setStatus('success')
        navigate('/terms')
      } catch (reason) {
        setStatus('error')
        setError(reason instanceof Error ? reason.message : 'Enregistrement impossible.')
      }
      return
    }
    if (!registration.email || !registration.password) { setStatus('error'); setError('Votre inscription a expiré. Recommencez depuis « Créer un compte ».'); return }
    try {
      const fb = await import('../lib/firebase')
      try {
        // Compte Firebase + e-mail de confirmation envoyé par Firebase.
        await fb.createEmailAccount(registration.email, registration.password, `${profile.firstName} ${profile.lastName}`.trim())
      } catch (reason) { throw new Error(fb.firebaseMessage(reason, 'Inscription impossible.')) }
      sessionStorage.setItem(PENDING, JSON.stringify({ mode: 'register', email: String(registration.email).trim(), profile, referralCode: registration.referralCode || '' } satisfies Pending))
      sessionStorage.removeItem('brainet_registration')
      setStatus('success')
      navigate('/home')
    } catch (reason) {
      setStatus('error')
      setError(reason instanceof Error ? reason.message : 'Inscription impossible.')
    }
  }
  return (
    <AuthShell step={1}>
      <Title subtitle="Ces informations nous aident à configurer votre compte.">Faisons connaissance</Title>
      <form onSubmit={submit}>
        <div className="auth-group auth-group--18">
          <Field label="Prénom" name="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" placeholder="Votre prénom" hint="Visible sur votre profil" required />
          <Field label="Nom" name="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" placeholder="Votre nom" hint="Visible sur votre profil" required />
          <Field label="Date de naissance" name="birthDate" type={birthDate ? 'date' : 'text'} onFocus={(e) => { e.currentTarget.type = 'date' }} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} placeholder="JJ / MM / AAAA" hint="Privée · Jamais affichée sur votre profil" required />
        </div>
        {error && <Feedback tone="error">{error}</Feedback>}
        <PrimaryButton disabled={status === 'loading' || !canContinue}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Continuer</PrimaryButton>
      </form>
    </AuthShell>
  )
}

const principles = [
  { icon: 'heart-handshake', title: 'Respecter les autres.', text: 'Échangez avec bienveillance, même lorsque les points de vue diffèrent.' },
  { icon: 'lock-keyhole', title: 'Garder le contrôle de ses données.', text: 'Choisissez ce que vous partagez et avec qui vous le partagez.' },
  { icon: 'shield-check', title: 'Partager des contenus conformes aux règles.', text: 'Contribuez à un espace sûr et respectueux de chacun.' },
]

export function TermsPage() {
  const navigate = useNavigate(); const [accepted, setAccepted] = useState(false)
  return (
    <AuthShell step={2} narrow tight>
      <Title small subtitle="Pour partager et échanger dans un espace respectueux.">Quelques règles avant de commencer</Title>
      <div className="auth-group auth-group--22">
        {principles.map((p) => <div className="auth-principle" key={p.icon}><img src={`/brand/auth/${p.icon}.svg`} alt="" width={18} height={18} /><div><strong>{p.title}</strong><span>{p.text}</span></div></div>)}
      </div>
      <div className="auth-docs"><Link to="/terms">Conditions d’utilisation</Link><Link to="/terms">Politique de confidentialité</Link><Link to="/terms">Règles de la communauté</Link><Link to="/cookies">Politique de cookies</Link></div>
      <Check checked={accepted} onChange={(v) => { setAccepted(v); if (v) saveConsent({ preferences: true, analytics: true }, 'accept_all') }}>J’accepte les Conditions d’utilisation, la Politique de confidentialité et l’utilisation des cookies décrite dans la Politique de cookies.</Check>
      <PrimaryButton disabled={!accepted} onClick={() => navigate('/username')}>Accepter et continuer</PrimaryButton>
    </AuthShell>
  )
}

const initialsOf = (name?: string | null) => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

export function UsernamePage() {
  const { me } = useMe()
  const navigate = useNavigate(); const [username, setUsername] = useState(''); const formatValid = /^[a-z0-9._]{3,24}$/i.test(username)
  const [availability, setAvailability] = useState<'idle' | 'checking' | 'available' | 'taken' | 'error'>('idle')
  useEffect(() => {
    if (!formatValid) { setAvailability('idle'); return }
    setAvailability('checking')
    const timer = window.setTimeout(async () => {
      try {
        const result = await api<{ available: boolean }>(`/students/check-username/${encodeURIComponent(username)}`)
        setAvailability(result.available ? 'available' : 'taken')
      } catch { setAvailability('error') }
    }, 450)
    return () => window.clearTimeout(timer)
  }, [formatValid, username])
  const valid = formatValid && availability === 'available'
  const usernameError = username && !formatValid ? '3 à 24 caractères : lettres, chiffres, point ou tiret bas.' : availability === 'taken' ? 'Ce pseudo est déjà utilisé.' : availability === 'error' ? 'Impossible de vérifier ce pseudo pour le moment.' : undefined
  const usernameHint = availability === 'checking' ? 'Vérification…' : availability === 'available' ? '✓ Ce pseudo est disponible.' : 'Vous pourrez le modifier plus tard dans les paramètres.'
  return (
    <AuthShell step={3}>
      <Title subtitle="Choisissez un pseudo unique pour votre profil Yann.">Comment vous retrouver ?</Title>
      <form onSubmit={async (event) => {
        event.preventDefault(); if (!valid) return
        try { await updateProfile({ username }); await fetchMe(); navigate('/welcome-final') }
        catch (reason) { setAvailability(reason instanceof Error && /existe/.test(reason.message) ? 'taken' : 'error') }
      }}>
        <Field label="Pseudo" name="username" prefix="@" value={username} onChange={(event) => setUsername(event.target.value.replace(/\s/g, '').toLowerCase())} placeholder="votre.pseudo" error={usernameError} hint={usernameHint} required />
        <div className="auth-preview"><div className="auth-avatar">{initialsOf(me?.name)}</div><div><p className="auth-preview__name">{me?.name || 'Votre nom'}</p><p className="auth-preview__handle">@{username || 'votre.pseudo'}</p></div></div>
        <PrimaryButton disabled={!valid}>Continuer</PrimaryButton>
      </form>
    </AuthShell>
  )
}

export function ReferralPage() {
  const navigate = useNavigate(); const [params] = useSearchParams(); const initial = params.get('ref') || ''; const [code, setCode] = useState(initial); const [status, setStatus] = useState<AsyncState>('idle'); const [message, setMessage] = useState('')
  async function validate() {
    if (!code) { navigate('/home'); return }
    setStatus('loading')
    try { await api('/referrals/attribute', { method: 'POST', token: localStorage.getItem('brainet_token') || '', body: JSON.stringify({ code }) }); setStatus('success'); setMessage('Code de parrainage associé.'); window.setTimeout(() => navigate('/home'), 500) }
    catch (reason) { setStatus('error'); setMessage(reason instanceof Error ? reason.message : 'Code non reconnu.') }
  }
  return (
    <AuthShell>
      <Title subtitle="Ajoutez le code de la personne qui vous a fait découvrir Yann.">Vous avez été invité ?</Title>
      <Field label="Code de parrainage" name="referral" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Saisissez votre code" />
      <div className="auth-group auth-group--10">
        <PrimaryButton onClick={validate} disabled={!code || status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Valider le code</PrimaryButton>
        <TextButton onClick={() => navigate('/home')}>Passer pour le moment</TextButton>
      </div>
      {message && <Feedback tone={status === 'success' ? 'success' : 'error'}>{message}</Feedback>}
      <div className="auth-rules"><p>Une fois votre adresse e-mail vérifiée et votre profil complété, votre parrain recevra une remise de 10 % sur le badge Yann.</p><p>Une seule remise peut être utilisée par paiement. Les remises ne sont pas cumulables.</p></div>
    </AuthShell>
  )
}

export function VerificationPage() {
  const navigate = useNavigate()
  const pending = useMemo(readPending, [])
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AsyncState>('idle')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [lost, setLost] = useState(false)

  useEffect(() => {
    if (!pending) { navigate(localStorage.getItem('brainet_token') ? '/home' : '/login', { replace: true }); return }
    let stop = false
    void import('../lib/firebase').then((fb) => fb.currentFirebaseUser()).then((u) => { if (!stop) { if (u) setUser(u); else setLost(true) } })
    return () => { stop = true }
  }, [navigate, pending])

  async function finish(u: User) {
    if (!pending) return
    setStatus('loading'); setError('')
    try {
      await sessionFromFirebase(u, pending.mode === 'register' && pending.profile ? { firstName: pending.profile.firstName, lastName: pending.profile.lastName } : undefined)
      if (!getConsent()) saveConsent({ preferences: true, analytics: true }, 'accept_all')
      sessionStorage.removeItem(PENDING)
      if (pending.mode === 'register' && pending.profile) {
        await savePersonal({ birthDate: pending.profile.birthDate }).catch(() => undefined)
        if (pending.referralCode) await api('/referrals/attribute', { method: 'POST', body: JSON.stringify({ code: pending.referralCode }) }).catch(() => undefined)
        sessionStorage.setItem('brainet_profile', JSON.stringify(pending.profile))
        await fetchMe().catch(() => undefined)
        navigate('/terms', { replace: true })
      } else {
        const me = await fetchMe().catch(() => null)
        navigate(me && !me.username ? '/onboarding' : (pending.returnTo || '/home'), { replace: true })
      }
    } catch (reason) { setStatus('error'); setError(reason instanceof Error ? reason.message : 'Connexion impossible.') }
  }

  async function check(manual: boolean) {
    if (!user) return
    try {
      await user.reload()
      if (user.emailVerified) { await finish(user); return }
      if (manual) setError('Votre adresse n’est pas encore confirmée. Ouvrez le lien reçu par e-mail, puis réessayez.')
    } catch (reason) { if (manual) setError(reason instanceof Error ? reason.message : 'Vérification impossible.') }
  }

  // Confirmation détectée toute seule quand le lien est ouvert (ici ou sur un autre appareil).
  useEffect(() => {
    if (!user) return
    const timer = window.setInterval(() => { void check(false) }, 4000)
    return () => window.clearInterval(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function resend() {
    if (!user) return
    setError(''); setInfo('')
    try { const fb = await import('../lib/firebase'); await fb.resendVerification(user); setInfo('Un nouveau lien vient d’être envoyé.') }
    catch (reason) { const fb = await import('../lib/firebase'); setError(fb.firebaseMessage(reason, 'Envoi impossible.')) }
  }

  if (lost) return (
    <AuthShell>
      <Title subtitle="Reconnectez-vous avec votre adresse e-mail et votre mot de passe pour terminer.">Session expirée</Title>
      <Link className="auth-btn auth-btn--primary" to="/login">Se connecter</Link>
    </AuthShell>
  )
  return (
    <AuthShell>
      <Title subtitle="Nous avons envoyé un lien de confirmation à cette adresse. Ouvrez-le pour activer votre compte : cette page se mettra à jour toute seule.">Confirmez votre adresse e-mail</Title>
      <p className="auth-email">{pending?.email || user?.email || ''}</p>
      {info && <Feedback tone="success">{info}</Feedback>}
      {error && <Feedback tone="error">{error}</Feedback>}
      <div className="auth-group auth-group--12">
        <PrimaryButton onClick={() => void check(true)} disabled={!user || status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}J’ai confirmé mon adresse</PrimaryButton>
        <SecondaryButton onClick={() => void resend()} disabled={!user}>Renvoyer le lien</SecondaryButton>
        <TextButton onClick={() => { sessionStorage.removeItem(PENDING); void import('../lib/firebase').then((fb) => fb.signOutFirebase()); navigate('/login') }}>Utiliser une autre adresse</TextButton>
      </div>
      <p className="auth-switch">Pensez à regarder dans les courriers indésirables.</p>
    </AuthShell>
  )
}

export function VerificationResultPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const frozen = params.has('fige')
  const [status, setStatusValue] = useState(params.get('status') || (token ? 'pending' : 'success'))
  const success = status === 'success'
  const [checking, setChecking] = useState(!frozen)
  useEffect(() => {
    if (frozen) return
    if (!token) { setChecking(false); return }
    api('/auth/email/verify', { method: 'POST', body: JSON.stringify({ token }), suppressAuthEvent: true })
      .then(() => setStatusValue('success'))
      .catch((e) => setStatusValue(/expir/i.test(e?.message || '') ? 'expired' : 'invalid'))
      .finally(() => setChecking(false))
  }, [frozen, token])
  if (checking) return <AuthShell center><StatusIcon><img className="spin" src="/brand/auth/loader-circle.svg" alt="" /></StatusIcon><Title subtitle="Nous confirmons la validité de votre lien. Un instant, s’il vous plaît.">Vérification de votre adresse…</Title></AuthShell>
  return (
    <AuthShell center>
      <StatusIcon tone={success ? 'success' : 'error'}>{success ? <CheckIcon /> : <CircleAlert />}</StatusIcon>
      <Title subtitle={success ? 'Votre adresse est confirmée. Votre compte Yann est prêt.' : status === 'expired' ? 'Ce lien a expiré. Demandez un nouvel e-mail pour continuer.' : 'Ce lien est invalide ou a déjà été utilisé.'}>{success ? 'Adresse vérifiée' : 'Impossible de vérifier ce lien'}</Title>
      <Link className="auth-btn auth-btn--primary" to={success ? '/home' : '/verify-email'}>{success ? 'Continuer vers Yann' : 'Demander un nouveau lien'}</Link>
    </AuthShell>
  )
}

export function WelcomeFinalPage() {
  const { me } = useMe(); const navigate = useNavigate()
  return (
    <AuthShell step={4} back={false} center>
      <img className="auth-final-logo" src={logoOfficiel} alt="" width={72} height={54} />
      <div className="auth-preview auth-preview--center"><div className="auth-avatar">{initialsOf(me?.name)}</div><div><p className="auth-preview__name">{me?.name}</p><p className="auth-preview__handle">@{me?.username || ''}</p></div></div>
      <Title subtitle="Votre profil est prêt. Place aux rencontres et aux découvertes.">{`Bienvenue sur Yann${me?.firstName ? `, ${me.firstName}` : ''}`}</Title>
      <div className="auth-group auth-group--10">
        <Link className="auth-btn auth-btn--primary" to="/referral">Continuer</Link>
        <TextButton onClick={() => navigate('/profile')}>Voir mon profil</TextButton>
      </div>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false); const [email, setEmail] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault(); setLoading(true); setError('')
    const fb = await import('../lib/firebase')
    try {
      // Les anciens comptes Yann reçoivent d'abord un compte Firebase, pour que Firebase envoie le lien.
      await api('/auth/firebase/prepare-reset', { method: 'POST', body: JSON.stringify({ email: email.trim() }), suppressAuthEvent: true })
      await fb.sendResetEmail(email)
      setSent(true)
    } catch (reason) {
      const code = (reason as { code?: string })?.code
      if (code === 'auth/user-not-found') setSent(true)
      else setError(reason instanceof ApiError || !code ? (reason instanceof Error ? reason.message : 'Envoi impossible.') : fb.firebaseMessage(reason, 'Envoi impossible.'))
    }
    finally { setLoading(false) }
  }
  return (
    <AuthShell>
      <Title subtitle="Saisissez votre adresse e-mail pour recevoir un lien de récupération.">Mot de passe oublié ?</Title>
      {!sent ? (
        <form onSubmit={submit}>
          <Field label="Adresse e-mail" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" required />
          {error && <Feedback tone="error">{error}</Feedback>}
          <PrimaryButton disabled={!email.trim() || loading}>Envoyer le lien</PrimaryButton>
          <Link className="auth-btn auth-btn--text" to="/login">Retour à la connexion</Link>
        </form>
      ) : (
        <>
          <Feedback tone="success">Si un compte existe avec cette adresse, un lien de réinitialisation vient d’être envoyé. Pensez à regarder dans les courriers indésirables.</Feedback>
          <Link className="auth-btn auth-btn--secondary" to="/login">Retour à la connexion</Link>
        </>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams(); const oobCode = params.get('oobCode') || ''; const token = params.get('token') || oobCode; const navigate = useNavigate()
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const valid = useMemo(() => password.length >= 12 && password === confirm, [password, confirm])
  const [error, setError] = useState(''); const [done, setDone] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('')
    if (oobCode) {
      // Lien envoyé par Firebase (page d'action personnalisée).
      const fb = await import('../lib/firebase')
      try { await fb.confirmReset(oobCode, password); setDone(true); window.setTimeout(() => navigate('/login'), 1500) }
      catch (reason) { setError(fb.firebaseMessage(reason, 'Lien invalide ou expiré.')) }
      return
    }
    try { await api('/auth/password/reset', { method: 'POST', body: JSON.stringify({ token, password }), suppressAuthEvent: true }); setDone(true); window.setTimeout(() => navigate('/login'), 1500) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Lien invalide ou expiré.') }
  }
  return (
    <AuthShell>
      <StatusIcon><KeyRound /></StatusIcon><Title subtitle="Choisissez un mot de passe que vous n’utilisez sur aucun autre service.">Sécurisez votre compte</Title>
      {done && <Feedback tone="success">Mot de passe enregistré. Vous pouvez vous connecter.</Feedback>}
      {error && <Feedback tone="error">{error}</Feedback>}
      {!token && <Feedback tone="error">Ce lien est incomplet. Demandez un nouvel e-mail depuis « Mot de passe oublié ».</Feedback>}
      <form onSubmit={submit}><PasswordField label="Nouveau mot de passe" name="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={12} required hint="Au moins 12 caractères." /><PasswordField label="Confirmer" name="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={confirm && confirm !== password ? 'Les mots de passe sont différents.' : undefined} required /><PrimaryButton disabled={!valid}>Enregistrer le mot de passe</PrimaryButton></form>
    </AuthShell>
  )
}

function StatusIcon({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'success' | 'error' }) { return <div className={`auth-status auth-status--${tone}`}>{children}</div> }

function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const navigate = useNavigate()
  // Google Identity Services prêt avant le clic (sur téléphone, la fenêtre doit s'ouvrir tout de suite).
  useEffect(() => { void import('../lib/firebase').then((m) => m.preloadGoogle()).catch(() => undefined) }, [])
  async function connect() {
    try {
      const fb = await import('../lib/firebase')
      const { user } = await fb.signInWithGoogle().catch((reason) => { throw new Error(fb.firebaseMessage(reason, 'Connexion Google impossible.')) })
      const [firstName, ...rest] = (user.displayName || '').split(' ')
      await sessionFromFirebase(user, { firstName: firstName || undefined, lastName: rest.join(' ') || undefined })
      const me = await fetchMe().catch(() => null)
      // Compte neuf : mêmes étapes que l'inscription par e-mail (profil, règles, pseudo). Compte existant : fil.
      navigate(me && !me.username ? '/onboarding' : '/home')
    } catch (reason) { onError(reason instanceof Error ? reason.message : 'Connexion Google impossible.') }
  }
  return <SecondaryButton type="button" onClick={connect}>Continuer avec Google</SecondaryButton>
}

/** Page d'action Firebase (/auth/action) : confirmation d'adresse ou nouveau mot de passe. */
export function FirebaseActionPage() {
  const [params] = useSearchParams()
  const mode = params.get('mode'); const code = params.get('oobCode') || ''
  const [state, setState] = useState<'checking' | 'done' | 'error'>('checking'); const [message, setMessage] = useState('')
  useEffect(() => {
    if (mode !== 'verifyEmail') return
    void import('../lib/firebase').then(async (fb) => {
      try { await fb.applyCode(code); setState('done') } catch (reason) { setState('error'); setMessage(fb.firebaseMessage(reason, 'Ce lien est invalide ou a déjà été utilisé.')) }
    })
  }, [mode, code])
  if (mode === 'resetPassword') return <ResetPasswordPage />
  if (mode !== 'verifyEmail') return <AuthShell center><StatusIcon tone="error"><CircleAlert /></StatusIcon><Title subtitle="Ce lien n’est pas reconnu.">Lien invalide</Title><Link className="auth-btn auth-btn--primary" to="/login">Retour à la connexion</Link></AuthShell>
  if (state === 'checking') return <AuthShell center><StatusIcon><img className="spin" src="/brand/auth/loader-circle.svg" alt="" /></StatusIcon><Title subtitle="Un instant, s’il vous plaît.">Vérification de votre adresse…</Title></AuthShell>
  const ok = state === 'done'
  return (
    <AuthShell center>
      <StatusIcon tone={ok ? 'success' : 'error'}>{ok ? <CheckIcon /> : <CircleAlert />}</StatusIcon>
      <Title subtitle={ok ? 'Votre adresse est confirmée. Revenez sur la page d’inscription ou connectez-vous.' : message}>{ok ? 'Adresse vérifiée' : 'Impossible de vérifier ce lien'}</Title>
      <Link className="auth-btn auth-btn--primary" to={readPending() ? '/verify-email' : '/login'}>Continuer</Link>
    </AuthShell>
  )
}

export function AuthCallbackPage() {
  return <main className="launch"><div className="oauth-result"><CircleAlert/><p>Cette ancienne URL de retour n’est plus utilisée.</p><Link to="/login">Retour à la connexion</Link></div></main>
}
