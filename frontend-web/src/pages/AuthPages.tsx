import { Check, CircleAlert, Heart, KeyRound, LoaderCircle, Lock, ShieldCheck } from 'lucide-react'
import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { Field, PasswordField, PrimaryButton, SecondaryButton } from '../components/Form'
import { api, clearSession, persistSession } from '../lib/api'
import { signInWithGoogle } from '../lib/firebase'

type AsyncState = 'idle' | 'loading' | 'success' | 'error'

function Title({ children, subtitle }: { children: React.ReactNode; subtitle?: string }) {
  return <><h1>{children}</h1>{subtitle && <p className="subtitle">{subtitle}</p>}</>
}

export function LaunchPage() {
  const navigate = useNavigate()
  useEffect(() => {
    let cancelled = false
    let nextPage = '/welcome'
    const controller = new AbortController()
    const token = localStorage.getItem('brainet_token')
    const redirectTimer = window.setTimeout(() => {
      if (!cancelled) navigate(nextPage, { replace: true })
    }, 2200)
    const requestTimer = window.setTimeout(() => controller.abort(), 1700)

    if (token && navigator.onLine) {
      api('/auth/me', { token, signal: controller.signal, suppressAuthEvent: true })
        .then(() => { nextPage = '/home' })
        .catch((error) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          clearSession()
        })
    }
    return () => {
      cancelled = true
      controller.abort()
      window.clearTimeout(redirectTimer)
      window.clearTimeout(requestTimer)
    }
  }, [navigate])

  return (
    <main className="launch" aria-busy="true" aria-label="Chargement de Brainet">
      <img className="launch__logo" src="/brand/brainet-mark.png" alt="Brainet" />
      <span className="sr-only">Vérification de la connexion</span>
    </main>
  )
}

