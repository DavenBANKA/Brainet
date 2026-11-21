/**
 * Écrans d'accès A001–A012, fidèles au Figma « Brainet Administration design ».
 * Chaque état de la maquette correspond à une réponse réelle du serveur (codes d'erreur stables).
 */
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, CircleAlert, CircleCheck, Folder, Link2, LockKeyhole, Mail, MessagesSquare, Shield, ShieldAlert, ShieldCheck } from 'lucide-react'
import { api, authToken, clearToken, login, logout, verifyCode, type Admin, type ApiError } from '../lib/api'
import { Button, Checkbox, CodeInput, Field, LinkButton, Lucide, PasswordField, Spinner, useCountdown } from '../components/ui'

const LAST_EMAIL = 'brainet_admin_email'
const SUPPORT_MAIL = 'mailto:support@brainet.com'
const mask = (email = '') => { const [a, d] = email.split('@'); return d ? `${a.slice(0, 1)}•••@${d}` : '' }
const rememberEmail = (email: string) => localStorage.setItem(LAST_EMAIL, email)
export const lastEmail = () => localStorage.getItem(LAST_EMAIL) || ''

/* ------------------------------------------------------------------ */
export function AccessLayout({ children, subtitle = 'Administration · Accès sécurisé' }: { children: ReactNode; subtitle?: string }) {
  // Écrans d’accès à l’échelle 1:1 du Figma (pas de réduction) : logo, textes et champs gardent leurs tailles exactes.
  return (
    <main className="access">
      <div className="access__brand">
        <img src={`${import.meta.env.BASE_URL}brand/figma/logo-officiel.png`} alt="" />
        <p>Brainet Admin<small>{subtitle}</small></p>
      </div>
      <section className="access__column">{children}</section>
    </main>
  )
}

