/**
 * Structure de la console (A013–A023) : rail, barre du bas, menu du profil, recherche,
 * mode agrandi, perte de connexion et réauthentification.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CircleAlert, FileUser, FileText, Image, Search, Users, WifiOff, X } from 'lucide-react'
import { lastSyncAt, api, logout, onConnectivity, reauthenticate, type Admin, type ApiError } from '../lib/api'
import { hm, initials } from '../lib/format'
import { Button, FigmaIcon, LinkButton, Lucide, PasswordField, Spinner, useCanvasScale } from '../components/ui'
import { lastEmail } from '../access/AccessScreens'

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super administrateur', moderator: 'Modération', support_manager: 'Assistance',
  analyst: 'Analyses', payments_manager: 'Paiements', read_only_admin: 'Lecture seule',
}

type ShellContext = {
  admin: Admin | null
  permissions: string[]
  can: (permission: string) => boolean
  expanded: boolean
  setExpanded: (value: boolean) => void
  /** Exécute une action sensible après réauthentification (A023) si le serveur la demande. */
  withReauth: (action: () => Promise<void>) => Promise<void>
}
const Ctx = createContext<ShellContext | null>(null)
export const useShell = () => useContext(Ctx)!

const PRIMARY = [
  { to: '/accueil', icon: 'nav-home', label: 'Accueil', permission: 'dashboard.read' },
  { to: '/flux', icon: 'nav-live', label: 'Flux en direct', permission: 'live.read' },
  { to: '/analyses', icon: 'nav-analytics', label: 'Analyses', permission: 'analytics.read' },
  { to: '/moderation', icon: 'nav-moderation', label: 'Modération', permission: 'moderation.read' },
  { to: '/gestion', icon: 'nav-gestion', label: 'Gestion', permission: 'gestion' },
]
const GESTION_PERMS = ['users.read', 'payments.read', 'referrals.read', 'support.read', 'office.read', 'platform.read']

