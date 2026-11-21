/** Analyses A052–A072. */
import { useEffect, useMemo, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { ChartNoAxesColumn, CircleAlert } from 'lucide-react'
import { api, downloadFile, type ApiError } from '../lib/api'
import { compact, n, percent, time } from '../lib/format'
import { Button, FigmaIcon, LinkButton, Lucide, Spinner } from '../components/ui'
import { Dialog, FullState, useShell } from './Shell'
import { DOMAINS, PERIOD_OPTIONS, type Domain, type Kpi, type Period, type Serie } from './analyticsConfig'

type Point = { day: string; value: number | null }
type Data = { available?: boolean; reason?: string; kpis?: Record<string, number | null>; series?: Record<string, Point[]> }

export function AnalyticsPage() {
  const { domain: slug } = useParams()
  const domain = DOMAINS.find((d) => d.slug === slug)
  return (
    <div className="page analytics">
      <nav className="an-rail" aria-label="Analyses">
        {DOMAINS.map((d) => (
          <NavLink key={d.slug} to={`/analyses/${d.slug}`} className={({ isActive }) => `sq an-rail__item${isActive ? ' is-selected' : ''}`} aria-label={d.label} title={d.label}>
            <FigmaIcon name={d.icon} size={24} />
          </NavLink>
        ))}
      </nav>
      {domain ? <DomainView key={domain.slug} domain={domain} /> : (
        <div className="an-empty"><h1>Analyses</h1><p>Sélectionnez une analyse</p></div>
      )}
    </div>
  )
}

function DomainView({ domain }: { domain: Domain }) {
  const { can } = useShell()
  const navigate = useNavigate()
  const [period, setPeriod] = useState<Period>('30d')
  const [data, setData] = useState<Data | null>(null)
  const [previous, setPrevious] = useState<Data | null>(null)
  const [comparing, setComparing] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const [updatedAt, setUpdatedAt] = useState(new Date())
  const [exporting, setExporting] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    setData(null); setError(null)
    const path = comparing ? `/admin/analytics/${domain.slug}/compare?period=${period}&compare=${period}` : `/admin/analytics/${domain.slug}?period=${period}`
    api<{ data?: Data; current?: { data: Data }; comparison?: { data: Data } }>(path)
      .then((r) => { if (!live) return; setData(r.current?.data ?? r.data ?? {}); setPrevious(r.comparison?.data ?? null); setUpdatedAt(new Date()) })
      .catch((e) => live && setError(e))
    return () => { live = false }
  }, [domain.slug, period, comparing, reload])

  const unavailable = !domain.kpis || data?.available === false
  return (
    <>
      <h1 className="an-title">{domain.label}</h1>
      {!unavailable && (
        <div className="an-actions">
          <button type="button" className={`an-action${comparing ? ' is-on' : ''}`} aria-pressed={comparing} onClick={() => setComparing(!comparing)}><FigmaIcon name="an-compare" size={20} />Comparer</button>
          {can('analytics.export') && <button type="button" className="an-action" onClick={() => setExporting(true)}><FigmaIcon name="an-export" size={20} />Exporter</button>}
        </div>
      )}
      {!unavailable && (
        <div className="an-periods" role="radiogroup" aria-label="Période">
          {PERIOD_OPTIONS.map(([key, label]) => <button key={key} type="button" role="radio" aria-checked={period === key} className={period === key ? 'is-on' : ''} onClick={() => setPeriod(key)}>{label}</button>)}
        </div>
      )}

      {unavailable ? (
        <FullState icon={<Lucide icon={ChartNoAxesColumn} size={32} />} title="Analyse indisponible" text="Les données nécessaires à cette analyse ne sont pas encore collectées." note="Les indicateurs apparaîtront dès que la collecte sera active." actions={<LinkButton onClick={() => navigate('/analyses/global')}>Revenir à la vue globale</LinkButton>} />
      ) : error ? (
        <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="L’analyse n’a pas pu être chargée" text="Les données sont momentanément indisponibles." actions={<LinkButton onClick={() => setReload((x) => x + 1)}>Réessayer</LinkButton>} />
      ) : !data ? (
        <div className="an-loading" role="status" aria-label="Chargement de l’analyse"><Spinner size={40} /></div>
      ) : (
        <>
          <Kpis kpis={domain.kpis!} values={data.kpis || {}} previous={comparing ? previous?.kpis : undefined} />
          <Chart domain={domain} data={data} previous={comparing ? previous : null} rows={domain.kpis!.length > 4 ? 2 : 1} />
          <time className="an-updated">Actualisé à {time(updatedAt)}</time>
        </>
      )}
      {exporting && <ExportDialog domain={domain} period={period} onClose={() => setExporting(false)} />}
    </>
  )
}

function fmt(kpi: Kpi, v: number | null | undefined) {
  if (v === null || v === undefined) return '—'
  if (kpi.format === 'percent') return percent(v)
  if (kpi.format === 'signed') return percent(v, { signed: true, digits: 2 })
  if (kpi.format === 'hours') return `${n(Math.round(v * 10) / 10)} h`
  if (kpi.format === 'decimal') return n(Math.round(v * 10) / 10)
  return n(v)
}