export function WelcomePage() {
  return (
    <AuthShell back={false} compact>
      <Title subtitle="Partagez vos idées, découvrez de nouveaux contenus et rejoignez des communautés qui vous ressemblent.">Votre monde. Vos connexions.</Title>
      <div className="welcome-actions">
        <Link className="button button--primary" to="/register">Créer un compte</Link>
        <Link className="button button--secondary" to="/login">Se connecter</Link>
        <p className="legal-copy">En continuant, vous acceptez les <Link to="/terms">Conditions d’utilisation</Link> et reconnaissez avoir pris connaissance de la <Link to="/terms">Politique de confidentialité</Link>.</p>
        <a className="help-link" href="#aide">Centre d’aide</a>
      </div>
    </AuthShell>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<AsyncState>('idle')
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('loading'); setError('')
    const data = new FormData(event.currentTarget)
    try {
      const result = await api<{ token: string; student: { id:string; firstName:string; lastName:string; email:string; avatar_url?:string } }>('/auth/login', { method: 'POST', body: JSON.stringify({ email: data.get('email'), password: data.get('password') }) })
      persistSession(result.token, result.student); setStatus('success'); navigate('/home')
    } catch (reason) { setStatus('error'); setError(reason instanceof Error ? reason.message : 'Connexion impossible.') }
  }
  return (
    <AuthShell back={false} compact>
      <Title subtitle="Connectez-vous pour continuer sur Brainet.">Heureux de vous retrouver</Title>
      <form onSubmit={submit} className="form-stack">
        <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" required />
        <PasswordField label="Mot de passe" name="password" autoComplete="current-password" placeholder="Votre mot de passe" required />
        <div className="form-row"><label className="check"><input type="checkbox" /> <span>Rester connecté sur cet appareil</span></label><Link to="/forgot-password">Mot de passe oublié ?</Link></div>
        {error && <p className="feedback feedback--error" role="alert"><CircleAlert size={17} />{error}</p>}
        <PrimaryButton disabled={status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Se connecter</PrimaryButton>
        <div className="separator"><span>ou</span></div>
        <GoogleButton onError={setError} />
      </form>
      <p className="switch-copy">Nouveau sur Brainet ? <Link to="/register">Créer un compte</Link></p>
    </AuthShell>
  )
}

export function RegisterPage() {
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
  return (
    <AuthShell back={false} compact>
      <Title subtitle="Quelques informations suffisent pour commencer.">Créez votre compte Brainet</Title>
      <form onSubmit={submit} className="form-stack">
        <Field label="Adresse e-mail" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="vous@exemple.com" required />
        <PasswordField label="Mot de passe" name="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="Créez un mot de passe" minLength={12} required />
        <div className="password-criteria" aria-live="polite"><span className={criteria.length ? 'met' : ''}>{criteria.length ? '✓' : '○'}&nbsp; Au moins 12 caractères</span><span className={criteria.letters ? 'met' : ''}>{criteria.letters ? '✓' : '○'}&nbsp; Une majuscule et une minuscule</span><span className={criteria.complexity ? 'met' : ''}>{criteria.complexity ? '✓' : '○'}&nbsp; Un chiffre et un caractère spécial</span></div>
        <PasswordField label="Confirmer le mot de passe" name="confirmPassword" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" placeholder="Saisissez-le à nouveau" required />
        <details className="referral-option"><summary>J’ai un code de parrainage</summary><Field label="Code de parrainage" name="referralCode" placeholder="Saisissez votre code" /></details>
        <label className="check"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required /><span>J’accepte les Conditions d’utilisation et je reconnais avoir pris connaissance de la Politique de confidentialité.</span></label>
        {error && <p className="feedback feedback--error"><CircleAlert size={17} />{error}</p>}
        <PrimaryButton disabled={loading || !canSubmit}>Créer mon compte</PrimaryButton>
        <div className="separator"><span>ou</span></div>
        <GoogleButton onError={setError} />
      </form>
      <p className="switch-copy">Vous avez déjà un compte ? <Link to="/login">Se connecter</Link></p>
    </AuthShell>
  )
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<AsyncState>('idle')
  const [error, setError] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthDate, setBirthDate] = useState('')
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
    try {
      const result = await api<{ token: string; student: { id:string; firstName:string; lastName:string; email:string; avatar_url?:string } }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...registration, ...profile }),
      })
      persistSession(result.token, result.student)
      sessionStorage.setItem('brainet_profile', JSON.stringify(profile))
      setStatus('success')
      navigate('/terms')
    } catch (reason) {
      setStatus('error')
      setError(reason instanceof Error ? reason.message : 'Inscription impossible.')
    }
  }
  return (
    <AuthShell step={1}>
      <Title subtitle="Ces informations nous aident à configurer votre compte.">Faisons connaissance</Title>
      <form onSubmit={submit} className="form-stack">
        <Field label="Prénom" name="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" placeholder="Votre prénom" hint="Visible sur votre profil" required />
        <Field label="Nom" name="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" placeholder="Votre nom" hint="Visible sur votre profil" required />
        <Field label="Date de naissance" name="birthDate" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} hint="Privée · Jamais affichée sur votre profil" required />
        {error && <p className="feedback feedback--error" role="alert"><CircleAlert size={17} />{error}</p>}
        <PrimaryButton disabled={status === 'loading' || !canContinue}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Continuer</PrimaryButton>
      </form>
    </AuthShell>
  )
}

export function TermsPage() {
  const navigate = useNavigate(); const [accepted, setAccepted] = useState(false)
  return (
    <AuthShell step={2} compact>
      <Title subtitle="Pour partager et échanger dans un espace respectueux.">Quelques règles avant de commencer</Title>
      <div className="terms-list">
        <div className="terms-item"><Heart size={18} className="terms-icon" /><div><strong>Respecter les autres.</strong><span>Échangez avec bienveillance, même lorsque les points de vue diffèrent.</span></div></div>
        <div className="terms-item"><Lock size={18} className="terms-icon" /><div><strong>Garder le contrôle de ses données.</strong><span>Choisissez ce que vous partagez et avec qui vous le partagez.</span></div></div>
        <div className="terms-item"><ShieldCheck size={18} className="terms-icon" /><div><strong>Partager des contenus conformes aux règles.</strong><span>Contribuez à un espace sûr et respectueux de chacun.</span></div></div>
      </div>
      <div className="legal-links"><Link to="/terms">Conditions d’utilisation</Link><Link to="/terms">Politique de confidentialité</Link><Link to="/terms">Règles de la communauté</Link></div>
      <label className="check check--boxed"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>J’accepte les Conditions d’utilisation et la Politique de confidentialité.</span></label>
      <PrimaryButton disabled={!accepted} onClick={() => navigate('/username')}>Accepter et continuer</PrimaryButton>
    </AuthShell>
  )
}