export function Shell({ variant, dock = 'large', children }: { variant: 'home' | 'live' | 'standard' | 'compact'; dock?: 'large' | 'small'; children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [permissions, setPermissions] = useState<string[]>([])
  const [expanded, setExpanded] = useState(false)
  const [menu, setMenu] = useState(false)
  const [searching, setSearching] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [offline, setOffline] = useState<null | 'lost' | 'retrying' | 'failed' | 'restored'>(null)
  const [reauth, setReauth] = useState<null | { run: () => Promise<void>; resolve: () => void; reject: (e: unknown) => void }>(null)

  const loadMe = useCallback(() => api<{ admin: Admin; permissions: string[] }>('/admin/me').then(({ admin, permissions }) => {
    setAdmin(admin)
    setPermissions(permissions)
    if (!admin.rulesAcceptedAt) navigate('/premiere-connexion', { replace: true })
  }), [navigate])

  useEffect(() => { loadMe().catch((e: ApiError) => { if (e.code === 'PERMISSION_DENIED') navigate('/acces-refuse?motif=verification') }) }, [loadMe, navigate])
  useEffect(() => { const off = onConnectivity(({ offline: off }) => setOffline((current) => (off ? (current === 'retrying' ? 'failed' : 'lost') : current ? 'restored' : null))); return () => { off() } }, [])
  useEffect(() => { if (offline === 'restored') { const t = setTimeout(() => setOffline(null), 2500); return () => clearTimeout(t) } }, [offline])
  useEffect(() => {
    const ended = (e: Event) => navigate(`/session${(e as CustomEvent).detail === 'SESSION_CLOSED' ? '?etat=fermee' : ''}`)
    const unavailable = (e: Event) => navigate(`/compte-indisponible?etat=${(e as CustomEvent).detail === 'ACCOUNT_DISABLED' ? 'desactive' : (e as CustomEvent).detail === 'ACCOUNT_REVIEW' ? 'examen' : 'suspendu'}`)
    window.addEventListener('brainet:session-ended', ended)
    window.addEventListener('brainet:account-unavailable', unavailable)
    return () => { window.removeEventListener('brainet:session-ended', ended); window.removeEventListener('brainet:account-unavailable', unavailable) }
  }, [navigate])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenu(false); setSearching(false); setExpanded(false) }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(true) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => { setMenu(false); setSearching(false) }, [location.pathname])

  const can = useCallback((permission: string) => permissions.includes('*') || (permission === 'gestion' ? GESTION_PERMS.some((p) => permissions.includes(p)) : permissions.includes(permission)), [permissions])

  const scaleStyle = useCanvasScale()
  const withReauth = useCallback(async (action: () => Promise<void>) => {
    try {
      await action()
    } catch (e) {
      if ((e as ApiError).status !== 428) throw e
      await new Promise<void>((resolve, reject) => setReauth({ run: action, resolve, reject }))
    }
  }, [])

  async function retryConnection() {
    setOffline('retrying')
    try { await loadMe(); setOffline('restored') } catch { setOffline('failed') }
  }

  const isActive = (to: string) => location.pathname.startsWith(to)
  const role = admin ? ROLE_LABELS[admin.role] || admin.role : 'Rôle'
  return (
    <Ctx.Provider value={{ admin, permissions, can, expanded, setExpanded, withReauth }}>
      <main className={`console${expanded ? ' is-expanded' : ''}${offline && offline !== 'restored' ? ' is-offline' : ''}`} style={scaleStyle}>
        {children}
        <nav className={`rail rail--${variant}`} aria-label="Navigation principale">
          {PRIMARY.filter((item) => !permissions.length || can(item.permission)).map((item) => (
            <button key={item.to} type="button" className={`rail__item${isActive(item.to) ? ' is-active' : ''}`} aria-label={item.label} aria-current={isActive(item.to) ? 'page' : undefined} title={item.label} onClick={() => navigate(item.to)}>
              <FigmaIcon name={item.icon} size={36} />
            </button>
          ))}
        </nav>
        <nav className={`dock${dock === 'small' ? ' dock--small' : ''}`} aria-label="Navigation secondaire">
          <DockButton icon="nav-search" label="Recherche globale" active={searching} onClick={() => setSearching(true)} />
          {can('audit.read') && <DockButton icon="nav-audit" label="Journal d’audit" active={isActive('/audit')} onClick={() => navigate('/audit')} />}
          <DockButton icon="nav-settings" label="Paramètres" active={isActive('/parametres')} onClick={() => navigate('/parametres')} />
          <DockButton icon="nav-profile" label="Profil administrateur" active={menu || isActive('/profil')} onClick={() => setMenu((m) => !m)} />
          <DockButton icon="nav-logout" label="Déconnexion" onClick={() => setConfirmLogout(true)} />
        </nav>
        <button type="button" className={`sq expand${expanded ? ' is-active' : ''}`} aria-label={expanded ? 'Réduire' : 'Agrandir'} title={expanded ? 'Réduire' : 'Agrandir'} onClick={() => setExpanded(!expanded)}>
          {expanded ? <FigmaIcon name="fl-reduce" size={24} /> : <FigmaIcon name="nav-expand" size={24} />}
        </button>

        {menu && (
          <div className="menu menu--profile" role="menu" aria-label="Menu du profil">
            <div className="menu__identity">
              <span className="menu__avatar" aria-hidden="true">{initials(admin?.name)}</span>
              <div><strong>{admin?.name || 'Nom de l’administrateur'}</strong><span>{role}</span></div>
            </div>
            <div>
              <button role="menuitem" className="menu__item" onClick={() => navigate('/profil')}>Voir mon profil</button>
              <button role="menuitem" className="menu__item" onClick={() => navigate('/parametres')}>Paramètres</button>
              <button role="menuitem" className="menu__item" onClick={() => navigate('/parametres#sessions')}>Sécurité et sessions</button>
              {admin?.role === 'super_admin' && <button role="menuitem" className="menu__item" onClick={() => navigate('/acces')}>Comptes administrateurs</button>}
              <button role="menuitem" className="menu__item" onClick={() => { setMenu(false); setConfirmLogout(true) }}>Se déconnecter</button>
            </div>
          </div>
        )}

        {searching && <SearchOverlay onClose={() => setSearching(false)} can={can} />}

        {offline && offline !== 'restored' && (
          <div className="offline" role="alertdialog" aria-labelledby="offline-title">
            <div className="offline__card">
              <h2 id="offline-title">{offline === 'failed' ? 'Reconnexion impossible' : 'Connexion interrompue'}</h2>
              <p>{offline === 'failed' ? 'La console n’arrive pas à joindre le serveur. Les dernières données affichées peuvent ne plus être à jour.' : 'Certaines informations peuvent ne plus être à jour.'}</p>
              {lastSyncAt && <p className="offline__sync">Dernière synchronisation : {hm(lastSyncAt.toISOString())}</p>}
              <Button onClick={retryConnection} loading={offline === 'retrying'} loadingLabel="Reconnexion…">Réessayer</Button>
              {lastSyncAt && <button type="button" className="offline__continue" onClick={() => setOffline(null)}>Continuer avec les données disponibles</button>}
            </div>
          </div>
        )}
        {offline === 'restored' && <div className="offline-banner" role="status">Connexion restaurée</div>}

        {confirmLogout && (
          <Dialog title="Déconnexion" onClose={() => setConfirmLogout(false)}>
            <p>Votre session sera fermée sur cet appareil.</p>
            <div className="dialog__row">
              <Button variant="secondary" onClick={() => setConfirmLogout(false)}>Annuler</Button>
              <Button onClick={async () => { await logout().catch(() => {}); navigate('/connexion', { replace: true }) }}>Se déconnecter</Button>
            </div>
          </Dialog>
        )}

        {reauth && (
          <ReauthDialog
            onClose={() => { reauth.reject(Object.assign(new Error('Action annulée'), { cancelled: true })); setReauth(null) }}
            onConfirmed={async () => { try { await reauth.run(); reauth.resolve() } catch (e) { reauth.reject(e) } finally { setReauth(null) } }}
          />
        )}
      </main>
    </Ctx.Provider>
  )
}