function Kpis({ kpis, values, previous }: { kpis: Kpi[]; values: Record<string, number | null>; previous?: Record<string, number | null> }) {
  return (
    <dl className={`an-kpis an-kpis--${kpis.length > 4 ? 'grid' : 'row'}`}>
      {kpis.map((k) => {
        const v = values[k.key]
        const tone = k.tone === 'auto' && typeof v === 'number' ? (v > 0 ? ' is-up' : v < 0 ? ' is-down' : '') : ''
        const p = previous?.[k.key]
        const delta = typeof v === 'number' && typeof p === 'number' && p !== 0 && !k.format ? ((v - p) / Math.abs(p)) * 100 : null
        return (
          <div key={k.key} className="an-kpi">
            <dt>{k.label}</dt>
            <dd className={tone.trim()}>{fmt(k, v)}</dd>
            {previous && <dd className="an-kpi__prev">{delta === null ? 'Période précédente : —' : `${percent(delta, { signed: true })} vs période précédente`}</dd>}
          </div>
        )
      })}
    </dl>
  )
}

const CW = 978, CH = 398

function Chart({ domain, data, previous, rows }: { domain: Domain; data: Data; previous: Data | null; rows: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const series = domain.series!.map((s) => ({ s, points: data.series?.[s.key] || [] })).filter((x) => x.points.length)
  const prevMain = previous && series[0] ? previous.series?.[series[0].s.key] || [] : []
  const len = Math.max(0, ...series.map((x) => x.points.length))
  const stackedBars = domain.slug === 'publications'
  const scale = useMemo(() => {
    const range = (axis: 'left' | 'right') => {
      const vals: number[] = []
      series.filter((x) => (x.s.axis || 'left') === axis).forEach((x) => x.points.forEach((p) => p.value !== null && vals.push(p.value)))
      if (axis === 'left' && stackedBars) for (let i = 0; i < len; i++) vals.push(series.filter((x) => x.s.kind === 'bars').reduce((a, x) => a + (x.points[i]?.value || 0), 0))
      if (axis === 'left') prevMain.forEach((p) => p.value !== null && vals.push(p.value))
      if (!vals.length) return null
      let lo = Math.min(...vals), hi = Math.max(...vals)
      const bars = series.some((x) => (x.s.axis || 'left') === axis && x.s.kind === 'bars')
      if (bars || lo > 0 && lo < hi * 0.5) lo = 0
      const step = nice((hi - lo) / 2 || hi || 1)
      lo = Math.floor(lo / step) * step
      hi = Math.max(lo + step * 2, Math.ceil(hi / step) * step)
      return { lo, hi, ticks: [lo, lo + (hi - lo) / 2, hi] }
    }
    return { left: range('left'), right: range('right') }
  }, [data, previous]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!len) return <p className="an-nodata">Aucune donnée sur cette période.</p>
  const x = (i: number) => (len === 1 ? CW / 2 : (i / (len - 1)) * CW)
  const y = (v: number, axis: 'left' | 'right' = 'left') => { const sc = scale[axis] || scale.left!; return CH - ((v - sc.lo) / (sc.hi - sc.lo || 1)) * CH }
  const path = (pts: Point[], axis?: 'left' | 'right') => pts.map((p, i) => p.value === null ? '' : `${i && pts[i - 1]?.value !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value, axis).toFixed(1)}`).join('')
  const barSeries = series.filter((s) => s.s.kind === 'bars')
  const bw = Math.max(2, Math.min(18, (CW / len) * 0.5 / (stackedBars ? 1 : barSeries.length || 1)))
  const ticksX = [0, 7, 14, 21, 29].filter((i) => i < len)
  const label = (i: number) => (len >= 28 ? `J${i + 1}` : new Date(series[0].points[i]?.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))

  return (
    <figure className={`an-chart an-chart--rows${rows}`}>
      <figcaption className="sr-only">{domain.label} — évolution sur la période</figcaption>
      <span className="an-axis-title an-axis-title--left">{domain.axes?.[0]}</span>
      {domain.axes?.[1] && scale.right && <span className="an-axis-title an-axis-title--right">{domain.axes[1]}</span>}
      {scale.left?.ticks.map((t, i) => <span key={`l${i}`} className="an-tick an-tick--left" style={{ top: `${(y(t) / CH) * 100}%` }}>{compact(t)}</span>)}
      {scale.right?.ticks.map((t, i) => <span key={`r${i}`} className="an-tick an-tick--right" style={{ top: `${(y(t, 'right') / CH) * 100}%` }}>{compact(t)}</span>)}
      <svg width="100%" height="100%" viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none" className="an-svg" onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(len - 1, Math.round(((e.clientX - r.left) / r.width) * (len - 1))))) }}>
        <line x1="0" y1={CH} x2={CW} y2={CH} stroke="#fff" vectorEffect="non-scaling-stroke" />
        <line x1="0" y1="0" x2="0" y2={CH} stroke="#fff" />
        {scale.right && <line x1={CW} y1="0" x2={CW} y2={CH} stroke="#fff" />}
        {series.filter((s) => s.s.kind === 'area').map(({ s, points }) => (
          <path key={s.key} d={`${path(points, s.axis)}L${x(points.length - 1)},${CH}L0,${CH}Z`} fill={s.color} fillOpacity=".05" stroke={s.color} strokeOpacity=".24" />
        ))}
        {Array.from({ length: len }, (_, i) => {
          let base = 0
          return barSeries.map(({ s, points }, j) => {
            const v = points[i]?.value
            if (v === null || v === undefined) return null
            const axis = s.axis || 'left'
            const top = y(v + base, axis), bottom = y(base, axis)
            if (stackedBars) base += v
            const bx = stackedBars ? x(i) - bw / 2 : x(i) - (bw * barSeries.length) / 2 + j * bw
            return <rect key={`${s.key}${i}`} x={bx} y={top} width={bw - (stackedBars ? 0 : 1)} height={Math.max(0, bottom - top)} fill={s.color} opacity=".7" />
          })
        })}
        {prevMain.length > 0 && <path d={path(prevMain)} fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="1.2" strokeDasharray="4 4" />}
        {series.filter((s) => s.s.kind === 'line' || s.s.kind === 'dashed').map(({ s, points }) => (
          <path key={s.key} d={path(points, s.axis)} fill="none" stroke={s.color} strokeWidth={s.kind === 'line' ? 1.7 : 1.5} strokeDasharray={s.kind === 'dashed' ? '2 6' : undefined} strokeLinecap="round" />
        ))}
        {hover !== null && <line x1={x(hover)} y1="0" x2={x(hover)} y2={CH} stroke="#fff" />}
      </svg>
      {ticksX.map((i) => <span key={i} className="an-xtick" style={{ left: `${(x(i) / CW) * 100}%` }}>{label(i)}</span>)}
      {hover !== null && (
        <div className="an-tip" style={{ left: `min(calc(${(x(hover) / CW) * 100}% + 16px), calc(100% - 228px))` }}>
          <b>{label(hover)}</b>
          {series.map(({ s, points }) => <div key={s.key}><Marker s={s} /><span>{s.label}</span><span>{n(points[hover]?.value)}</span></div>)}
          {prevMain.length > 0 && <div><span className="an-mark an-mark--prev" /><span>Période précédente</span><span>{n(prevMain[hover]?.value)}</span></div>}
        </div>
      )}
      <ul className="an-legend">
        {series.map(({ s }) => <li key={s.key}><Encoding s={s} />{s.label}</li>)}
        {prevMain.length > 0 && <li><svg width="28" height="14"><line x1="0" y1="7" x2="28" y2="7" stroke="#fff" strokeOpacity=".42" strokeDasharray="4 4" /></svg>Période précédente</li>}
      </ul>
    </figure>
  )
}

function nice(v: number) { const p = 10 ** Math.floor(Math.log10(v)); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p }

function Marker({ s }: { s: Serie }) { return <span className={`an-mark an-mark--${s.kind}`} style={{ color: s.color }} aria-hidden="true" /> }
function Encoding({ s }: { s: Serie }) {
  return (
    <svg width="28" height="14" aria-hidden="true">
      {s.kind === 'bars' && <rect x="8" y="2" width="12" height="12" fill={s.color} opacity=".7" />}
      {s.kind === 'area' && <rect x="0" y="3" width="28" height="9" fill={s.color} fillOpacity=".05" stroke={s.color} strokeOpacity=".24" />}
      {(s.kind === 'line' || s.kind === 'dashed') && <line x1="0" y1="7" x2="28" y2="7" stroke={s.color} strokeWidth={s.kind === 'line' ? 1.7 : 1.5} strokeDasharray={s.kind === 'dashed' ? '2 6' : undefined} strokeLinecap="round" />}
    </svg>
  )
}

function ExportDialog({ domain, period, onClose }: { domain: Domain; period: Period; onClose: () => void }) {
  const [format, setFormat] = useState<'csv' | 'json'>('csv')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function go() {
    setBusy(true); setFailed(false)
    try { await downloadFile(`/admin/analytics/${domain.slug}/export?period=${period}&format=${format}`, `${domain.slug}-${period}.${format}`); onClose() }
    catch { setFailed(true) } finally { setBusy(false) }
  }
  const label = PERIOD_OPTIONS.find(([k]) => k === period)?.[1]
  return (
    <Dialog title="Exporter l’analyse" onClose={onClose}>
      <p className="dialog__text">{domain.label} · {label}. Les données exportées sont agrégées et ne contiennent aucune information personnelle.</p>
      <div className="an-periods an-periods--dialog" role="radiogroup" aria-label="Format">
        {(['csv', 'json'] as const).map((f) => <button key={f} type="button" role="radio" aria-checked={format === f} className={format === f ? 'is-on' : ''} onClick={() => setFormat(f)}>{f.toUpperCase()}</button>)}
      </div>
      {failed && <p className="dialog__error" role="alert">L’export n’a pas pu être généré. Réessayez.</p>}
      <div className="dialog__actions">
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={busy} loadingLabel="Export en cours" onClick={go}>Exporter</Button>
      </div>
    </Dialog>
  )
}