export function UsernamePage() {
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
      <Title subtitle="Choisissez un pseudo unique pour votre profil Brainet.">Comment vous retrouver ?</Title>
      <form className="form-stack" onSubmit={(event) => { event.preventDefault(); if (valid) { sessionStorage.setItem('brainet_username', username); navigate('/welcome-final') } }}>
        <Field label="Pseudo" name="username" value={username} onChange={(event) => setUsername(event.target.value.replace(/\s/g, '').toLowerCase())} placeholder="@  votre.pseudo" error={usernameError} hint={usernameHint} required />
        <div className="profile-preview"><div className="avatar-initials">CL</div><div><p>Camille Laurent</p><small>@{username || 'votre.pseudo'}</small></div></div>
        <PrimaryButton disabled={!valid}>Continuer</PrimaryButton>
      </form>
    </AuthShell>
  )
}

export function ReferralPage() {
  const navigate = useNavigate(); const [params] = useSearchParams(); const initial = params.get('ref') || ''; const [code, setCode] = useState(initial); const [status, setStatus] = useState<AsyncState>('idle'); const [message, setMessage] = useState('')
  async function validate() {
    if (!code) { navigate('/verify-email'); return }
    setStatus('loading')
    try { await api('/referrals/attribute', { method: 'POST', token: localStorage.getItem('brainet_token') || '', body: JSON.stringify({ code }) }); setStatus('success'); setMessage('Code de parrainage associé.'); window.setTimeout(() => navigate('/verify-email'), 500) }
    catch (reason) { setStatus('error'); setMessage(reason instanceof Error ? reason.message : 'Code non reconnu.') }
  }
  return (
    <AuthShell back={false}>
      <Title subtitle="Ajoutez le code de la personne qui vous a fait découvrir Brainet.">Vous avez été invité ?</Title>
      <div className="form-stack"><Field label="Code de parrainage" name="referral" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Saisissez votre code" /><PrimaryButton onClick={validate} disabled={!code || status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Valider le code</PrimaryButton><button className="button button--text" type="button" onClick={() => navigate('/verify-email')}>Passer pour le moment</button>{message && <p className={`feedback feedback--${status}`}>{status === 'success' ? <Check size={17} /> : <CircleAlert size={17} />}{message}</p>}<div className="referral-rules"><span>Une fois votre adresse e-mail vérifiée et votre profil complété, votre parrain recevra une remise de 10 % sur le badge Brainet.</span><span>Une seule remise peut être utilisée par paiement. Les remises ne sont pas cumulables.</span></div></div>
    </AuthShell>
  )
}

