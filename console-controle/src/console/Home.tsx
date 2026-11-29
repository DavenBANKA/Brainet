/** Accueil A024–A035. */
import { useRealtime } from '../lib/realtime'
import { useCallback, useEffect, useState } from 'react'
import { CircleAlert, CloudOff } from 'lucide-react'
import { api, type ApiError } from '../lib/api'
import { compact, n, percent, time } from '../lib/format'
import { Button, FigmaIcon, LinkButton, Lucide } from '../components/ui'
import { LOGO } from '../lib/figmaAssets'
import { FullState, useShell } from './Shell'

type Dashboard = {
  updatedAt: string
  members: { total: number; newToday: number }
  presence: { recent: number }
  accounts: { dailyAverage30d: number; changeVsPrevious30d: number | null; newThisMonth: number }
  publications: { today: number; thisMonth: number }
}
type Point = { label: string; value: number }
type Metric = { value?: number; change?: number; changePercent?: number | null; month?: number; series?: Point[]; availability?: number | null; requests?: number | null; responseTimeMs?: number | null; errorRate?: number | null; database?: { latencyMs?: number; status?: string } }
type Key = 'members' | 'presence' | 'account_creations' | 'publications' | 'health'

const CONTEXT: { key: Key; label: string; icon: string }[] = [
  { key: 'members', label: 'Nombre total de membres', icon: 'ctx-members' },
  { key: 'presence', label: 'Utilisateurs présents', icon: 'ctx-presence' },
  { key: 'account_creations', label: 'Créations de comptes', icon: 'ctx-accounts' },
  { key: 'publications', label: 'Publications créées', icon: 'ctx-publications' },
  { key: 'health', label: 'Santé de la plateforme', icon: 'ctx-health' },
]

export function HomePage() {
  const { expanded } = useShell()
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [active, setActive] = useState<Key | null>(null)
  const [mode, setMode] = useState<'day' | 'month'>('day')
  const [metric, setMetric] = useState<Metric | null>(null)
  const [metricError, setMetricError] = useState(false)
  const [lastOk, setLastOk] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    api<Dashboard>('/admin/dashboard').then((d) => { setData(d); setLastOk(d.updatedAt) }).catch(setError)
  }, [])
  useEffect(() => { load(); const t = setInterval(load, 120_000); return () => clearInterval(t) }, [load])
  // Temps réel : chaque inscription, signalement, demande ou publication relance le tableau (rafales regroupées).
  useRealtime(['admin:', 'post:new', 'message:new'], () => load(), 3000)

  const loadMetric = useCallback((key: Key, m = mode) => {
    setMetric(null)
    setMetricError(false)
    api<Metric>(`/admin/dashboard/${key}${key === 'account_creations' ? `?mode=${m}` : ''}`).then(setMetric).catch(() => setMetricError(true))
  }, [mode])

  function select(key: Key) {
    if (active === key) { setActive(null); return }
    setActive(key)
    setMode('day')
    loadMetric(key, 'day')
  }

  if (error && !data) return (
    <div className="page home">
      <Context active={active} shown={false} onReveal={() => {}} onSelect={select} />
      <FullState
        icon={<Lucide icon={CircleAlert} size={32} />}
        title="Impossible de charger l’accueil"
        text="Les données administratives n’ont pas pu être récupérées."
        actions={<><LinkButton onClick={load}>Réessayer</LinkButton><Button variant="secondary" onClick={() => window.location.reload()}>Actualiser la session</Button></>}
      />
    </div>
  )

  const loading = !data
  const [revealed, setRevealed] = useState(false)
  const d = data
  const change = d?.accounts.changeVsPrevious30d ?? null
  return (
    <div className={`page home${active ? ' is-focus' : ''}`}>
      <Corner pos="tl" label="Membres" value={d && n(d.members.total)} detail={d && `${n(d.members.newToday)} nouveaux aujourd’hui`} onClick={() => select('members')} />
      <Corner pos="tr" label="Présence récente" value={d && n(d.presence.recent)} detail={d && `${n(d.publications.today)} publications aujourd’hui`} onClick={() => select('presence')} />
      <Corner pos="bl" label="Moyenne quotidienne sur 30 jours" value={d && `${n(Math.round(d.accounts.dailyAverage30d))} comptes`} detail={d && (change === null ? '—' : `${percent(change, { signed: true })} sur les 30 jours précédents`)} positive={change !== null && change >= 0} onClick={() => select('account_creations')} />
      <Corner pos="br" label="Ce mois" value={d && `${n(d.accounts.newThisMonth)} nouveaux comptes`} detail={d && `${n(d.publications.thisMonth)} contenus publiés`} onClick={() => select('publications')} />

      {!active && <button type="button" className="symbol" aria-label="Afficher les indicateurs" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}><img src={LOGO} alt="" /></button>}
      {active && metricError && (
        <FullState
          icon={<Lucide icon={CloudOff} size={32} />}
          title="Donnée momentanément indisponible"
          text="La dernière valeur connue ne peut pas être actualisée."
          note={lastOk ? `Dernière actualisation à ${time(lastOk)}` : undefined}
          actions={<LinkButton onClick={() => loadMetric(active)}>Réessayer</LinkButton>}
        />
      )}
      {active && !metricError && <Focus k={active} d={d} metric={metric} mode={mode} setMode={(m) => { setMode(m); loadMetric('account_creations', m) }} />}

      {!expanded && <Context active={active} shown={revealed || Boolean(active)} onReveal={setRevealed} onSelect={select} />}
      <time className="updated">{loading ? '' : `Actualisé à ${time(d!.updatedAt)}`}</time>
    </div>
  )
}

