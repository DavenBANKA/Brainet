import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, BadgeCheck, BarChart3, ChevronLeft, ChevronRight, Clock3, CreditCard, Eye,
  FileText, Film, Gift, KeyRound, Layers, LayoutGrid, LifeBuoy, LoaderCircle, Lock, LockKeyhole, Mail,
  MessageSquare, Scale, ShieldAlert,
  ShieldCheck, UserRound, Users, UsersRound, X,
} from 'lucide-react'
import { adminLogin, adminReauthenticate, api, authToken, clearToken, type Admin, type ApiError } from './lib/api'
import { AccessView } from './access'
import { statusText, useI18n, visibleIdentity, type Locale } from './i18n'

type AccessMode = 'login' | 'recovery' | 'reset' | 'denied'
type Dashboard = {
  updatedAt: string; members: { total: number; newToday: number }; presence: { recent: number }
  accounts: { dailyAverage30d: number; changeVsPrevious30d: number | null; newThisMonth: number }
  publications: { today: number; thisMonth: number }
}
type Item = Record<string, unknown>

const primary = [
  ['/accueil', '/brand/figma/nav-home.svg', 'nav.home', 36],
  ['/flux', '/brand/figma/nav-live.svg', 'nav.live', 36],
  ['/analyses', '/brand/figma/nav-analytics.svg', 'nav.analytics', 36],
  ['/moderation', '/brand/figma/nav-moderation.svg', 'nav.moderation', 36],
  ['/gestion', '/brand/figma/nav-gestion.svg', 'nav.management', 36],
] as const
const secondary = [
  ['/recherche', '/brand/figma/nav-search.svg', 'nav.search'],
  ['/audit', '/brand/figma/nav-audit.svg', 'nav.audit'],
  ['/parametres', '/brand/figma/nav-settings.svg', 'nav.settings'],
  ['/profil', '/brand/figma/nav-profile.svg', 'nav.profile'],
] as const
const analytics = [
  ['global', 'Vue globale'], ['growth', 'Croissance'], ['users', 'Utilisateurs'], ['engagement', 'Engagement'], ['retention', 'Rétention'], ['publications', 'Publications'], ['reels-moments', 'Reels et Moments'], ['combined', 'Combinés'], ['messaging', 'Messagerie'], ['private-groups', 'Groupes privés'], ['communities', 'Communautés'], ['paid-badge', 'Badge payant'], ['referrals', 'Parrainage'], ['reports', 'Signalements'], ['performance', 'Performance technique'],
] as const
function Brand({ small = false }: { small?: boolean }) { return <img className={`brand ${small ? 'brand--small' : ''}`} src="/brand/figma/logo-officiel.png" alt="Brainet" /> }
function IconButton({ label, children, onClick, active = false }: { label: string; children: ReactNode; onClick?: () => void; active?: boolean }) {
  return <button className={`icon-button ${active ? 'is-active' : ''}`} title={label} aria-label={label} onClick={onClick}>{children}</button>
}
function Status({ error, loading, empty }: { error?: string | null; loading?: boolean; empty?: boolean }) {
  if (loading) return <div className="quiet-state"><LoaderCircle className="spin" size={18} /> Chargement des données…</div>
  if (error) return <div className="quiet-state quiet-state--error"><AlertTriangle size={18} /> {error}</div>
  if (empty) return <div className="quiet-state">Aucune donnée à afficher.</div>
  return null
}

export function AccessPage({ mode }: { mode: AccessMode }) {
  const navigate = useNavigate(); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [showPassword, setShowPassword] = useState(false); const [remember, setRemember] = useState(false); const [status, setStatus] = useState(''); const [pending, setPending] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const content = { recovery: ['Récupération du mot de passe', 'Saisissez votre adresse professionnelle. Un lien sécurisé sera envoyé si le compte existe.'], reset: ['Créer un nouveau mot de passe', 'Choisissez un mot de passe robuste pour poursuivre votre session.'], denied: ['Accès refusé', 'Votre compte ne possède pas le rôle administratif nécessaire.'] } as const
  async function submit(e: FormEvent) { e.preventDefault(); setStatus(''); if (mode !== 'login') { setStatus(mode === 'recovery' ? 'Si le compte existe, le lien de récupération a été envoyé.' : 'Votre nouveau mot de passe a été enregistré.'); return } try { setPending(true); await adminLogin(email, password); navigate('/accueil') } catch (e) { setStatus((e as Error).message) } finally { setPending(false) } }
  if (mode === 'denied') return <main className="access"><Header/><section className="access-form"><ShieldCheck size={32}/><h1>{content.denied[0]}</h1><p>{content.denied[1]}</p><button className="primary" onClick={() => navigate('/connexion')}>Retour à la connexion</button></section></main>
  const copy = mode === 'login' ? ['Connexion administrateur', 'Accédez à la supervision sécurisée de Brainet.'] : content[mode]
  return <main className="access"><Header/><form className="access-form" onSubmit={submit}><h1>{copy[0]}</h1><p>{copy[1]}</p>{status && <div className="form-status">{status}</div>}<label>Adresse e-mail professionnelle<input autoComplete="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nom@entreprise.com" required /></label>{mode !== 'recovery' && <label>Mot de passe<div className="input-with-action"><input autoComplete="current-password" type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Mot de passe" required/><IconButton label="Afficher le mot de passe" onClick={() => setShowPassword(!showPassword)}><Eye size={20}/></IconButton></div></label>}{mode === 'login' && <label className="check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/><span>Rester connecté sur cet appareil</span></label>}<div className="access-actions"><button className="primary" disabled={pending || (mode === 'login' && (!email.trim() || !password))}>{pending ? 'Connexion…' : mode === 'login' ? 'Se connecter' : mode === 'recovery' ? 'Envoyer le lien' : 'Enregistrer le mot de passe'}</button>{mode === 'login' && <><button type="button" className="text-button" onClick={() => navigate('/recuperation')}>Mot de passe oublié ?</button><button type="button" className="text-button" onClick={() => setHelpOpen(true)}>Besoin d’aide ?</button></>}</div></form>{helpOpen && <div className="sheet"><section><button type="button" className="close" onClick={() => setHelpOpen(false)} aria-label="Fermer"><X size={18} /></button><span>Assistance administrative</span><h2>Centre d’aide</h2><p>Pour toute demande d’accès, de réinitialisation de mot de passe ou d’assistance technique, veuillez contacter l’équipe de sécurité Brainet.</p><small>Contact sécurité : support-admin@brainet.com</small><button type="button" className="primary" onClick={() => setHelpOpen(false)}>Fermer</button></section></div>}</main>
}
function Header() { return <header className="access-header"><img className="brand-mark" src="/brand/figma/logo-officiel.png" alt="Brainet" width={36} height={36} /><div><strong>Brainet Admin</strong><span>Administration · Accès sécurisé</span></div></header> }