const Title = ({ children }: { children: ReactNode }) => <h1 className="access__title">{children}</h1>
const Text = ({ children }: { children: ReactNode }) => <p className="access__text">{children}</p>
const Status = ({ tone, children }: { tone?: 'error' | 'success'; children: ReactNode }) => <p className={`access__status${tone ? ` is-${tone}` : ''}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</p>
const BigIcon = ({ icon }: { icon: typeof Mail }) => <Lucide icon={icon} size={32} className="access__icon" />
const Wait = () => <div className="access__wait"><Spinner /> Veuillez patienter…</div>
const help = () => { window.location.href = SUPPORT_MAIL }

/* Où aller après une connexion réussie. */
function afterLogin(navigate: ReturnType<typeof useNavigate>, needsRules: boolean) {
  navigate(needsRules ? '/premiere-connexion' : '/espace', { replace: true })
}
function accountRoute(code?: string) {
  const etat = code === 'ACCOUNT_DISABLED' ? 'desactive' : code === 'ACCOUNT_REVIEW' ? 'examen' : 'suspendu'
  return `/compte-indisponible?etat=${etat}`
}

/* A001 — Lancement ------------------------------------------------- */
export function LaunchPage() {
  const navigate = useNavigate()
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!authToken()) return navigate('/connexion', { replace: true })
      try {
        const me = await api<{ admin: Admin }>('/admin/me')
        navigate(me.admin.rulesAcceptedAt ? '/accueil' : '/premiere-connexion', { replace: true })
      } catch (e) {
        const err = e as ApiError
        navigate(err.network ? '/accueil' : '/connexion', { replace: true })
      }
    }, 4000)
    return () => clearTimeout(timer)
  }, [navigate])
  // Symbole seul (A001A) pendant 1 s, puis « Admin » seul pendant 3 s avant l’entrée.
  const [admin, setAdmin] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAdmin(true), 1000); return () => clearTimeout(t) }, [])
  return <main className="launch">{admin
    ? <span key="admin">Admin</span>
    : <img key="logo" src={`${import.meta.env.BASE_URL}brand/figma/logo-officiel.png`} alt="Brainet" />}</main>
}

/* A002 — Connexion -------------------------------------------------- */
export function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState(lastEmail())
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<{ code?: string; message: string } | null>(params.get('motif') === 'session' ? { code: 'REAUTH', message: 'Une nouvelle authentification est nécessaire pour continuer.' } : null)
  const locked = error?.code === 'ADMIN_LOGIN_LOCKED'

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password || loading || locked) return
    setLoading(true)
    setError(null)
    try {
      const result = await login(email.trim(), password, remember)
      rememberEmail(email.trim().toLowerCase())
      if ('challenge' in result) navigate('/identite', { state: { challenge: result.challenge, remember } })
      else afterLogin(navigate, result.needsRules)
    } catch (e) {
      const err = e as ApiError
      if (err.code?.startsWith('ACCOUNT_')) return navigate(accountRoute(err.code))
      if (err.code === 'MFA_UNAVAILABLE') return navigate('/identite', { state: { unavailable: true, remember } })
      setError({
        code: err.code,
        message: err.network ? 'La connexion est momentanément indisponible. Réessayez.'
          : err.code === 'ADMIN_LOGIN_LOCKED' ? 'La connexion est temporairement bloquée après plusieurs tentatives. Utilisez la récupération ou contactez l’assistance.'
          : 'Les informations saisies ne permettent pas de vous connecter.',
      })
    } finally {
      setLoading(false)
    }
  }

  const tone = error && error.code !== 'REAUTH' && !locked ? 'error' : undefined
  return (
    <AccessLayout>
      <Title>Connexion administrateur</Title>
      <Text>Accédez à la supervision sécurisée de Brainet.</Text>
      {error && <Status tone={tone}>{error.message}</Status>}
      <form id="login" className="access__form" onSubmit={submit} noValidate>
        <Field label="Adresse e-mail professionnelle" type="email" autoComplete="username" placeholder="nom@entreprise.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading || locked} />
        <PasswordField label="Mot de passe" autoComplete="current-password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading || locked} />
      </form>
      <Checkbox checked={remember} onChange={setRemember} disabled={loading || locked}>Rester connecté sur cet appareil</Checkbox>
      <div className="access__actions">
        <Button form="login" type="submit" disabled={!email.trim() || !password || locked} loading={loading} loadingLabel="Connexion sécurisée…">Se connecter</Button>
        <LinkButton onClick={() => navigate('/recuperation', { state: { email } })}>Mot de passe oublié ?</LinkButton>
        <LinkButton onClick={help}>{locked ? 'Contacter l’assistance' : 'Besoin d’aide ?'}</LinkButton>
      </div>
    </AccessLayout>
  )
}

/* A003 / A004 — Code de vérification -------------------------------- */
type Challenge = { id: string; destination: string; resendInSeconds: number }
export function VerifyPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state || {}) as { challenge?: Challenge; remember?: boolean; unavailable?: boolean }
  const [challenge, setChallenge] = useState<Challenge | undefined>(state.challenge)
  const [code, setCode] = useState('')
  const [phase, setPhase] = useState<'input' | 'checking' | 'valid' | 'invalid' | 'expired' | 'used' | 'locked' | 'unavailable'>(state.unavailable ? 'unavailable' : 'input')
  const [resending, setResending] = useState(false)
  const timer = useCountdown(challenge?.resendInSeconds ?? 45)
  const [next, setNext] = useState<() => void>(() => () => navigate('/espace', { replace: true }))

  useEffect(() => { if (!challenge && !state.unavailable) navigate('/connexion', { replace: true }) }, [challenge, state.unavailable, navigate])

  async function check(event?: FormEvent) {
    event?.preventDefault()
    if (!challenge || code.length !== 6) return
    setPhase('checking')
    try {
      const result = await verifyCode(challenge.id, code, Boolean(state.remember))
      setNext(() => () => afterLogin(navigate, result.needsRules))
      setPhase('valid')
    } catch (e) {
      const err = e as ApiError
      setCode('')
      if (err.code?.startsWith('ACCOUNT_')) return navigate(accountRoute(err.code))
      setPhase(err.network || err.code === 'MFA_UNAVAILABLE' ? 'unavailable' : err.code === 'CODE_EXPIRED' ? 'expired' : err.code === 'CODE_USED' ? 'used' : err.code === 'CODE_LOCKED' ? 'locked' : 'invalid')
    }
  }

  async function resend() {
    if (!challenge) return navigate('/connexion')
    setResending(true)
    try {
      const result = await api<{ resendInSeconds: number; destination: string }>('/admin/auth/verify/resend', { method: 'POST', body: JSON.stringify({ challengeId: challenge.id }) })
      setChallenge({ ...challenge, destination: result.destination, resendInSeconds: result.resendInSeconds })
      timer.restart(result.resendInSeconds)
      setPhase('input')
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'CODE_RESEND_WAIT') timer.restart(Number(err.data?.retryAfterSeconds) || 45)
      else setPhase(err.code === 'CODE_LOCKED' ? 'locked' : 'unavailable')
    } finally {
      setResending(false)
    }
  }

  const toLogin = <LinkButton onClick={() => navigate('/connexion')}>Retour à la connexion</LinkButton>
  const otherMethod = <LinkButton onClick={help}>Utiliser une autre méthode</LinkButton>

  if (phase === 'valid') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={ShieldCheck} />
      <Title>Confirmez votre identité</Title>
      <Text>Saisissez le code de sécurité pour continuer.</Text>
      <Status tone="success">Votre identité a été confirmée.</Status>
      <Button onClick={next}>Continuer</Button>
    </AccessLayout>
  )
  if (phase === 'locked') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={LockKeyhole} />
      <Title>Vérification temporairement bloquée</Title>
      <Text>La vérification ne peut pas continuer pour le moment.</Text>
      <div className="access__actions">
        <Button variant="secondary" onClick={() => navigate('/connexion')}>Retour à la connexion</Button>
        <LinkButton onClick={help}>Contacter l’assistance</LinkButton>
      </div>
    </AccessLayout>
  )
  if (phase === 'expired' || phase === 'used') return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>{phase === 'expired' ? 'Ce code a expiré' : 'Ce code a déjà été utilisé'}</Title>
      <Text>{phase === 'expired' ? 'Demandez un nouveau code pour continuer.' : 'Demandez un nouveau code pour confirmer votre identité.'}</Text>
      <CodeInput value="" onChange={() => {}} disabled />
      <div className="access__actions">
        <Button onClick={phase === 'expired' ? resend : () => navigate('/connexion')} loading={resending}>Envoyer un nouveau code</Button>
        {toLogin}
      </div>
    </AccessLayout>
  )
  const invalid = phase === 'invalid'
  return (
    <AccessLayout subtitle="Accès sécurisé">
      {invalid && <BigIcon icon={CircleAlert} />}
      <Title>{invalid ? 'Code incorrect' : 'Confirmez votre identité'}</Title>
      <Text>{invalid ? 'Vérifiez le code puis réessayez.' : 'Saisissez le code de sécurité pour continuer.'}</Text>
      {phase === 'unavailable' ? <Status tone="error">Le service de vérification est momentanément indisponible. Réessayez.</Status>
        : invalid ? <Status tone="error">Le code saisi n’est pas valide.</Status>
        : challenge && <Status>Code envoyé à {challenge.destination}</Status>}
      <form id="verify" onSubmit={check}>
        <CodeInput value={code} onChange={(v) => { setCode(v); if (invalid) setPhase('input') }} disabled={phase === 'checking' || phase === 'unavailable'} />
      </form>
      {phase === 'input' && timer.left > 0 && <p className="access__note">Nouveau code disponible dans {timer.label}</p>}
      <div className="access__actions">
        {phase === 'unavailable'
          ? <Button onClick={() => navigate('/connexion')}>Réessayer</Button>
          : <Button form="verify" type="submit" disabled={code.length !== 6} loading={phase === 'checking'} loadingLabel="Vérification en cours…">{invalid ? 'Réessayer' : 'Vérifier'}</Button>}
        {phase !== 'unavailable' && <LinkButton onClick={resend} disabled={timer.left > 0 || resending}>{invalid ? 'Renvoyer un code' : 'Renvoyer le code'}</LinkButton>}
        {otherMethod}
        {!invalid && toLogin}
      </div>
    </AccessLayout>
  )
}

/* A005 — Mot de passe oublié ---------------------------------------- */
export function ForgotPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(((location.state as { email?: string } | null)?.email) || '')
  const [phase, setPhase] = useState<'input' | 'invalid' | 'sending' | 'error' | 'limited'>('input')
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setPhase('invalid')
    setPhase('sending')
    try {
      const result = await api<{ destination: string }>('/admin/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email: email.trim() }) })
      navigate('/lien-envoye', { state: { email: email.trim(), destination: result.destination } })
    } catch (e) {
      const err = e as ApiError
      setPhase(err.code === 'EMAIL_INVALID' ? 'invalid' : err.code === 'RESET_LIMIT' ? 'limited' : 'error')
    }
  }
  const disabled = phase === 'sending' || phase === 'limited'
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Mot de passe oublié ?</Title>
      <Text>Saisissez votre adresse e-mail d’administration pour recevoir un lien sécurisé.</Text>
      {phase === 'error' && <Status tone="error">Le lien n’a pas pu être envoyé. Réessayez.</Status>}
      {phase === 'limited' && <Status>L’envoi est temporairement indisponible après plusieurs demandes. Réessayez ultérieurement ou contactez l’assistance.</Status>}
      <form id="forgot" onSubmit={submit} noValidate>
        <Field label="Adresse e-mail" type="email" autoComplete="username" placeholder="nom@entreprise.com" value={email} onChange={(e) => { setEmail(e.target.value); if (phase === 'invalid') setPhase('input') }} invalid={phase === 'invalid'} hint={phase === 'invalid' ? 'Saisissez une adresse e-mail valide.' : undefined} disabled={disabled} />
      </form>
      <div className="access__actions">
        <Button form="forgot" type="submit" disabled={!email.trim() || phase === 'invalid' || phase === 'limited'} loading={phase === 'sending'} loadingLabel="Envoi du lien…">Envoyer le lien</Button>
        <LinkButton onClick={() => navigate('/connexion')}>Retour à la connexion</LinkButton>
        {phase === 'limited' && <LinkButton onClick={help}>Contacter l’assistance</LinkButton>}
      </div>
    </AccessLayout>
  )
}

/* A006 — Lien envoyé ----------------------------------------------- */
export function MailSentPage() {
  const navigate = useNavigate()
  const { email = '', destination = '' } = (useLocation().state || {}) as { email?: string; destination?: string }
  const timer = useCountdown(60)
  const [phase, setPhase] = useState<'idle' | 'sending' | 'failed'>('idle')
  async function resend() {
    if (!email) return navigate('/recuperation')
    setPhase('sending')
    try {
      await api('/admin/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) })
      timer.restart(60)
      setPhase('idle')
    } catch {
      setPhase('failed')
    }
  }
  const canResend = timer.left <= 0 && phase !== 'sending'
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={Mail} />
      <Title>Consultez votre boîte mail</Title>
      <Text>Si un accès administratif correspond à cette adresse, un lien de récupération sera envoyé.</Text>
      {(destination || email) && <Status>{destination || mask(email)}</Status>}
      {phase === 'failed' && <Status tone="error">Le renvoi n’a pas pu aboutir. Réessayez.</Status>}
      {timer.left > 0 && phase !== 'failed' && <Status>Le renvoi sera disponible lorsque vous pourrez demander un nouveau lien.</Status>}
      <p className="access__note">Pensez à vérifier vos courriers indésirables.</p>
      <div className="access__actions">
        <Button onClick={() => { window.location.href = 'mailto:' }}>Ouvrir ma messagerie</Button>
        <Button variant="secondary" disabled={!canResend} loading={phase === 'sending'} loadingLabel="Renvoi en cours…" onClick={resend}>Renvoyer le lien</Button>
        <LinkButton onClick={() => navigate('/connexion')}>Retour à la connexion</LinkButton>
      </div>
    </AccessLayout>
  )
}

/* A007 — Nouveau mot de passe -------------------------------------- */
const RULES = [(v: string) => v.length >= 12, (v: string) => /[A-Z]/.test(v), (v: string) => /[0-9]/.test(v)]
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('jeton') || ''
  const [link, setLink] = useState<'checking' | 'valid' | 'expired' | 'used' | 'invalid'>('checking')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [phase, setPhase] = useState<'input' | 'policy' | 'mismatch' | 'saving' | 'failed' | 'done'>('input')
  useEffect(() => {
    if (!token) return setLink('invalid')
    api<{ state: 'valid' | 'expired' | 'used' | 'invalid' }>(`/admin/auth/password/reset/${encodeURIComponent(token)}`).then((r) => setLink(r.state)).catch(() => setLink('invalid'))
  }, [token])
  const ok = RULES.every((rule) => rule(password)) && password === confirmation
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!RULES.every((rule) => rule(password))) return setPhase('policy')
    if (password !== confirmation) return setPhase('mismatch')
    setPhase('saving')
    try {
      await api('/admin/auth/password/reset', { method: 'POST', body: JSON.stringify({ token, password, confirmation }) })
      setPhase('done')
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'RESET_EXPIRED') setLink('expired')
      else if (err.code === 'RESET_USED') setLink('used')
      else setPhase(err.code === 'PASSWORD_POLICY' ? 'policy' : err.code === 'PASSWORD_MISMATCH' ? 'mismatch' : 'failed')
    }
  }
  const toLogin = <LinkButton onClick={() => navigate('/connexion')}>Retour à la connexion</LinkButton>
  if (link === 'checking') return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Choisissez un nouveau mot de passe</Title>
      <Text>Nous vérifions votre lien de récupération.</Text>
      <Wait />
      {toLogin}
    </AccessLayout>
  )
  if (link !== 'valid') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={Link2} />
      <Title>{link === 'used' ? 'Ce lien a déjà été utilisé' : 'Ce lien a expiré'}</Title>
      <Text>{link === 'used' ? 'Pour modifier votre mot de passe, demandez un nouveau lien sécurisé.' : 'Demandez un nouveau lien de récupération pour continuer.'}</Text>
      <div className="access__actions">
        <Button onClick={() => navigate('/recuperation')}>Demander un nouveau lien</Button>
        {toLogin}
      </div>
    </AccessLayout>
  )
  if (phase === 'done') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={CircleCheck} />
      <Title>Mot de passe mis à jour</Title>
      <Text>Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</Text>
      <Button onClick={() => navigate('/connexion')}>Se connecter</Button>
    </AccessLayout>
  )
  const saving = phase === 'saving'
  // A007D : la non-correspondance s’affiche dès la saisie de la confirmation.
  const mismatch = phase === 'mismatch' || (phase === 'input' && confirmation.length > 0 && confirmation.length >= password.length && confirmation !== password)
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Choisissez un nouveau mot de passe</Title>
      <Text>Définissez puis confirmez votre nouveau mot de passe.</Text>
      {phase === 'policy' && <Status tone="error">Vérifiez les exigences de votre accès avant de continuer.</Status>}
      {phase === 'failed' && <Status tone="error">Le mot de passe n’a pas pu être enregistré. Réessayez.</Status>}
      {saving && <Status tone="success">Les mots de passe correspondent. Les exigences de sécurité sont remplies.</Status>}
      <form id="reset" className="access__form" onSubmit={submit} noValidate>
        <PasswordField label="Nouveau mot de passe" autoComplete="new-password" placeholder="Mot de passe" value={password} onChange={(e) => { setPassword(e.target.value); if (phase !== 'input') setPhase('input') }} invalid={phase === 'policy'} hint={phase === 'policy' ? 'Ce mot de passe ne respecte pas les exigences de sécurité.' : undefined} disabled={saving} />
        <PasswordField label="Confirmer le mot de passe" autoComplete="new-password" placeholder="Mot de passe" value={confirmation} onChange={(e) => { setConfirmation(e.target.value); if (phase !== 'input') setPhase('input') }} invalid={mismatch} hint={mismatch ? 'Les mots de passe ne correspondent pas.' : undefined} disabled={saving} />
      </form>
      {phase === 'input' && !mismatch && <p className="access__note">Les exigences de mot de passe seront affichées selon la politique de sécurité de votre accès.</p>}
      <div className="access__actions">
        <Button form="reset" type="submit" disabled={(!ok && phase === 'input') || mismatch} loading={saving} loadingLabel="Enregistrement en cours…">Enregistrer le mot de passe</Button>
        {phase === 'input' && !mismatch && toLogin}
      </div>
    </AccessLayout>
  )
}

/* A008 — Session expirée / fermée ----------------------------------- */
export function SessionPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const closed = params.get('etat') === 'fermee'
  const email = lastEmail()
  const [password, setPassword] = useState('')
  const [phase, setPhase] = useState<'input' | 'checking' | 'error' | 'done'>('input')
  const [needsRules, setNeedsRules] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!password || !email) return
    setPhase('checking')
    try {
      const result = await login(email, password, false)
      if ('challenge' in result) return navigate('/identite', { state: { challenge: result.challenge, remember: false } })
      setNeedsRules(result.needsRules)
      setPhase('done')
    } catch (e) {
      const err = e as ApiError
      if (err.code?.startsWith('ACCOUNT_')) return navigate(accountRoute(err.code))
      setPhase('error')
    }
  }
  if (closed || !email) return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={LockKeyhole} />
      <Title>Votre session est fermée</Title>
      <Text>Connectez-vous à nouveau pour accéder à l’administration.</Text>
      <div className="access__actions">
        <Button onClick={() => navigate('/connexion')}>Se connecter</Button>
        <LinkButton onClick={help}>Besoin d’aide ?</LinkButton>
      </div>
    </AccessLayout>
  )
  if (phase === 'done') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={ShieldCheck} />
      <Title>Identité confirmée</Title>
      <Text>Vous pouvez reprendre votre travail.</Text>
      <Status tone="success">Votre session a été rétablie.</Status>
      <Button onClick={() => (needsRules ? navigate('/premiere-connexion') : navigate(-1))}>Continuer</Button>
    </AccessLayout>
  )
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={LockKeyhole} />
      <Title>Votre session a expiré</Title>
      <Text>Confirmez votre identité pour reprendre votre travail.</Text>
      <Status>{mask(email)}</Status>
      {phase === 'error' && <Status tone="error">Les informations saisies ne permettent pas de confirmer votre identité.</Status>}
      <form id="session" onSubmit={submit}>
        <PasswordField label="Mot de passe" autoComplete="current-password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} disabled={phase === 'checking'} />
      </form>
      <div className="access__actions">
        <Button form="session" type="submit" disabled={!password} loading={phase === 'checking'} loadingLabel="Vérification en cours…">Continuer</Button>
        <LinkButton onClick={() => { clearToken(); localStorage.removeItem(LAST_EMAIL); navigate('/connexion') }}>Se connecter avec un autre compte</LinkButton>
      </div>
    </AccessLayout>
  )
}

/* A009 — Permission refusée ---------------------------------------- */
export function PermissionPage() {
  const navigate = useNavigate()
  const motif = useSearchParams()[0].get('motif')
  const [retrying, setRetrying] = useState(false)
  async function signOut() { await logout().catch(() => {}); navigate('/connexion', { replace: true }) }
  if (motif === 'verification') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={ShieldAlert} />
      <Title>Permissions non vérifiées</Title>
      <Text>Nous ne pouvons pas vérifier vos permissions pour le moment. Aucun contenu protégé ne peut être affiché.</Text>
      <Status tone="error">Réessayez ou contactez un responsable.</Status>
      <div className="access__actions">
        <Button loading={retrying} onClick={async () => { setRetrying(true); try { await api('/admin/me'); navigate(-1) } catch { setRetrying(false) } }}>Réessayer</Button>
        <LinkButton onClick={() => navigate('/accueil')}>Retour à l’accueil autorisé</LinkButton>
        <LinkButton onClick={help}>Contacter un responsable</LinkButton>
        <LinkButton onClick={signOut}>Se déconnecter</LinkButton>
      </div>
    </AccessLayout>
  )
  const extra = motif === 'action' ? 'Cette action n’est pas autorisée avec vos permissions actuelles.' : motif === 'retiree' ? 'Vos permissions ont changé. Cet accès n’est plus disponible.' : null
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={ShieldAlert} />
      <Title>Accès non autorisé</Title>
      <Text>Votre compte ne dispose pas des permissions nécessaires pour accéder à cet espace.</Text>
      {extra && <Status>{extra}</Status>}
      <div className="access__actions">
        <Button onClick={() => navigate('/accueil')}>Retour à l’accueil autorisé</Button>
        <Button variant="secondary" onClick={() => navigate('/espace')}>Changer d’espace</Button>
        <LinkButton onClick={help}>Contacter un responsable</LinkButton>
        <LinkButton onClick={signOut}>Se déconnecter</LinkButton>
      </div>
    </AccessLayout>
  )
}

/* A010 — Compte indisponible --------------------------------------- */
export function AccountPage() {
  const navigate = useNavigate()
  const etat = useSearchParams()[0].get('etat')
  const copy = etat === 'desactive'
    ? { icon: LockKeyhole, title: 'Accès administrateur désactivé', text: 'Ce compte ne peut plus accéder à l’administration Brainet.' }
    : etat === 'examen'
      ? { icon: Shield, title: 'Accès en cours de vérification', text: 'Votre accès à l’administration ne peut pas être ouvert pour le moment.' }
      : { icon: LockKeyhole, title: 'Accès administrateur suspendu', text: 'Votre accès à l’administration est temporairement indisponible.' }
  useEffect(() => { clearToken() }, [])
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={copy.icon} />
      <Title>{copy.title}</Title>
      <Text>{copy.text}</Text>
      <div className="access__actions">
        <Button onClick={help}>Contacter un responsable</Button>
        <LinkButton onClick={help}>Centre d’aide</LinkButton>
        <LinkButton onClick={() => navigate('/connexion', { replace: true })}>Se déconnecter</LinkButton>
      </div>
    </AccessLayout>
  )
}

/* A011 — Choix de l'espace ----------------------------------------- */
type Space = { id: string; label: string; detail: string; icon: typeof Shield; to: string }
const SPACES: Record<string, Space> = {
  general: { id: 'general', label: 'Administration générale', detail: 'Permissions attribuées · Première ouverture', icon: Shield, to: '/accueil' },
  moderation: { id: 'moderation', label: 'Modération', detail: 'Permissions attribuées · Première ouverture', icon: MessagesSquare, to: '/moderation' },
  support: { id: 'support', label: 'Assistance', detail: 'Permissions attribuées · Première ouverture', icon: Folder, to: '/gestion?onglet=support' },
  payments: { id: 'payments', label: 'Paiements', detail: 'Permissions attribuées · Première ouverture', icon: Folder, to: '/gestion?onglet=payments' },
  readonly: { id: 'readonly', label: 'Analyse en lecture seule', detail: 'Lecture seule · Première ouverture', icon: Folder, to: '/analyses' },
}
const ROLE_SPACES: Record<string, string[]> = {
  super_admin: ['general', 'moderation', 'support', 'payments', 'readonly'],
  moderator: ['moderation'],
  support_manager: ['support'],
  analyst: ['readonly'],
  payments_manager: ['payments'],
  read_only_admin: ['readonly'],
}
export function SpacePage() {
  const navigate = useNavigate()
  const [spaces, setSpaces] = useState<Space[] | null>(null)
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState<string>('')
  const [query, setQuery] = useState('')
  // A011D : espace momentanément indisponible (?indisponible=<espace>).
  const unavailable = new URLSearchParams(useLocation().search).get('indisponible')
  const opened = useMemo(() => JSON.parse(localStorage.getItem('brainet_admin_spaces') || '[]') as string[], [])
  const load = () => {
    setError(false)
    setSpaces(null)
    api<{ admin: Admin }>('/admin/me')
      .then(({ admin }) => {
        const list = (ROLE_SPACES[admin.role] || []).map((id) => SPACES[id])
        setSpaces(list)
        setSelected(list.find((x) => x.id !== unavailable)?.id || '')
      })
      .catch((e: ApiError) => (e.status === 401 ? navigate('/session') : setError(true)))
  }
  useEffect(load, [navigate])
  const open = (space: Space) => {
    localStorage.setItem('brainet_admin_spaces', JSON.stringify([...new Set([...opened, space.id])]))
    sessionStorage.setItem('brainet_admin_space', space.id)
    navigate(space.to, { replace: true })
  }
  useEffect(() => {
    if (spaces?.length !== 1 || spaces[0].id === unavailable) return
    const timer = setTimeout(() => open(spaces[0]), 900)
    return () => clearTimeout(timer)
  })
  const detail = (space: Space) => (space.id === unavailable ? 'Indisponible' : opened.includes(space.id) ? space.detail.replace(' · Première ouverture', '') : space.detail)
  const row = (space: Space) => (
    <button key={space.id} type="button" disabled={space.id === unavailable} className={`space${selected === space.id ? ' is-selected' : ''}`} onClick={() => setSelected(space.id)} onDoubleClick={() => open(space)}>
      <Lucide icon={space.icon} size={20} />
      <span className="space__body"><strong>{space.label}</strong><small>{detail(space)}</small></span>
      <Lucide icon={selected === space.id ? Check : ArrowRight} size={20} />
    </button>
  )
  if (spaces && spaces.length === 1 && spaces[0].id !== unavailable) return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Ouverture de votre espace</Title>
      <Text>Vous allez être redirigé vers votre espace autorisé.</Text>
      <Wait />
      <div className="spaces">{row(spaces[0])}</div>
    </AccessLayout>
  )
  if (spaces && spaces.length === 0) return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Choisissez un espace</Title>
      <Text>Sélectionnez l’environnement dans lequel vous souhaitez travailler.</Text>
      <Status>Vos permissions ont changé. L’espace demandé n’est plus accessible.</Status>
      <div className="access__actions">
        <Button onClick={load}>Actualiser les espaces</Button>
        <LinkButton onClick={help}>Contacter un responsable</LinkButton>
        <LinkButton onClick={() => logout().finally(() => navigate('/connexion'))}>Se déconnecter</LinkButton>
      </div>
    </AccessLayout>
  )
  const visible = (spaces || []).filter((s) => s.label.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Choisissez un espace</Title>
      <Text>Sélectionnez l’environnement dans lequel vous souhaitez travailler.</Text>
      {error && <Status tone="error">Les espaces autorisés n’ont pas pu être chargés. Réessayez.</Status>}
      {unavailable && !error && <Status>L’espace demandé est momentanément indisponible. Choisissez un autre espace autorisé.</Status>}
      {!spaces && !error && <Wait />}
      {spaces && spaces.length > 4 && <Field label="Rechercher un espace" placeholder="Nom de l’espace" value={query} onChange={(e) => setQuery(e.target.value)} />}
      {spaces && <div className="spaces">{visible.map(row)}</div>}
      <div className="access__actions">
        {error ? <Button onClick={load}>Réessayer</Button> : <Button disabled={!selected} onClick={() => { const s = spaces?.find((x) => x.id === selected); if (s) open(s) }}>Continuer</Button>}
        {error && <LinkButton onClick={help}>Contacter un responsable</LinkButton>}
      </div>
    </AccessLayout>
  )
}

/* A012 — Première connexion ---------------------------------------- */
const ESSENTIALS = [
  ['1. Confidentialité', 'Consultez uniquement les informations nécessaires à votre mission.'],
  ['2. Traçabilité', 'Les actions sensibles sont enregistrées dans le journal d’audit.'],
  ['3. Justification', 'Toute décision de modération ou de gestion doit être motivée.'],
  ['4. Sécurité', 'Ne partagez jamais votre accès administrateur.'],
  ['5. Respect des permissions', 'N’utilisez que les fonctions correspondant à votre rôle.'],
]
export function FirstLoginPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'welcome' | 'rules' | 'accept' | 'done'>('welcome')
  const [accepted, setAccepted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  async function accept() {
    setSaving(true)
    setFailed(false)
    try {
      await api('/admin/me/rules/accept', { method: 'POST', body: '{}' })
      setStep('done')
    } catch (e) {
      if ((e as ApiError).status === 401) return navigate('/session')
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }
  if (step === 'welcome') return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Bienvenue dans Brainet Admin</Title>
      <Text>Cet espace permet de superviser et gérer Brainet selon les permissions qui vous ont été attribuées.</Text>
      <Button onClick={() => setStep('rules')}>Continuer</Button>
    </AccessLayout>
  )
  if (step === 'rules') return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Règles essentielles</Title>
      <ul className="rules">{ESSENTIALS.map(([title, text]) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}</ul>
      <div className="access__actions">
        <Button onClick={() => setStep('accept')}>Continuer</Button>
        <LinkButton onClick={() => setStep('welcome')}>Retour</LinkButton>
      </div>
    </AccessLayout>
  )
  if (step === 'done') return (
    <AccessLayout subtitle="Accès sécurisé">
      <BigIcon icon={ShieldCheck} />
      <Title>Vous pouvez accéder à l’administration</Title>
      <Text>Votre acceptation des règles a été enregistrée.</Text>
      <Button onClick={() => navigate('/espace', { replace: true })}>Accéder à l’administration</Button>
    </AccessLayout>
  )
  const docs = [['Politique administrative', '/documents/politique-administrative'], ['Règles de modération', '/documents/regles-moderation'], ['Politique de confidentialité', '/documents/confidentialite']]
  return (
    <AccessLayout subtitle="Accès sécurisé">
      <Title>Acceptez les règles d’utilisation</Title>
      <Text>Consultez les documents avant d’accéder à l’administration.</Text>
      {failed && <Status tone="error">Votre acceptation n’a pas pu être enregistrée. Réessayez pour continuer.</Status>}
      <div className="access__actions">{docs.map(([label, href]) => <a key={label} className="link" href={href} target="_blank" rel="noreferrer">{label}</a>)}</div>
      <Checkbox checked={accepted} onChange={setAccepted} disabled={saving}>J’ai lu et j’accepte les règles d’utilisation de Brainet Admin.</Checkbox>
      <div className="access__actions">
        <Button disabled={!accepted} loading={saving} loadingLabel="Enregistrement en cours…" onClick={accept}>{failed ? 'Réessayer' : 'Accéder à l’administration'}</Button>
        {!saving && <LinkButton onClick={() => setStep('rules')}>Retour</LinkButton>}
      </div>
    </AccessLayout>
  )
}