/** A024 : navigation contextuelle masquée ; A025 : révélée au survol du bord droit, au clavier ou en touchant le symbole. */
function Context({ active, shown, onReveal, onSelect }: { active: Key | null; shown: boolean; onReveal: (v: boolean) => void; onSelect: (k: Key) => void }) {
  return (
    <nav className={`context${shown ? ' is-shown' : ''}`} aria-label="Indicateurs de l’accueil" onFocus={() => onReveal(true)} onPointerEnter={() => onReveal(true)} onPointerLeave={(e) => { if (e.pointerType === 'mouse') onReveal(false) }}>
      {CONTEXT.map((c) => (
        <button key={c.key} type="button" className={`sq${active === c.key ? ' is-active' : ''}`} aria-label={c.label} aria-pressed={active === c.key} title={c.label} onClick={() => onSelect(c.key)}>
          <FigmaIcon name={c.icon} size={24} />
        </button>
      ))}
    </nav>
  )
}

function Corner({ pos, label, value, detail, positive, onClick }: { pos: 'tl' | 'tr' | 'bl' | 'br'; label: string; value?: string | null; detail?: string | null; positive?: boolean; onClick: () => void }) {
  const loading = value == null
  return (
    <button type="button" className={`corner corner--${pos}`} onClick={onClick}>
      <span className="corner__label">{label}</span>
      <span className={`corner__value${loading ? ' is-loading' : ''}`}>{loading ? '— —' : value}</span>
      <span className={`corner__detail${loading ? ' is-loading' : positive ? ' is-positive' : ''}`}>{loading ? '—' : detail}</span>
    </button>
  )
}