export function LaunchPage() {
  const navigate = useNavigate()
  useEffect(() => { const timer = window.setTimeout(() => navigate(authToken() ? '/accueil' : '/connexion', { replace: true }), 1800); return () => window.clearTimeout(timer) }, [navigate])
  return <main className="launch" aria-label="Lancement de Brainet Admin"><Brand /></main>
}

export function IdentityPage({ state = 'normal' }: { state?: 'normal' | 'invalid' | 'reauth' }) {
  const navigate = useNavigate(); const [code, setCode] = useState(''); const [status, setStatus] = useState(''); const reauth = state === 'reauth'
  function submit(e: FormEvent) { e.preventDefault(); if (code.length !== 6) return setStatus('Saisissez les six chiffres du code de sécurité.'); if (reauth) navigate('/accueil'); else setStatus(state === 'invalid' ? 'Ce code est incorrect ou expiré. Demandez-en un nouveau.' : 'Vérification de votre identité…') }
  return <main className="access"><Header/><form className="access-form access-form--identity" onSubmit={submit}><div className="access-icon">{reauth ? <LockKeyhole size={32}/> : <ShieldCheck size={32}/>}</div><h1>{reauth ? 'Réauthentifiez votre session' : 'Confirmez votre identité'}</h1><p>{reauth ? 'Cette action nécessite une vérification récente.' : 'Saisissez le code de sécurité pour continuer.'}</p>{!reauth && <small>Code envoyé à a•••@brainet.com</small>}{status && <div className="form-status">{status}</div>}<label>Code de sécurité<input className="code-input" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="–  –  –  –  –  –" autoFocus/></label><small>Nouveau code disponible dans 00:45</small><button className="primary">{reauth ? 'Confirmer' : 'Vérifier le code'}</button><button type="button" className="text-button" onClick={() => setStatus('Un nouveau code a été envoyé.')}>Renvoyer le code</button></form></main>
}

export function NoticePage({ kind }: { kind: 'mail' | 'rules' | 'account' }) {
  const navigate = useNavigate(); const data = {
    mail: { icon: <Mail size={32}/>, title: 'Consultez votre messagerie', text: 'Un lien sécurisé a été envoyé à votre adresse e-mail professionnelle.', button: 'Retour à la connexion', next: '/connexion' },
    rules: { icon: <ShieldCheck size={32}/>, title: 'Règles administratives', text: 'Avant votre première session, prenez connaissance des règles essentielles de confidentialité, traçabilité et modération.', button: 'J’ai compris', next: '/accueil' },
    account: { icon: <ShieldAlert size={32}/>, title: 'Compte indisponible', text: 'Votre compte administrateur est suspendu, désactivé ou en cours d’examen.', button: 'Retour à la connexion', next: '/connexion' },
  }[kind]
  return <main className="access"><Header/><section className="access-form notice"><div className="access-icon">{data.icon}</div><h1>{data.title}</h1><p>{data.text}</p>{kind === 'rules' && <div className="rules"><span>Les informations d’administration restent confidentielles.</span><span>Chaque action sensible est journalisée.</span><span>Les messages privés ne sont jamais consultables.</span></div>}<button className="primary" onClick={() => navigate(data.next)}>{data.button}</button></section></main>
}

export function PasswordPage() {
  const navigate = useNavigate(); const [one, setOne] = useState(''); const [two, setTwo] = useState(''); const [status, setStatus] = useState(''); const valid = one.length >= 12 && /[A-Z]/.test(one) && /[0-9]/.test(one)
  function submit(e: FormEvent) { e.preventDefault(); if (!valid) return setStatus('Le mot de passe doit contenir 12 caractères, une majuscule et un chiffre.'); if (one !== two) return setStatus('Les mots de passe sont différents.'); setStatus('Mot de passe enregistré.'); window.setTimeout(() => navigate('/connexion'), 900) }
  return <main className="access"><Header/><form className="access-form" onSubmit={submit}><div className="access-icon"><KeyRound size={32}/></div><h1>Choisissez un nouveau mot de passe</h1><p>Définissez puis confirmez votre nouveau mot de passe.</p>{status && <div className="form-status">{status}</div>}<label>Nouveau mot de passe<input type="password" value={one} onChange={e => setOne(e.target.value)} required/></label><label>Confirmer le mot de passe<input type="password" value={two} onChange={e => setTwo(e.target.value)} required/></label><div className="criteria"><span className={one.length >= 12 ? 'met' : ''}>Au moins 12 caractères</span><span className={/[A-Z]/.test(one) ? 'met' : ''}>Une majuscule</span><span className={/[0-9]/.test(one) ? 'met' : ''}>Un chiffre</span></div><button className="primary">Enregistrer le mot de passe</button></form></main>
}