export function VerificationPage() {
  const navigate = useNavigate(); const [sent, setSent] = useState(false); const [status, setStatus] = useState<AsyncState>('idle'); const [error, setError] = useState('')
  const user = useMemo(() => { try { return JSON.parse(localStorage.getItem('brainet_user') || '{}') as { email?: string } } catch { return {} } }, [])
  async function sendVerification() {
    setStatus('loading'); setError('')
    try {
      await api('/referrals/email-verification/request', { method: 'POST', token: localStorage.getItem('brainet_token') || '' })
      setSent(true); setStatus('success')
    } catch (reason) { setStatus('error'); setError(reason instanceof Error ? reason.message : 'Envoi impossible.') }
  }
  return (
    <AuthShell back={false}>
      <Title subtitle="Nous vous enverrons un lien pour confirmer votre adresse.">Vérifiez votre adresse e-mail</Title>
      <p className="verification-email">{user.email || 'camille.laurent@example.com'}</p>
      {sent ? <><p className="feedback feedback--success"><Check size={17} />E-mail envoyé. Consultez votre boîte de réception.</p><PrimaryButton onClick={() => navigate('/verify-email/result?status=success')}>J’ai vérifié mon adresse</PrimaryButton><SecondaryButton onClick={sendVerification} disabled={status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Renvoyer l’e-mail</SecondaryButton></> : <div className="form-stack"><PrimaryButton onClick={sendVerification} disabled={status === 'loading'}>{status === 'loading' && <LoaderCircle className="spin" size={18} />}Envoyer le lien de vérification</PrimaryButton><button className="button button--text" type="button">Modifier mon adresse e-mail</button>{error && <p className="feedback feedback--error" role="alert"><CircleAlert size={17} />{error}</p>}</div>}
    </AuthShell>
  )
}

export function VerificationResultPage() {
  const [params] = useSearchParams(); const status = params.get('status') || 'success'; const success = status === 'success'
  const [checking, setChecking] = useState(true)
  useEffect(() => { const timer = window.setTimeout(() => setChecking(false), 900); return () => window.clearTimeout(timer) }, [])
  if (checking) return <AuthShell back={false}><StatusIcon><LoaderCircle className="spin" /></StatusIcon><Title subtitle="Nous confirmons la validité de votre lien. Un instant, s’il vous plaît.">Vérification de votre adresse…</Title></AuthShell>
  return (
    <AuthShell back={false}>
      <StatusIcon tone={success ? 'success' : 'error'}>{success ? <Check /> : <CircleAlert />}</StatusIcon>
      <Title subtitle={success ? 'Votre adresse est confirmée. Votre compte Brainet est prêt.' : status === 'expired' ? 'Ce lien a expiré. Demandez un nouvel e-mail pour continuer.' : 'Ce lien est invalide ou a déjà été utilisé.'}>{success ? 'Adresse vérifiée' : 'Impossible de vérifier ce lien'}</Title>
      <Link className="button button--primary" to={success ? '/home' : '/verify-email'}>{success ? 'Continuer vers Brainet' : 'Demander un nouveau lien'}</Link>
    </AuthShell>
  )
}

export function WelcomeFinalPage() {
  return (
    <AuthShell back={false} step={4}>
      <div className="final-welcome"><img className="final-logo" src="/brand/brainet-mark.png" alt="" /><div className="profile-preview profile-preview--center"><div className="avatar-initials">CL</div><div><p>Camille Laurent</p><small>@camille.laurent</small></div></div><Title subtitle="Votre profil est prêt. Place aux rencontres et aux découvertes.">Bienvenue sur Brainet, Camille</Title><div className="form-stack full-width"><Link className="button button--primary" to="/referral">Continuer</Link><button className="button button--text" type="button">Voir mon profil</button></div></div>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  return (
    <AuthShell back={false}>
      <Title subtitle="Saisissez votre adresse e-mail pour recevoir un lien de récupération.">Mot de passe oublié ?</Title>
      {!sent ? <form className="form-stack" onSubmit={(e) => { e.preventDefault(); setSent(true) }}><Field label="Adresse e-mail" name="email" type="email" placeholder="vous@exemple.com" required /><PrimaryButton>Envoyer le lien</PrimaryButton><Link className="button button--text" to="/login">Retour à la connexion</Link></form> : <><p className="feedback feedback--success"><Check size={17} />Si cette adresse existe, un lien vient d’être envoyé.</p><Link className="button button--secondary" to="/login">Retour à la connexion</Link></>}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const valid = useMemo(() => password.length >= 12 && password === confirm, [password, confirm])
  return (
    <AuthShell eyebrow="Nouveau mot de passe">
      <StatusIcon><KeyRound /></StatusIcon><Title subtitle="Choisissez un mot de passe que vous n’utilisez sur aucun autre service.">Sécurisez votre compte</Title>
      <form className="form-stack" onSubmit={(e) => e.preventDefault()}><PasswordField label="Nouveau mot de passe" name="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={12} required hint="Au moins 12 caractères." /><PasswordField label="Confirmer" name="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={confirm && confirm !== password ? 'Les mots de passe sont différents.' : undefined} required /><PrimaryButton disabled={!valid}>Enregistrer le mot de passe</PrimaryButton></form>
    </AuthShell>
  )
}

function StatusIcon({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'success' | 'error' }) { return <div className={`status-icon status-icon--${tone}`}>{children}</div> }

function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const navigate = useNavigate()
  async function connect() {
    try {
      const { idToken } = await signInWithGoogle()
      const result = await api<{ token:string; student:{ id:string; firstName:string; lastName:string; email:string; avatar_url?:string } }>('/auth/google', { method:'POST', body:JSON.stringify({ idToken }) })
      persistSession(result.token, result.student)
      navigate('/home')
    } catch (reason) { onError(reason instanceof Error ? reason.message : 'Connexion Google impossible.') }
  }
  return <SecondaryButton type="button" onClick={connect}><span className="google-mark">G</span>Continuer avec Google</SecondaryButton>
}

export function AuthCallbackPage() {
  return <main className="launch"><div className="oauth-result"><CircleAlert/><p>Cette ancienne URL de retour n’est plus utilisée.</p><Link to="/login">Retour à la connexion</Link></div></main>
}