function DockButton({ icon, label, onClick, active }: { icon: string; label: string; onClick: () => void; active?: boolean }) {
  return <button type="button" className={`dock__item${active ? ' is-active' : ''}`} aria-label={label} title={label} onClick={onClick}><FigmaIcon name={icon} size={27} /></button>
}

export function Dialog({ title, children, onClose, wide, className }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('input, textarea, select, button')?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); previous?.focus() }
  }, [onClose])
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} className={`dialog${wide ? ' dialog--wide' : ''}${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}

/** A023 — Confirmer l'identité dans la console. */
export function ReauthDialog({ onClose, onConfirmed }: { onClose: () => void; onConfirmed: () => Promise<void> }) {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [phase, setPhase] = useState<'input' | 'checking' | 'error' | 'locked' | 'done'>('input')
  async function submit(event: FormEvent) {
    event.preventDefault()
    setPhase('checking')
    try {
      await reauthenticate(password)
      setPhase('done')
      await onConfirmed()
    } catch (e) {
      const err = e as ApiError
      setPhase(err.status === 429 ? 'locked' : 'error')
    }
  }
  const email = lastEmail()
  // A023 : modale 504 px — en-tête, mot de passe, « Continuer », autre méthode, déconnexion.
  return (
    <Dialog title="Confirmez votre identité" onClose={onClose} className="reauth">
      <p className="reauth__sub">Votre session doit être vérifiée avant de continuer.</p>
      {email && <p className="reauth__email">{email.replace(/^(.).*@/, '$1•••@')}</p>}
      {phase === 'error' && <p className="reauth__msg is-error" role="alert">Les informations saisies ne permettent pas de confirmer votre identité.</p>}
      {phase === 'locked' && <p className="reauth__msg is-error" role="alert">La vérification est temporairement bloquée après plusieurs tentatives.</p>}
      {phase === 'done' && <p className="reauth__msg is-success" role="status">Identité confirmée.</p>}
      <form id="reauth" onSubmit={submit}>
        <PasswordField label="Mot de passe" autoComplete="current-password" placeholder="Mot de passe" value={password} onChange={(e) => { setPassword(e.target.value); if (phase === 'error') setPhase('input') }} disabled={phase === 'checking' || phase === 'locked' || phase === 'done'} />
      </form>
      <div className="reauth__actions">
        <Button form="reauth" type="submit" disabled={!password || phase === 'locked'} loading={phase === 'checking' || phase === 'done'} loadingLabel="Vérification en cours…">Continuer</Button>
        <button type="button" className="reauth__alt" onClick={() => navigate('/connexion?motif=session')}>Utiliser une autre méthode</button>
        <button type="button" className="reauth__alt" onClick={() => navigate('/session?etat=fermee')}>Se déconnecter</button>
      </div>
    </Dialog>
  )
}

/* A017–A019 — Recherche globale ------------------------------------ */
type Hit = Record<string, unknown> & { type: 'user' | 'community' | 'report'; id: string }
const GROUPS: { type: Hit['type']; label: string; icon: typeof Users; to: (h: Hit) => string; permission: string }[] = [
  { type: 'user', label: 'Utilisateurs', icon: FileUser, to: (h) => `/gestion/membres/users?id=${h.id}`, permission: 'users.read' },
  { type: 'community', label: 'Communautés', icon: Users, to: (h) => `/gestion/membres/communities?id=${h.id}`, permission: 'users.read' },
  { type: 'report', label: 'Signalements', icon: FileText, to: (h) => `/moderation?id=${h.id}`, permission: 'moderation.read' },
]
function SearchOverlay({ onClose, can }: { onClose: () => void; can: (p: string) => boolean }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<'all' | Hit['type']>('all')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'error' | 'network'>('idle')
  const [limit, setLimit] = useState(25)
  useEffect(() => {
    if (q.trim().length < 2) { setHits(null); setState('idle'); return }
    setState('loading')
    const timer = setTimeout(() => {
      api<{ items: Hit[] }>(`/admin/search?q=${encodeURIComponent(q.trim())}&limit=${limit}`)
        .then((r) => { setHits(r.items); setState('idle') })
        .catch((e: ApiError) => setState(e.network ? 'network' : 'error'))
    }, 250)
    return () => clearTimeout(timer)
  }, [q, limit])
  const shown = (hits || []).filter((h) => scope === 'all' || h.type === scope)
  const title = (h: Hit) => String(h.type === 'user' ? `${h.first_name ?? ''} ${h.last_name ?? ''}`.trim() || 'Membre' : h.type === 'community' ? h.name ?? 'Communauté' : h.reason ?? 'Signalement')
  const meta = (h: Hit) => [h.type === 'report' ? h.target_type : null, h.status].filter(Boolean).map(String).join(' · ')
  return (
    <div className={`search${q.trim() ? '' : ' is-empty'}`} role="dialog" aria-modal="true" aria-label="Recherche globale">
      <div className="search__bar">
        <div className="search__field">
          <Lucide icon={Search} size={20} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans Brainet Admin" aria-label="Recherche" />
          {state === 'loading' ? <Spinner /> : q && <button type="button" aria-label="Effacer" onClick={() => setQ('')}><Lucide icon={X} size={20} /></button>}
        </div>
        <button type="button" className="search__close" onClick={onClose}>Fermer <Lucide icon={X} size={18} /></button>
      </div>
      <select className="search__filter" value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} aria-label="Type de résultat">
        <option value="all">Tout</option>
        {GROUPS.map((g) => <option key={g.type} value={g.type}>{g.label}</option>)}
      </select>
      <div className="search__results">
        {state === 'network' && <div className="state" style={{ position: 'static', transform: 'none', marginTop: 80 }}><Lucide icon={WifiOff} size={32} /><h2>Recherche indisponible</h2><p>La connexion est momentanément indisponible. Réessayez.</p></div>}
        {state === 'error' && <div className="state" style={{ position: 'static', transform: 'none', marginTop: 80 }}><Lucide icon={CircleAlert} size={32} /><h2>La recherche n’a pas abouti</h2><p>Réessayez dans un instant.</p></div>}
        {hits && state === 'idle' && shown.length === 0 && <div className="state" style={{ position: 'static', transform: 'none', marginTop: 80 }}><Lucide icon={Search} size={32} /><h2>Aucun résultat</h2><p>Vérifiez l’orthographe ou essayez un autre terme.</p></div>}
        {GROUPS.map((group) => {
          const rows = shown.filter((h) => h.type === group.type)
          if (!rows.length) return null
          return (
            <section key={group.type} style={{ marginBottom: 24 }}>
              <h3 className="search__group">{group.label}</h3>
              {rows.map((h) => {
                const allowed = can(group.permission)
                return (
                  <button key={h.id} type="button" className="search__row" disabled={!allowed} onClick={() => { onClose(); navigate(group.to(h)) }}>
                    <Lucide icon={group.type === 'user' ? FileUser : group.type === 'community' ? Image : group.icon} size={20} />
                    <span><strong>{title(h)}</strong><span>{allowed ? meta(h) : 'Résultat inaccessible avec vos permissions'}</span></span>
                  </button>
                )
              })}
            </section>
          )
        })}
        {hits && hits.length >= limit && <div className="search__more"><LinkButton onClick={() => setLimit(limit + 25)}>Afficher plus de résultats</LinkButton></div>}
      </div>
    </div>
  )
}

/** États plein écran communs. */
export function FullState({ icon, title, text, note, actions }: { icon: ReactNode; title: string; text?: string; note?: string; actions?: ReactNode }) {
  return (
    <div className="state" role="status">
      {icon}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {note && <small>{note}</small>}
      {actions && <div className="state__actions">{actions}</div>}
    </div>
  )
}