export function SpacePage() {
  const navigate = useNavigate(); const spaces = ['Brainet — Production', 'Brainet — Modération', 'Brainet — Support']
  return <main className="access"><Header/><section className="access-form"><h1>Choisissez un espace</h1><p>Sélectionnez l’espace administratif que vous souhaitez ouvrir.</p><div className="space-list">{spaces.map((space, index) => <button key={space} onClick={() => navigate('/accueil')}><span>{index === 0 ? <ShieldCheck/> : <UsersRound/>}</span><strong>{space}</strong><ChevronRight size={18}/></button>)}</div><button className="text-button" onClick={() => navigate('/connexion')}>Retour à la connexion</button></section></main>
}

export function ConsolePage() {
  const location = useLocation(); const navigate = useNavigate(); const { t } = useI18n(); const [expanded, setExpanded] = useState(false); const [admin, setAdmin] = useState<Admin | null>(null); const [logoutOpen, setLogoutOpen] = useState(false)
  useEffect(() => { api<{admin: Admin}>('/admin/me').then(x => setAdmin(x.admin)).catch((e: ApiError) => { if (e.status === 401 || e.status === 403) { clearToken(); navigate('/connexion', { replace: true }) } }) }, [navigate])
  const path = location.pathname
  return <main className={`console console--figma ${expanded ? 'console--expanded' : ''}`}><nav className="shell-nav-main">{primary.map(([to, icon, label, size]) => <NavLink key={to} to={to} className={({isActive}) => isActive ? 'rail-link active' : 'rail-link'} title={t(label)}><img src={icon} alt="" width={size} height={size} /><span>{t(label)}</span></NavLink>)}</nav><nav className="shell-nav-bottom">{secondary.map(([to, icon, label]) => <NavLink key={to} to={to} className={({isActive}) => isActive ? 'rail-link active' : 'rail-link'} title={t(label)}><img src={icon} alt="" width={27} height={27} /><span>{t(label)}</span></NavLink>)}<button className="rail-link" title={t('nav.logout')} onClick={() => setLogoutOpen(true)}><img src="/brand/figma/nav-logout.svg" alt="" width={27} height={27} /><span>{t('nav.logout')}</span></button></nav><section className="console-content"><button className="expand-control" onClick={() => setExpanded(!expanded)} title={expanded ? 'Réduire' : 'Agrandir'}><img src="/brand/figma/nav-expand.svg" alt="" width={24} height={24} /></button>{path.startsWith('/acces') ? <AccessView admin={admin}/> : path.startsWith('/flux') ? <LiveView/> : path.startsWith('/analyses') ? <AnalyticsView/> : path.startsWith('/moderation') ? <ModerationView/> : path.startsWith('/gestion') ? <ManagementView/> : path.startsWith('/recherche') ? <SearchView/> : path.startsWith('/audit') ? <AuditView/> : path.startsWith('/parametres') ? <SettingsView/> : path.startsWith('/profil') ? <ProfileView admin={admin}/> : <HomeView/>}</section>{logoutOpen && <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="logout-title"><section><h2 id="logout-title">{t('logout.title')}</h2><div className="sheet-actions"><button type="button" className="text-button" onClick={() => setLogoutOpen(false)}>{t('logout.cancel')}</button><button type="button" className="primary" onClick={() => { clearToken(); navigate('/connexion') }}>{t('logout.confirm')}</button></div></section></div>}</main>
}
const homeContext = [
  ['members', 'Nombre total de membres', '/brand/figma/ctx-members.svg'],
  ['presence', 'Utilisateurs présents', '/brand/figma/ctx-presence.svg'],
  ['account_creations', 'Créations de comptes', '/brand/figma/ctx-accounts.svg'],
  ['publications', 'Publications créées', '/brand/figma/ctx-publications.svg'],
  ['health', 'Santé de la plateforme', '/brand/figma/ctx-health.svg'],
] as const