function Focus({ k, d, metric, mode, setMode }: { k: Key; d: Dashboard | null; metric: Metric | null; mode: 'day' | 'month'; setMode: (m: 'day' | 'month') => void }) {
  if (k === 'health') {
    const m = metric
    return (
      <div className="health">
        <span className="health__title">Santé de la plateforme</span>
        <span className="health__label">Disponibilité globale</span>
        <span className="health__value">{m ? percent(m.availability, { digits: 2 }) : '— —'}</span>
        <div className="health__cols">
          <div><span>Requêtes traitées</span><strong>{m?.requests != null ? compact(m.requests) : '—'}</strong></div>
          <div><span>Temps de réponse moyen</span><strong>{m?.responseTimeMs != null ? `${n(m.responseTimeMs)} ms` : m?.database?.latencyMs != null ? `${n(m.database.latencyMs)} ms` : '—'}</strong></div>
          <div><span>Erreurs récentes</span><strong>{m ? percent(m.errorRate, { digits: 2 }) : '—'}</strong></div>
        </div>
      </div>
    )
  }
  const v = metric?.value
  const series = metric?.series || []
  const config = {
    members: { title: 'Nombre total de membres', value: v ?? d?.members.total, sub: `+${n(metric?.change ?? d?.members.newToday)} aujourd’hui`, positive: true, label: 'Membres', ticks: [['1', 0], ['10', 9 / 29], ['20', 19 / 29], ['30 jours', 1]] },
    presence: { title: 'Utilisateurs présents', value: v ?? d?.presence.recent, sub: 'Présence détectée durant les dernières minutes', positive: false, label: 'Présence', ticks: [['Dernières minutes', 0], ['Maintenant', 1]] },
    account_creations: mode === 'day'
      ? { title: 'Créations de comptes', value: v ?? d?.members.newToday, note: 'Aujourd’hui', sub: metric?.changePercent != null ? `${percent(metric.changePercent, { signed: true })} par rapport à hier` : '—', positive: (metric?.changePercent ?? 0) >= 0, label: 'Créations', ticks: [['00h', 0], ['06h', 0.25], ['12h', 0.5], ['18h', 0.75], ['24h', 1]] }
      : { title: 'Créations de comptes', value: v ?? d?.accounts.newThisMonth, note: 'Ce mois', sub: metric?.changePercent != null ? `${percent(metric.changePercent, { signed: true })} par rapport au mois précédent` : '—', positive: (metric?.changePercent ?? 0) >= 0, label: 'Créations', ticks: [['1', 0], ['10', 0.3], ['20', 0.63], ['Jour en cours', 1]] },
    publications: { title: 'Publications créées', value: v ?? d?.publications.today, note: 'Aujourd’hui', sub: `${n(metric?.month ?? d?.publications.thisMonth)} durant le mois`, positive: false, label: 'Publications', ticks: [['00h', 0], ['06h', 0.25], ['12h', 0.5], ['18h', 0.75], ['24h', 1]] },
  }[k] as { title: string; value?: number; note?: string; sub: string; positive: boolean; label: string; ticks: [string, number][] }
  const toggle = k === 'account_creations'
  return (
    <>
      <div className={`focus${toggle ? ' focus--toggle' : ''}`} aria-live="polite">
        <span className="focus__title">{config.title}</span>
        {toggle && <div className="focus__toggle" role="tablist"><button role="tab" aria-selected={mode === 'day'} className={mode === 'day' ? 'is-on' : ''} onClick={() => setMode('day')}>Jour</button><button role="tab" aria-selected={mode === 'month'} className={mode === 'month' ? 'is-on' : ''} onClick={() => setMode('month')}>Mois</button></div>}
        <span className="focus__value">{config.value == null ? '— —' : n(config.value)}</span>
        {config.note ? <><span className="focus__sub">{config.note}</span><span className={`focus__note${config.positive && config.sub !== '—' ? ' is-success' : ''}`}>{config.sub}</span></> : <span className={`focus__sub${config.positive ? ' is-positive' : ''}`}>{config.sub}</span>}
      </div>
      <MiniChart label={config.label} values={series.map((p) => p.value)} ticks={config.ticks} />
    </>
  )
}

/** Graphique de l'accueil : axes 0.19, courbe blanche 1.7 px à 78 %. */
export function MiniChart({ label, values, ticks, height = 176 }: { label: string; values: number[]; ticks: [string, number][]; height?: number }) {
  const W = 598
  const H = height
  const pad = { l: 2, r: 2, t: 8, b: 12 }
  const min = Math.min(...values, Infinity)
  const max = Math.max(...values, -Infinity)
  const range = max - min || 1
  const path = values.length > 1 ? values.map((v, i) => `${i ? 'L' : 'M'}${(pad.l + (i / (values.length - 1)) * (W - pad.l - pad.r)).toFixed(1)},${(pad.t + (1 - (v - min) / range) * (H - pad.t - pad.b)).toFixed(1)}`).join(' ') : ''
  return (
    <figure className="mini-chart" aria-label={`${label} : courbe`}>
      <figcaption className="mini-chart__label">{label}</figcaption>
      <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img">
        <path d={`M0.5,0 V${H - 0.5} H${W}`} fill="none" stroke="rgba(255,255,255,0.19)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {path && <path d={path} fill="none" stroke="#fff" strokeOpacity="0.78" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="mini-chart__ticks">
        {ticks.map(([text, at]) => <span key={text} style={at === 1 ? { right: 0 } : { left: `${at * 100}%` }}>{text}</span>)}
      </div>
    </figure>
  )
}