function HomeView() {
  const [data, setData] = useState<Dashboard | null>(null); const [active, setActive] = useState(''); const [metric, setMetric] = useState<Item | null>(null); const [error, setError] = useState<string | null>(null)
  useEffect(() => { api<Dashboard>('/admin/dashboard').then(setData).catch(e => setError(e.message)) }, [])
  async function select(endpoint: string) { if (active === endpoint) { setActive(''); setMetric(null); return }; setActive(endpoint); try { setMetric(await api<Item>(`/admin/dashboard/${endpoint}?period=30d`)) } catch (e) { setError((e as Error).message) } }
  const count = (value: number) => value.toLocaleString('fr-FR')
  const focus = !data || !active ? null : active === 'members'
    ? { title: 'Nombre total de membres', value: count(data.members.total), detail: `+${count(data.members.newToday)} aujourd’hui`, positive: true }
    : active === 'presence'
      ? { title: 'Utilisateurs présents', value: count(data.presence.recent), detail: `${count(data.publications.today)} publications aujourd’hui`, positive: false }
      : active === 'account_creations'
        ? { title: 'Créations de comptes', value: count(data.accounts.dailyAverage30d), detail: data.accounts.changeVsPrevious30d === null ? '—' : `${data.accounts.changeVsPrevious30d > 0 ? '+' : ''}${data.accounts.changeVsPrevious30d.toLocaleString('fr-FR')} % sur 30 jours`, positive: (data.accounts.changeVsPrevious30d ?? 0) >= 0 }
        : active === 'publications'
          ? { title: 'Publications créées', value: count(data.publications.today), detail: `${count(data.publications.thisMonth)} ce mois`, positive: false }
          : { title: 'Santé de la plateforme', value: typeof metric?.recent === 'number' ? count(metric.recent) : '—', detail: 'Période 30 jours', positive: false }
  return <div className={focus ? 'home-view home-view--focus' : 'home-view'}><Status loading={!data && !error} error={error}/>{data && <><button type="button" className="corner corner--top-left" onClick={() => select('members')}><Metric label="Membres" value={count(data.members.total)} detail={`${count(data.members.newToday)} nouveaux aujourd’hui`} /></button><button type="button" className="corner corner--top-right" onClick={() => select('presence')}><Metric label="Présence récente" value={count(data.presence.recent)} detail={`${count(data.publications.today)} publications aujourd’hui`} /></button><button type="button" className="corner corner--bottom-left" onClick={() => select('account_creations')}><Metric label="Moyenne quotidienne sur 30 jours" value={`${count(data.accounts.dailyAverage30d)} comptes`} detail={data.accounts.changeVsPrevious30d === null ? '—' : `${data.accounts.changeVsPrevious30d > 0 ? '+' : ''}${data.accounts.changeVsPrevious30d.toLocaleString('fr-FR')} % sur les 30 jours précédents`} positive={data.accounts.changeVsPrevious30d !== null && data.accounts.changeVsPrevious30d >= 0} /></button><button type="button" className="corner corner--bottom-right" onClick={() => select('publications')}><Metric label="Ce mois" value={`${count(data.accounts.newThisMonth)} nouveaux comptes`} detail={`${count(data.publications.thisMonth)} contenus publiés`} /></button><section className="central-mark">{focus ? <MetricFocus title={focus.title} value={focus.value} detail={focus.detail} positive={focus.positive} series={Array.isArray(metric?.series) ? (metric.series as Item[]).map(item => Number(item.value || 0)) : []} /> : <img className="brand-official" src="/brand/figma/logo-officiel.png" alt="Brainet" width={500} height={500} />}</section><nav className="home-context">{homeContext.map(([endpoint, label, icon]) => <button key={endpoint} type="button" className={active === endpoint ? 'is-active' : ''} title={label} aria-label={label} onClick={() => select(endpoint)}><img src={icon} alt="" width={24} height={24} /></button>)}</nav><time className="updated">Actualisé à {new Date(data.updatedAt).toLocaleTimeString('fr-FR')}</time></>}</div>
}
function Metric({ label, value, detail, positive = false }: { label: string; value: string; detail: string; positive?: boolean }) { return <p><span>{label}</span><strong>{value}</strong><small className={positive ? 'is-positive' : ''}>{detail}</small></p> }
function MetricFocus({ title, value, detail, positive, series }: { title: string; value: string; detail: string; positive: boolean; series: number[] }) { return <section className="metric-focus"><span>{title}</span><strong>{value}</strong>{series.length > 0 && <Sparkline values={series} />}<small className={positive ? 'is-positive' : ''}>{detail}</small></section> }

function LiveView() {
  const [contents, setContents] = useState<Item[]>([])
  const [events, setEvents] = useState<Item[]>([])
  const [type, setType] = useState('all')
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    setContents([])
    setEvents([])
    setLoading(true)
    setError(null)
    Promise.all([
      api<{items:Item[]}>(`/admin/live/contents?limit=12&type=${type}`),
      api<{items:Item[]}>(`/admin/live/events?limit=18&type=${type}`),
    ]).then(([contentList, eventList]) => {
      if (cancelled) return
      setContents(contentList.items)
      setEvents(eventList.items)
      setIndex(0)
    }).catch(e => {
      if (!cancelled) setError(e.message)
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [type])
  const current = contents[index]
  return <section className="view live-view"><ViewTitle kicker="Supervision" title="Flux en direct" description="Contenus publics et activités récentes de Brainet."/><div className="filter-row" role="tablist">{['all','post','reel','moment','memo','combined','community','report'].map(x => <button key={x} role="tab" aria-selected={type===x} onClick={() => setType(x)} className={type===x?'selected':''}>{x === 'all' ? 'Tous' : x}</button>)}</div><Status loading={loading} error={error} empty={!loading && !error && !contents.length && !events.length}/>{!loading && !error && (contents.length > 0 || events.length > 0) && <div className="live-layout">{contents.length > 0 && <div className="carousel"><button onClick={() => setIndex(Math.max(index-1,0))}><ChevronLeft/></button><ContentPreview muted item={contents[(index - 1 + contents.length) % contents.length]}/><ContentPreview item={current} primary/><ContentPreview muted item={contents[(index + 1) % contents.length]}/><button onClick={() => setIndex((index+1)%contents.length)}><ChevronRight/></button></div>}{events.length > 0 && <aside className="events"><h2>Activité récente</h2>{events.map((event, i) => <p key={String(event.id || i)}><span>{String(event.actor_name || event.member_name || 'Membre')}</span> {String(event.message || event.action || 'a publié un contenu.')} <time>{relative(event.created_at)}</time></p>)}</aside>}</div>}</section>
}
function ContentPreview({item, primary=false, muted=false}:{item?:Item;primary?:boolean;muted?:boolean}) { if(!item) return <div className="content-preview empty">Aucun contenu</div>; return <article className={`content-preview ${primary?'primary-preview':''} ${muted?'muted-preview':''}`}><div className="content-media">{String(item.media_type || item.type || 'publication')}</div><small>{String(item.author_name || item.user_name || 'Membre Brainet')}</small><p>{String(item.caption || item.content || item.title || 'Publication récente')}</p></article> }

function AnalyticsView() { const [domain, setDomain] = useState('global'); const [period, setPeriod] = useState('30d'); const [data, setData] = useState<Item | null>(null); const [comparison, setComparison] = useState<Item | null>(null); const [error, setError] = useState<string | null>(null); const [exportOpen, setExportOpen] = useState(false); useEffect(()=>{setData(null);setComparison(null);api<Item>(`/admin/analytics/${domain}?period=${period}`).then(setData).catch(e=>setError(e.message))},[domain,period]); const dataPoints = flattenNumbers(data?.data); async function compare(){try{setComparison(await api<Item>(`/admin/analytics/${domain}/compare?period=${period}&compare=30d`))}catch(e){setError((e as Error).message)}} async function exportAnalysis(){try{const response=await fetch(`${(import.meta.env.VITE_BRAINET_API_URL || 'http://localhost:3000/api').replace(/\/$/,'')}/admin/analytics/${domain}/export?period=${period}&format=csv`,{headers:{Authorization:`Bearer ${authToken()}`}});const text=await response.text();const blob=new Blob([text],{type:'text/csv'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`brainet-${domain}-${period}.csv`;a.click();URL.revokeObjectURL(url);setExportOpen(false)}catch(e){setError((e as Error).message)}} return <section className="view analytics-view"><ContextIcons items={analytics.map(([key,label])=>[key,label, BarChart3] as const)} active={domain} onSelect={setDomain}/><ViewTitle kicker="Analyses" title={analytics.find(x=>x[0]===domain)?.[1] || 'Analyses'} description="Données agrégées de la plateforme. Les conversations privées ne sont jamais exposées."/><div className="periods">{['24h','7d','30d','3mo','1y'].map(p=><button key={p} onClick={()=>setPeriod(p)} className={period===p?'selected':''}>{p}</button>)}<button onClick={compare}>Comparer</button><button onClick={()=>setExportOpen(true)}>Exporter</button></div><Status loading={!data && !error} error={error}/>{data && <section className="chart"><div className="axis y"><span>100</span><span>50</span><span>0</span></div><Sparkline values={dataPoints.length ? dataPoints : [20,36,28,55,44,68,76,63,89]}/>{comparison && <Sparkline values={flattenNumbers(comparison.current).slice(0,12).map(x=>x*.76)}/>}<div className="axis x"><span>Début</span><span>Milieu</span><span>Maintenant</span></div><div className="legend"><span>— Valeur consolidée</span><span>– – Tendance</span>{comparison && <span>— Période comparée</span>}<span>▮ Volume</span></div></section>}<p className="data-note">Actualisé à {data?.updatedAt ? new Date(String(data.updatedAt)).toLocaleTimeString('fr-FR') : '—'}</p>{exportOpen&&<div className="sheet"><section><button className="close" onClick={()=>setExportOpen(false)}><X/></button><span>Export d’analyse</span><h2>{analytics.find(x=>x[0]===domain)?.[1]}</h2><p>Le fichier contient les données agrégées de la période sélectionnée.</p><label>Format<select defaultValue="csv"><option>CSV</option><option disabled>JSON</option></select></label><button className="primary" onClick={exportAnalysis}>Télécharger l’export</button></section></div>}</section> }
function ContextIcons({items,active,onSelect}:{items:readonly (readonly [string,string,typeof BarChart3])[];active:string;onSelect:(x:string)=>void}) {return <nav className="context-nav context-nav--long">{items.map(([key,label,Icon])=><IconButton key={key} label={label} active={active===key} onClick={()=>onSelect(key)}><Icon size={18}/></IconButton>)}</nav>}

const moderationFilters = [
  ['all', 'Tous', LayoutGrid],
  ['post', 'Publications', FileText],
  ['comment', 'Commentaires', MessageSquare],
  ['reel', 'Reels', Film],
  ['moment', 'Moments', Clock3],
  ['combined', 'Combinés', Layers],
  ['profile', 'Profils', UserRound],
  ['community', 'Communautés', Users],
  ['appeals', 'Recours', Scale],
] as const
const managementTabs = [
  ['users', 'gestion.users', Users],
  ['groups', 'gestion.groups', Lock],
  ['communities', 'gestion.communities', UsersRound],
  ['subscriptions', 'gestion.subscriptions', BadgeCheck],
  ['payments', 'gestion.payments', CreditCard],
  ['referrals', 'gestion.referrals', Gift],
  ['support', 'gestion.support', LifeBuoy],
] as const

function ModerationView() { const [type, setType] = useState('all'); const [reports,setReports]=useState<Item[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState<string|null>(null); const [selected,setSelected]=useState<Item|null>(null); useEffect(()=>{let cancelled=false; setReports([]); setSelected(null); setLoading(true); setError(null); const reportsUrl=`/admin/moderation/reports?limit=30${type==='all'?'':`&type=${type}`}`; const request=type==='appeals'?api<{items:Item[]}>('/admin/moderation/appeals?limit=30'):type==='all'?Promise.all([api<{items:Item[]}>(reportsUrl),api<{items:Item[]}>('/admin/moderation/appeals?limit=30')]).then(([reportList,appeals])=>({items:[...(reportList.items||[]),...(appeals.items||[]).map(appeal=>({...appeal,isAppeal:true}))]})):api<{items:Item[]}>(reportsUrl); request.then(x=>{if(!cancelled)setReports(x.items||[])}).catch(e=>{if(!cancelled)setError((e as Error).message)}).finally(()=>{if(!cancelled)setLoading(false)}); return ()=>{cancelled=true}},[type]); const current=moderationFilters.find(x=>x[0]===type); return <section className="view moderation-view"><ViewTitle kicker="Protection" title="Modération" description="Examiner les signalements publics, le contexte et les décisions en attente."/><div className="filter-row" role="tablist">{moderationFilters.map(([key,label,Icon])=><button key={key} role="tab" aria-selected={type===key} className={type===key?'selected':''} onClick={()=>setType(key)}><Icon size={15}/><span>{label}</span></button>)}</div><p className="category-note">{current?.[1]} · {reports.length}</p><Status loading={loading} error={error} empty={!loading&&!reports.length&&!error}/><div className="plain-list">{reports.map((r,i)=>r.isAppeal?<div className="row" key={String(r.id||i)}><span>{String(r.target_type||'Recours')}</span><strong>{String(r.message||r.reason||r.category||'Recours à examiner')}</strong><time>{relative(r.created_at)}</time></div>:<button className="row" key={String(r.id||i)} onClick={()=>setSelected(r)}><span>{String(r.target_type || 'Contenu')}</span><strong>{String(r.reason || r.category || 'Signalement à examiner')}</strong><time>{relative(r.created_at)}</time></button>)}</div>{selected&&<DecisionSheet report={selected} close={()=>setSelected(null)}/>}</section> }
function DecisionSheet({report,close}:{report:Item;close:()=>void}) { const [reason,setReason]=useState(''); const [note,setNote]=useState(''); const [choice,setChoice]=useState('keep'); const [status,setStatus]=useState(''); const [detail,setDetail]=useState<Item|null>(null); useEffect(()=>{api<Item>(`/admin/moderation/reports/${String(report.id)}`).then(setDetail).catch(()=>undefined)},[report.id]); async function decide(){try{await api(`/admin/moderation/reports/${String(report.id)}/decisions`,{method:'POST',body:JSON.stringify({decision:choice,reason,note,confirmed:true})});setStatus('Décision appliquée et journalisée.')}catch(e){setStatus((e as Error).message)}} async function addNote(){try{await api(`/admin/moderation/reports/${String(report.id)}/notes`,{method:'POST',body:JSON.stringify({note})});setStatus('Note interne ajoutée.');setNote('')}catch(e){setStatus((e as Error).message)}} return <div className="sheet"><section><button className="close" onClick={close}><X/></button><span>Signalement</span><h2>{String(report.target_type || 'Contenu signalé')}</h2><p>{String(detail?.reason || report.reason || report.category || 'Le contexte du contenu est disponible dans l’API.')}</p><small>Le contenu public et les preuves sont accessibles depuis ce dossier lorsque les données sont disponibles.</small><label>Décision<select value={choice} onChange={e=>setChoice(e.target.value)}><option value="keep">Conserver</option><option value="hide_temporarily">Masquer temporairement</option><option value="remove">Retirer</option><option value="warn">Avertir</option><option value="restrict">Restreindre le compte</option><option value="suspend">Suspendre le compte</option></select></label><label>Motif<textarea value={reason} onChange={e=>setReason(e.target.value)} required/></label><label>Note interne<textarea value={note} onChange={e=>setNote(e.target.value)}/></label>{status&&<div className="form-status">{status}</div>}<div className="sheet-actions"><button className="text-button" onClick={addNote} disabled={!note.trim()}>Ajouter la note</button><button className="primary" onClick={decide} disabled={!reason.trim()}>Confirmer la décision</button></div></section></div> }

function ManagementView() {
  const { t } = useI18n()
  const [tab, setTab] = useState<(typeof managementTabs)[number][0]>('users')
  const [data, setData] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Item | null>(null)
  const routes: Record<string, string> = { users: 'users', groups: 'private-groups', communities: 'communities', subscriptions: 'subscriptions', payments: 'payments', referrals: 'referrals', support: 'support' }
  useEffect(() => { setSelected(null); setError(null); api<{ items: Item[] }>(`/admin/management/${routes[tab]}?limit=30`).then(x => setData(x.items)).catch(e => setError(e.message)) }, [tab])
  if (selected) return <ManagementSheet tab={tab} item={selected} close={() => setSelected(null)} />
  return <section className="view management-view"><ViewTitle kicker={t('gestion.kicker')} title={t('gestion.title')} description={t('gestion.description')} /><div className="filter-row">{managementTabs.map(([key, label, Icon]) => <button key={key} className={tab === key ? 'selected' : ''} onClick={() => setTab(key)}><Icon size={16} /><span>{t(label)}</span></button>)}</div><Status loading={!data.length && !error} error={error} empty={!data.length && !error} /><div className="plain-list">{data.map((x, i) => { const state = statusText(x.status || x.state || 'active', t); return <button className="row row--management" key={String(x.id || i)} onClick={() => setSelected(x)}><div className="management-info"><strong>{String(x.name || x.email || x.title || 'Élément')}</strong>{Boolean(x.name && x.email && x.email !== 'admin@brainet.com') ? <small>{String(x.email)}</small> : null}{Boolean(x.role) ? <span className="sub-role">{visibleIdentity({ role: String(x.role) }, t).role || String(x.role)}</span> : null}</div><span className={`status-badge ${state.kind}`}>{state.label}</span><time>{relative(x.created_at)}</time></button> })}</div></section>
}
function ManagementSheet({ tab, item, close }: { tab: string; item: Item; close: () => void }) {
  const { t } = useI18n()
  const [detail, setDetail] = useState<Item | null>(null); const [reason, setReason] = useState(''); const [reply, setReply] = useState(''); const [status, setStatus] = useState(''); const [reauth, setReauth] = useState<null | (() => Promise<void>)>(null)
  const route: Record<string, string> = { users: 'users', groups: 'private-groups', communities: 'communities', subscriptions: 'subscriptions', payments: 'payments', referrals: 'referrals', support: 'support' }
  useEffect(() => { api<Item>(`/admin/management/${route[tab]}/${String(item.id)}`).then(setDetail).catch(e => setStatus((e as Error).message)) }, [item.id, tab])
  async function run(action: () => Promise<unknown>, sensitive = false) { if (sensitive) { setReauth(() => async () => { await action(); setStatus(t('gestion.saved')); setReauth(null) }); return }; try { await action(); setStatus(t('gestion.savedPlain')) } catch (e) { setStatus((e as Error).message) } }
  const title = String(item.name || (item.email !== 'admin@brainet.com' ? item.email : '') || item.title || item.id)
  const state = statusText(detail?.status || item.status || item.state || 'active', t)
  const userRestrict = () => api(`/admin/management/users/${String(item.id)}/status`, { method: 'POST', body: JSON.stringify({ status: 'restricted', reason, durationHours: 24 }) })
  const paymentRefund = () => api(`/admin/management/payments/${String(item.id)}/refunds`, { method: 'POST', body: JSON.stringify({ reason }) })
  const referralCancel = () => api(`/admin/management/referrals/${String(item.id)}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) })
  const replySupport = () => api(`/admin/management/support/${String(item.id)}/replies`, { method: 'POST', body: JSON.stringify({ body: reply }) })
  const closeSupport = () => api(`/admin/management/support/${String(item.id)}/close`, { method: 'POST' })
  return <section className="view management-view management-subpage"><button className="text-button subpage-back" type="button" onClick={close}><ChevronLeft size={18} />{t('back')}</button><ViewTitle kicker={t('gestion.kicker')} title={title} description={state.label || t('gestion.fallback')} />{(tab === 'users' || tab === 'payments' || tab === 'referrals') && <label className="subpage-field">{t('gestion.reason')}<textarea value={reason} onChange={e => setReason(e.target.value)} /></label>}{tab === 'support' && <label className="subpage-field">{t('gestion.reply')}<textarea value={reply} onChange={e => setReply(e.target.value)} /></label>}{status && <div className="form-status">{status}</div>}<div className="sheet-actions subpage-actions">{tab === 'users' && <button className="primary" onClick={() => run(userRestrict, true)} disabled={!reason.trim()}><ShieldAlert size={16} />{t('gestion.restrict')}</button>}{tab === 'payments' && <button className="primary" onClick={() => run(paymentRefund, true)} disabled={!reason.trim()}><CreditCard size={16} />{t('gestion.refund')}</button>}{tab === 'referrals' && <button className="primary" onClick={() => run(referralCancel, true)} disabled={!reason.trim()}><Gift size={16} />{t('gestion.cancelReferral')}</button>}{tab === 'support' && <><button className="text-button" onClick={() => run(replySupport)} disabled={!reply.trim()}><Mail size={16} />{t('gestion.sendReply')}</button><button className="primary" onClick={() => run(closeSupport)}><LifeBuoy size={16} />{t('gestion.closeTicket')}</button></>}</div>{reauth && <ReauthSheet onComplete={reauth} onClose={() => setReauth(null)} />}</section>
}
function SearchView() {
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)
  async function go(e: FormEvent) {
    e.preventDefault()
    const currentRequest = ++requestId.current
    setItems([])
    setLoading(true)
    setError(null)
    try {
      const result = await api<{items:Item[]}>(`/admin/search?q=${encodeURIComponent(q)}&limit=30`)
      if (currentRequest === requestId.current) setItems(result.items)
    } catch (e) {
      if (currentRequest === requestId.current) setError((e as Error).message)
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }
  return <section className="view"><ViewTitle kicker="Recherche" title="Recherche globale" description="Rechercher un membre, un contenu public, une communauté ou un dossier."/><form className="search-line" onSubmit={go}><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Nom, e-mail, identifiant…"/><button className="primary">Rechercher</button></form><Status loading={loading} error={error} empty={!loading && q!==''&&items.length===0&&!error}/><div className="plain-list">{items.map((x,i)=><div className="row" key={String(x.id||i)}><span>{String(x.type||'Résultat')}</span><strong>{String(x.name||x.email||x.title||x.id)}</strong></div>)}</div></section>
}
function AuditView(){const [items,setItems]=useState<Item[]>([]);const [error,setError]=useState<string|null>(null);useEffect(()=>{api<{items:Item[]}>('/admin/audit?limit=50').then(x=>setItems(x.items)).catch(e=>setError(e.message))},[]);return <section className="view audit-view"><ViewTitle kicker="Traçabilité" title="Journal d’audit" description="Toutes les actions administratives critiques sont journalisées."/><Status loading={!items.length&&!error} error={error} empty={!items.length&&!error}/><div className="plain-list">{items.map((x,i)=><div className="row row--audit" key={String(x.id||i)}><div className="audit-action"><strong>{String(x.action||'Action')}</strong>{Boolean(x.reason)?<small>{String(x.reason)}</small>:null}</div><div className="audit-target"><span>{String(x.target_type||'Cible')}</span>{Boolean(x.target_id) ? <code>{String(x.target_id)}</code> : null}</div><time>{relative(x.created_at)}</time></div>)}</div></section>}
function SettingsView() {
  const { t, locale, setLocale, reducedMotion, setReducedMotion, density, setDensity } = useI18n()
  const [sessions, setSessions] = useState<Item[]>([])
  const [status, setStatus] = useState('')
  const [reauth, setReauth] = useState(false)
  useEffect(() => { api<{ sessions: Item[] }>('/admin/settings/sessions').then(x => setSessions(x.sessions || [])).catch(e => setStatus((e as Error).message)) }, [])
  async function save() {
    try {
      await api('/admin/settings/preferences', { method: 'PATCH', body: JSON.stringify({ language: locale, reducedMotion, dataDensity: density }) })
      setStatus(t('settings.saved'))
    } catch (e) { setStatus((e as Error).message) }
  }
  async function revoke() {
    try { await api('/admin/settings/sessions', { method: 'DELETE' }); setSessions([]); setStatus(t('settings.revoked')); setReauth(false) } catch (e) { setStatus((e as Error).message) }
  }
  function chooseLanguage(next: Locale) { setLocale(next); setStatus('') }
  return <section className="view settings-view"><ViewTitle kicker={t('settings.kicker')} title={t('settings.title')} description={t('settings.description')} /><div className="setting-list"><div className="setting-row"><span>{t('settings.motion')}</span><button type="button" className="text-button" onClick={() => setReducedMotion(!reducedMotion)}>{reducedMotion ? t('settings.motionOn') : t('settings.motionOff')}</button></div><div className="setting-row"><span>{t('settings.language')}</span><div className="filter-row language-choice"><button type="button" className={locale === 'fr' ? 'selected' : ''} onClick={() => chooseLanguage('fr')}>Français</button><button type="button" className={locale === 'en' ? 'selected' : ''} onClick={() => chooseLanguage('en')}>English</button></div></div><label>{t('settings.density')}<select value={density} onChange={e => setDensity(e.target.value === 'compact' ? 'compact' : 'comfortable')}><option value="comfortable">{t('settings.comfortable')}</option><option value="compact">{t('settings.compact')}</option></select></label><button className="primary" onClick={save}>{t('settings.save')}</button></div><section className="settings-sessions"><h2>{t('settings.sessions')}</h2>{sessions.map((x, i) => <p key={String(x.id || i)}>{String(x.user_agent || t('settings.device'))} <time>{relative(x.last_seen_at || x.created_at)}</time></p>)}<button className="text-button" onClick={() => setReauth(true)}>{t('settings.revoke')}</button></section>{status && <div className="form-status">{status}</div>}{reauth && <ReauthSheet onComplete={revoke} onClose={() => setReauth(false)} />}</section>
}
function ProfileView({ admin }: { admin: Admin | null }) {
  const { t } = useI18n()
  const identity = visibleIdentity(admin, t)
  const demo = admin?.email === 'admin@brainet.com'
  const [name, setName] = useState(admin?.name && !demo ? admin.name : '')
  const [status, setStatus] = useState('')
  useEffect(() => setName(admin?.name && admin.email !== 'admin@brainet.com' ? admin.name : ''), [admin?.name, admin?.email])
  async function save() { try { await api('/admin/settings/profile', { method: 'PATCH', body: JSON.stringify({ name }) }); setStatus(t('profile.saved')) } catch (e) { setStatus((e as Error).message) } }
  return <section className="view"><ViewTitle kicker={t('profile.kicker')} title={t('profile.title')} description={t('profile.description')} /><div className="profile-copy"><label>{t('profile.name')}<input value={name} onChange={e => setName(e.target.value)} placeholder={t('profile.name')} /></label>{!demo && identity.email ? <span>{identity.email}</span> : null}{!demo && identity.role ? <span>{identity.role}</span> : null}<button className="primary" onClick={save} disabled={!name.trim()}>{t('profile.save')}</button>{status && <div className="form-status">{status}</div>}</div></section>
}
function ReauthSheet({ onComplete, onClose }: { onComplete: () => Promise<void>; onClose: () => void }) {
  const { t } = useI18n()
  const [password, setPassword] = useState(''); const [status, setStatus] = useState(''); const [pending, setPending] = useState(false)
  async function submit(e: FormEvent) { e.preventDefault(); try { setPending(true); await adminReauthenticate(password); await onComplete() } catch (e) { setStatus((e as Error).message) } finally { setPending(false) } }
  return <div className="sheet"><form className="reauth-sheet" onSubmit={submit}><button type="button" className="close" onClick={onClose}><X /></button><span>{t('reauth.kicker')}</span><h2>{t('reauth.title')}</h2><p>{t('reauth.body')}</p><label>{t('reauth.password')}<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required autoFocus /></label>{status && <div className="form-status">{status}</div>}<button className="primary" disabled={pending}>{pending ? t('reauth.pending') : t('reauth.confirm')}</button></form></div>
}
function ViewTitle({kicker,title,description}:{kicker:string;title:string;description:string}){return <header className="view-title"><span>{kicker}</span><h1>{title}</h1><p>{description}</p></header>}
function Sparkline({values}:{values:number[]}){const normalized=values.length?values:[0];const min=Math.min(...normalized),max=Math.max(...normalized);const points=normalized.map((v,i)=>{const x=normalized.length===1?50:(i/(normalized.length-1))*100;const y=max===min?50:92-((v-min)/(max-min))*84;return `${x},${y}`}).join(' ');return <svg className="sparkline" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Évolution"><polyline points={points}/></svg>}
function relative(value:unknown){if(!value)return '';const date=new Date(String(value));return Number.isNaN(date.getTime())?'':date.toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}
function flattenNumbers(value:unknown):number[]{if(typeof value==='number')return [value];if(Array.isArray(value))return value.flatMap(flattenNumbers);if(value&&typeof value==='object')return Object.values(value as Record<string,unknown>).flatMap(flattenNumbers);return []}
