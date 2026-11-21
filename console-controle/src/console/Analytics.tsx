/** Analyses A052–A072. */
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { api, downloadFile, type ApiError } from '../lib/api'
import { n, percent, time } from '../lib/format'
import { FigmaIcon, Spinner } from '../components/ui'
import { useShell } from './Shell'
import { DOMAINS, PERIOD_OPTIONS, type Domain, type Kpi, type Period, type Serie } from './analyticsConfig'

type Point = { day: string; value: number | null }
type Data = { available?: boolean; reason?: string; kpis?: Record<string, number | null>; series?: Record<string, Point[]> }

export function AnalyticsPage() {
  const { domain: slug } = useParams()
  const domain = DOMAINS.find((d) => d.slug === slug)
  return (
    <div className="page analytics">
      <nav className="an-rail" aria-label="Analyses" ref={(el) => { if (el) el.scrollTop = DOMAINS.findIndex((d) => d.slug === slug) >= 8 ? el.scrollHeight : 0 }}>
        {DOMAINS.filter((d) => !d.hidden).map((d) => (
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

const PREV: Record<Period, string> = { '24h': '24 h précédentes', '7d': '7 jours précédents', '30d': '30 jours précédents', '3m': '3 mois précédents', '1y': 'Année précédente' }
const BLUE = '#8cb9ea'

function DomainView({ domain }: { domain: Domain }) {
  const { can, expanded } = useShell()
  const [period, setPeriod] = useState<Period>('30d')
  const [data, setData] = useState<Data | null>(null)
  const [previous, setPrevious] = useState<Data | null>(null)
  const [comparing, setComparing] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const [updatedAt, setUpdatedAt] = useState(new Date())
  const [exporting, setExporting] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!domain.kpis) return
    let live = true
    setData(null); setError(null)
    const path = comparing ? `/admin/analytics/${domain.slug}/compare?period=${period}&compare=${period}` : `/admin/analytics/${domain.slug}?period=${period}`
    api<{ data?: Data; current?: { data: Data }; comparison?: { data: Data } }>(path)
      .then((r) => { if (!live) return; setData(r.current?.data ?? r.data ?? {}); setPrevious(r.comparison?.data ?? null); setUpdatedAt(new Date()) })
      .catch((e) => live && setError(e))
    return () => { live = false }
  }, [domain.slug, domain.kpis, period, comparing, reload])

  const periodLabel = PERIOD_OPTIONS.find(([k]) => k === period)![1]
  const unavailable = !domain.kpis || data?.available === false || Boolean(error)
  const title = domain.title || domain.label
  const periods = (
    <div className="an-periods" role="radiogroup" aria-label="Période">
      {PERIOD_OPTIONS.map(([key, label]) => <button key={key} type="button" role="radio" aria-checked={period === key} className={period === key ? 'is-on' : ''} onClick={() => setPeriod(key)}>{label}</button>)}
    </div>
  )

  // A070 : l’export occupe la page, sous le titre « Exporter l’analyse ».
  if (exporting) return (
    <>
      <h1 className="an-title">Exporter l’analyse</h1>
      {periods}
      <ExportPanel domain={domain} period={period} periodLabel={periodLabel} comparing={comparing} onClose={() => setExporting(false)} />
    </>
  )

  const cmpDomain: Domain | null = comparing && domain.series ? {
    ...domain, staticTip: true, axes: [`${domain.axes?.[0] || ''} · échelle commune`],
    series: [{ ...domain.series[0], label: periodLabel, axis: 'left' }, { key: '__prev', label: PREV[period], kind: 'dashed', color: BLUE, axis: 'left' }],
  } : null
  const cmpData: Data | null = cmpDomain && data ? { ...data, series: { ...data.series, ...(previous ? { __prev: build({ ...domain.series![0] }, previous.series || {}) } : {}) } } : null

  return (
    <>
      <h1 className="an-title">{comparing ? `${title} · Comparaison de deux périodes` : title}</h1>
      {!expanded && (
        <div className="an-actions">
          <button type="button" className={`an-action${comparing ? ' is-on' : ''}`} aria-pressed={comparing} disabled={unavailable} onClick={() => setComparing(!comparing)}><FigmaIcon name="an-compare" size={24} />Comparer</button>
          {can('analytics.export') && <button type="button" className="an-action" disabled={unavailable} onClick={() => setExporting(true)}><FigmaIcon name="an-export" size={24} />Exporter</button>}
        </div>
      )}
      {periods}
      {comparing && <span className="an-compare-label">{PREV[period]}</span>}

      {unavailable ? (
        <>
          <div className="an-state" role="status">
            <FigmaIcon name="an-unavailable" size={32} />
            <h2>Données indisponibles</h2>
            <p>Les données de cette analyse ne peuvent pas être affichées actuellement.</p>
            <button type="button" className="an-state__retry" onClick={() => setReload((x) => x + 1)}>Réessayer</button>
          </div>
          <time className="an-updated">Dernière actualisation à {time(updatedAt)}</time>
        </>
      ) : !data ? (
        <AnalyticsLoading domain={domain} />
      ) : cmpDomain && cmpData ? (
        <>
          <CompareKpis kpi={domain.kpis![0]} periodLabel={periodLabel} prevLabel={PREV[period]} value={data.kpis?.[domain.kpis![0].key]} previous={previous?.kpis?.[domain.kpis![0].key]} />
          <Chart domain={cmpDomain} data={cmpData} previous={null} rows={1} />
          <div className="an-compare-actions">
            <button type="button" onClick={() => document.querySelector<HTMLButtonElement>('.an-periods [aria-checked="true"]')?.focus()}>Modifier période principale</button>
            <button type="button" onClick={() => setPeriod(PERIOD_OPTIONS[(PERIOD_OPTIONS.findIndex(([k]) => k === period) + 1) % PERIOD_OPTIONS.length][0])}>Modifier période comparée</button>
            <button type="button" onClick={() => setComparing(false)}>Fermer comparaison</button>
          </div>
          <time className="an-updated">Actualisé à {time(updatedAt)}</time>
        </>
      ) : (
        <>
          <Kpis kpis={domain.kpis!} tight={domain.tight} values={data.kpis || {}} />
          <Chart domain={domain} data={data} previous={null} rows={domain.kpis!.length > 4 ? 2 : 1} />
          {domain.note && <p className="an-note">{domain.note}</p>}
          <time className="an-updated">Actualisé à {time(updatedAt)}</time>
        </>
      )}
    </>
  )
}

/** A069 : période principale, période comparée, différence absolue et relative. */
function CompareKpis({ kpi, periodLabel, prevLabel, value, previous }: { kpi: Kpi; periodLabel: string; prevLabel: string; value?: number | null; previous?: number | null }) {
  const diff = typeof value === 'number' && typeof previous === 'number' ? value - previous : null
  const rel = diff !== null && previous ? (diff / Math.abs(previous)) * 100 : null
  const tone = (v: number | null) => (v === null ? '' : v > 0 ? 'is-up' : v < 0 ? 'is-down' : '')
  return (
    <dl className="an-kpis an-kpis--row">
      <div className="an-kpi"><dt>Période principale · {periodLabel}</dt><dd>{fmt(kpi, value)}</dd></div>
      <div className="an-kpi"><dt>{prevLabel}</dt><dd>{fmt(kpi, previous)}</dd></div>
      <div className="an-kpi"><dt>Différence</dt><dd className={tone(diff)}>{diff === null ? '—' : `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${n(Math.abs(diff))}`}</dd></div>
      <div className="an-kpi"><dt>Différence relative</dt><dd className={tone(rel)}>{rel === null ? '—' : percent(rel, { signed: true, digits: 2 })}</dd></div>
    </dl>
  )
}

/** A072 : indicateurs « — » atténués, axes vides et indicateur de chargement au centre du graphique. */
function AnalyticsLoading({ domain }: { domain: Domain }) {
  return (
    <div className="an-wait" role="status" aria-label="Chargement de l’analyse">
      <dl className="an-wait__kpis">{domain.kpis!.slice(0, 4).map((k) => <div key={k.key}><dt>{k.label}</dt><dd>—</dd></div>)}</dl>
      <span className="an-axis-title an-wait__axis">{domain.axes?.[0]}</span>
      <div className="an-wait__plot" />
      <div className="an-wait__ticks"><span>J1</span><span>J8</span><span>J15</span><span>J22</span><span>J30</span></div>
      <div className="an-wait__spin"><Spinner size={16} /></div>
    </div>
  )
}

function fmt(kpi: Kpi, v: number | null | undefined) {
  if (v === null || v === undefined) return '—'
  if (kpi.format === 'percent') return percent(v, { digits: Math.abs(v) < 1 ? 2 : 1 })
  if (kpi.format === 'signed') return percent(v, { signed: true, digits: 2 })
  if (kpi.format === 'hours') return `${n(Math.round(v * 10) / 10)} h`
  if (kpi.format === 'decimal') return n(Math.round(v * 10) / 10)
  if (kpi.format === 'compact' && v >= 1e6) return `${String(Math.round(v / 1000) / 1000).replace('.', ',')} M`
  return n(v)
}

function Kpis({ kpis, values, tight }: { kpis: Kpi[]; values: Record<string, number | null>; tight?: boolean }) {
  return (
    <dl className={`an-kpis an-kpis--${kpis.length > 4 ? 'grid' : 'row'}${tight ? ' is-tight' : ''}`}>
      {kpis.map((k) => {
        const v = values[k.key]
        const tone = k.tone === 'auto' && typeof v === 'number' ? (v > 0 ? ' is-up' : v < 0 ? ' is-down' : '') : ''
        return (
          <div key={k.key} className="an-kpi">
            <dt>{k.label}</dt>
            <dd className={tone.trim()}>{fmt(k, v)}</dd>
          </div>
        )
      })}
    </dl>
  )
}

/** Taille réelle du graphique : le dessin suit la largeur disponible (marges du Figma), sans déformation. */
function useBox(initial: { w: number; h: number }) {
  const [box, setBox] = useState(initial)
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; if (width && height) setBox({ w: Math.round(width), h: Math.round(height) }) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [box, setEl] as const
}

function Chart({ domain, data, previous, rows }: { domain: Domain; data: Data; previous: Data | null; rows: number }) {
  const [box, boxRef] = useBox({ w: 978, h: 398 })
  const CW = box.w, CH = box.h
  const all = domain.series!.map((s) => ({ s, points: build(s, data.series || {}) })).filter((x) => x.points.length && x.points.some((p) => p.value !== null))
  const series = all.filter((x) => x.s.panel !== 'sub')
  const sub = all.filter((x) => x.s.panel === 'sub')
  const prevMain = previous && series[0] ? build(series[0].s, previous.series || {}) : []
  const len = Math.max(0, ...series.map((x) => x.points.length))
  const [hover, setHover] = useState<number | null>(null)
  const sel = hover ?? len - 1 // Date sélectionnée : la plus récente par défaut (A053).
  const stackedBars = false
  const scale = useMemo(() => {
    const range = (axis: 'left' | 'right') => {
      const vals: number[] = []
      series.filter((x) => (x.s.axis || 'left') === axis).forEach((x) => x.points.forEach((p) => p.value !== null && vals.push(p.value)))
      if (axis === 'left' && stackedBars) for (let i = 0; i < len; i++) vals.push(series.filter((x) => x.s.kind === 'bars').reduce((a, x) => a + (x.points[i]?.value || 0), 0))
      if (axis === 'left') prevMain.forEach((p) => p.value !== null && vals.push(p.value))
      if (!vals.length) return null
      let lo = Math.min(...vals), hi = Math.max(...vals)
      const bars = series.some((x) => (x.s.axis || 'left') === axis && (x.s.kind === 'bars' || x.s.kind === 'area'))
      if (!bars && lo > 0 && lo >= hi * 0.5) {
        // Axe décalé (ex. 200 k – 260 k) : trois graduations régulières.
        const step = nice((hi - lo) / 2 || hi || 1)
        lo = Math.floor(lo / step) * step
        hi = Math.max(lo + step * 2, Math.ceil(hi / step) * step)
      } else { lo = 0; hi = niceCeil(hi) }
      return { lo, hi, ticks: [lo, lo + (hi - lo) / 2, hi] }
    }
    return { left: range('left'), right: range('right') }
  }, [data, previous, CH]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!len) return <p className="an-nodata">Aucune donnée sur cette période.</p>
  const x = (i: number) => (len === 1 ? CW / 2 : (i / (len - 1)) * CW)
  const y = (v: number, axis: 'left' | 'right' = 'left') => { const sc = scale[axis] || scale.left!; return CH - ((v - sc.lo) / (sc.hi - sc.lo || 1)) * CH }
  const path = (pts: Point[], axis?: 'left' | 'right') => pts.map((p, i) => p.value === null ? '' : `${i && pts[i - 1]?.value !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value, axis).toFixed(1)}`).join('')
  const barSeries = series.filter((s) => s.s.kind === 'bars')
  const bw = 3
  const tickIdx = len === 30 ? [0, 7, 14, 21, 29] : len >= 5 ? [0, 1, 2, 3, 4].map((k) => Math.round((k * (len - 1)) / 4)) : Array.from({ length: len }, (_, i) => i)
  const label = (i: number) => (len >= 28 ? `J${i + 1}` : new Date(series[0].points[i]?.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))
  const pct = (v: number, of: number) => `${(v / of) * 100}%`
  const stackTop = (i: number, upto: number) => barSeries.slice(0, upto + 1).reduce((a, x) => a + (x.points[i]?.value || 0), 0)

  return (
    <figure ref={boxRef} className={`an-chart an-chart--rows${rows}${sub.length ? ' has-sub' : ''}`}>
      <figcaption className="sr-only">{domain.label} — évolution sur la période</figcaption>
      <span className="an-axis-title an-axis-title--left">{domain.axes?.[0]}</span>
      {domain.axes?.[1] && scale.right && <span className="an-axis-title an-axis-title--right">{domain.axes[1]}</span>}
      {scale.left?.ticks.map((t, i) => <span key={`l${i}`} className="an-tick an-tick--left" style={{ top: pct(y(t), CH) }}>{tick(t)}</span>)}
      {scale.right?.ticks.map((t, i) => <span key={`r${i}`} className="an-tick an-tick--right" style={{ top: pct(y(t, 'right'), CH) }}>{tick(t)}</span>)}
      <svg width="100%" height="100%" viewBox={`0 0 ${CW} ${CH}`} preserveAspectRatio="none" className="an-svg" onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(len - 1, Math.round(((e.clientX - r.left) / r.width) * (len - 1))))) }}>
        <path d={`M0,0V${CH}H${CW}${scale.right ? 'V0' : ''}`} fill="none" stroke="#fff" />
        {series.filter((s) => s.s.kind === 'area').map(({ s, points }) => (
          <path key={s.key} d={`${path(points, s.axis)}L${x(points.length - 1)},${CH}L0,${CH}Z`} fill={s.color} fillOpacity={s.solid ? 1 : 0.05} stroke={s.color} strokeOpacity={s.strong || s.solid ? 1 : 0.24} strokeWidth={s.strong ? 1.5 : 1} />
        ))}
        {Array.from({ length: len }, (_, i) => {
          let base = 0
          return barSeries.map(({ s, points }, j) => {
            const v = points[i]?.value
            if (v === null || v === undefined) return null
            const axis = s.axis || 'left'
            const top = y(v + base, axis), bottom = y(base, axis)
            if (stackedBars) base += v
            const bx = x(i) - bw / 2 + (j - (barSeries.length - 1) / 2) * 5
            return <rect key={`${s.key}${i}`} x={Math.max(0, Math.min(CW - bw, bx))} y={top} width={bw} height={Math.max(0, bottom - top)} fill={s.color} />
          })
        })}
        {prevMain.length > 0 && <path d={path(prevMain)} fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="1.2" strokeDasharray="4 4" />}
        {series.filter((s) => s.s.kind === 'line' || s.s.kind === 'dashed' || s.s.kind === 'dashed2').map(({ s, points }) => (
          <path key={s.key} d={path(points, s.axis)} fill="none" stroke={s.color} strokeWidth="1.7" strokeDasharray={DASH[s.kind]} strokeLinecap={s.kind === 'dashed' ? 'round' : 'butt'} />
        ))}
        {(hover !== null || domain.staticTip) && <line x1={x(sel)} y1="0" x2={x(sel)} y2={CH} stroke="#fff" strokeDasharray="3 5" />}
      </svg>
      {series.map(({ s, points }, j) => {
        const v = points[sel]?.value
        if (v === null || v === undefined) return null
        const top = s.kind === 'bars' && stackedBars ? stackTop(sel, barSeries.findIndex((b) => b.s.key === s.key)) : v
        return <Marker key={s.key} s={s} style={{ left: pct(x(sel), CW), top: pct(y(top, s.axis), CH), zIndex: 3 - j }} />
      })}
      {sub.length > 0 && <SubPanel title={domain.sub || sub[0].s.label} series={sub} len={len} sel={sel} cw={CW} />}
      <div className="an-xticks">{tickIdx.map((i) => <span key={i}>{label(i)}</span>)}</div>
      {(hover !== null || domain.staticTip) && <div className="an-tip" role="status">
        <b>{label(sel)}</b>
        {all.map(({ s, points }) => <div key={s.key}><Marker s={s} inline /><span>{s.label}</span><span>{fmtSerie(s, points[sel]?.value)}</span></div>)}
        {prevMain.length > 0 && <div><span className="an-mark an-mark--prev" /><span>Période précédente</span><span>{n(prevMain[sel]?.value)}</span></div>}
      </div>}
      <ul className="an-legend">
        {all.map(({ s }) => <li key={s.key}><Encoding s={s} />{s.label}</li>)}
        {prevMain.length > 0 && <li><svg width="28" height="14"><line x1="0" y1="7" x2="28" y2="7" stroke="#fff" strokeOpacity=".42" strokeDasharray="4 4" /></svg>Période précédente</li>}
      </ul>
    </figure>
  )
}

const DASH: Record<Serie['kind'], string | undefined> = { line: undefined, dashed: '2 6', dashed2: '7 5', bars: undefined, area: undefined }
const isRate = (s: Serie) => /\((%|h)\)/.test(s.label)
const fmtSerie = (s: Serie, v: number | null | undefined) => (v === null || v === undefined ? '—' : isRate(s) ? `${n(Math.round(v * 10) / 10)}${s.label.includes('(%)') ? ' %' : ' h'}` : n(v))

/** Applique la transformation déclarée (cumul, moyenne glissante, rapport) à des séries réelles du serveur. */
function build(s: Serie, src: Record<string, Point[]>): Point[] {
  if (s.meanOf) return rollingMean(src[s.meanOf] || [])
  if (s.ratioOf) {
    const [a, b] = s.ratioOf.map((k) => src[k] || [])
    let na = 0, nb = 0
    return a.map((p, i) => { na += p.value || 0; nb += b[i]?.value || 0; return { day: p.day, value: nb ? Math.round((na * 1000) / nb) / 10 : null } })
  }
  const pts = src[s.key] || []
  if (!s.cumulative) return pts
  let total = 0
  return pts.map((p) => { if (p.value !== null) total += p.value; return { day: p.day, value: p.value === null ? null : total } })
}

function SubPanel({ title, series, len, sel, cw: CW }: { title: string; series: { s: Serie; points: Point[] }[]; len: number; sel: number; cw: number }) {
  const vals = series.flatMap((x) => x.points.map((p) => p.value).filter((v): v is number => v !== null))
  const percentScale = series.every((x) => x.s.label.includes('(%)'))
  const hi = percentScale ? 100 : niceCeil(Math.max(1, ...vals)), lo = 0
  const H = 22, x = (i: number) => (len === 1 ? CW / 2 : (i / (len - 1)) * CW), y = (v: number) => H - ((v - lo) / (hi - lo || 1)) * H
  const path = (pts: Point[]) => pts.map((p, i) => (p.value === null ? '' : `${i && pts[i - 1]?.value !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)).join('')
  const ticks = [hi, (hi + lo) / 2, lo]
  const labels = len === 30 ? [0, 7, 14, 21, 29] : [0, 1, 2, 3, 4].map((k) => Math.round((k * (len - 1)) / 4))
  return (
    <div className="an-sub">
      <span className="an-sub__title">{title}</span>
      {ticks.map((t, i) => <span key={i} className="an-tick an-tick--left an-tick--sub" style={{ top: `${(y(t) / H) * 100}%` }}>{tick(t)}</span>)}
      <div className="an-xticks">{labels.map((i) => <span key={i}>{len >= 28 ? `J${i + 1}` : i + 1}</span>)}</div>
      <svg width="100%" height={H} viewBox={`0 0 ${CW} ${H}`} preserveAspectRatio="none" className="an-svg">
        <path d={`M0,0V${H}H${CW}`} fill="none" stroke="#fff" />
        {series.map(({ s, points }) => s.kind === 'area'
          ? <path key={s.key} d={`${path(points)}L${x(points.length - 1)},${H}L0,${H}Z`} fill={s.color} fillOpacity=".05" stroke={s.color} strokeWidth="1.5" />
          : <path key={s.key} d={path(points)} fill="none" stroke={s.color} strokeWidth="1.5" strokeDasharray={s.kind === 'dashed' && s.color === '#ff9b9b' ? '3 5' : DASH[s.kind]} />)}
        <line x1={x(sel)} y1="0" x2={x(sel)} y2={H} stroke="#fff" strokeDasharray="3 5" />
      </svg>
    </div>
  )
}

function rollingMean(points: Point[]): Point[] {
  return points.map((p, i) => {
    const win = points.slice(Math.max(0, i - 29), i + 1).filter((q) => q.value !== null)
    return { day: p.day, value: win.length ? Math.round(win.reduce((a, q) => a + (q.value as number), 0) / win.length) : null }
  })
}

/** Plafond « rond » de la maquette : 118 400 → 120 k, 286 430 → 300 k, 8,4 M → 9 M, 3 480 → 4 k. */
function niceCeil(v: number) {
  if (v <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(v)), f = v / p
  return (f < 2 ? Math.ceil(f * 5 - 1e-9) / 5 : Math.ceil(f - 1e-9)) * p
}
const tick = (v: number) => {
  const a = Math.abs(v), t = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',')
  return a >= 1e6 ? `${t(v / 1e6)} M` : a >= 1000 ? `${t(v / 1000)} k` : t(v)
}

function nice(v: number) { const p = 10 ** Math.floor(Math.log10(v)); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p }

/** Repères de la maquette : cercle (courbe), losange (pointillés), carré (barres), croix (aire). */
const MARK: Record<Serie['kind'], string> = { line: 'circle', dashed: 'diamond', dashed2: 'square', bars: 'square', area: 'cross' }
function Marker({ s, inline, style }: { s: Serie; inline?: boolean; style?: CSSProperties }) {
  return <span className={`an-mark an-mark--${MARK[s.kind]}${inline ? '' : ' an-mark--plot'}`} style={{ color: s.color, ...style }} aria-hidden="true" />
}
function Encoding({ s }: { s: Serie }) {
  return (
    <svg width="28" height="14" aria-hidden="true">
      {s.kind === 'bars' ? <>
        <rect x="9" y="6" width="3" height="8" fill={s.color} /><rect x="17" y="1" width="3" height="13" fill={s.color} /><rect x="25" y="4" width="3" height="10" fill={s.color} />
      </> : <line x1="0" y1="7.5" x2="28" y2="7.5" stroke={s.color} strokeWidth="1.5" strokeDasharray={s.kind === 'dashed' ? '2 4' : s.kind === 'dashed2' ? '7 5' : undefined} />}
      {s.kind === 'dashed2' && <rect x="10" y="4" width="7" height="7" fill={s.color} />}
      {s.kind === 'line' && <circle cx="13.5" cy="7.5" r="3.5" fill={s.color} />}
      {s.kind === 'dashed' && <rect x="10.5" y="5" width="5" height="5" fill={s.color} transform="rotate(45 13 7.5)" />}
      {s.kind === 'area' && <path d="M10 3.5l8 8M18 3.5l-8 8" stroke={s.color} strokeWidth="1.5" />}
    </svg>
  )
}

/** A070 : formats PDF, CSV ou PNG et contenu de l’export. */
function ExportPanel({ domain, period, periodLabel, comparing, onClose }: { domain: Domain; period: Period; periodLabel: string; comparing: boolean; onClose: () => void }) {
  const [format, setFormat] = useState<'pdf' | 'csv' | 'png'>('pdf')
  const [opts, setOpts] = useState({ chart: true, values: true, comparison: true })
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function go() {
    setBusy(true); setFailed(false)
    try {
      if (format === 'csv') await downloadFile(`/admin/analytics/${domain.slug}/export?period=${period}&format=csv`, `${domain.slug}-${period}.csv`)
      else {
        const r = await api<{ data: Data }>(`/admin/analytics/${domain.slug}?period=${period}`)
        await exportVisual(format, domain, r.data, periodLabel, opts)
        await api(`/admin/analytics/${domain.slug}/export?period=${period}&format=json`).catch(() => undefined) // trace au journal
      }
      onClose()
    } catch { setFailed(true) } finally { setBusy(false) }
  }
  const box = (on: boolean) => <FigmaIcon name={on ? 'an-check-on' : 'an-check-off'} size={20} />
  return (
    <section className="an-export" aria-label="Exporter l’analyse">
      <h2>{domain.title || domain.label}</h2>
      <p>{periodLabel}{comparing ? ` · Comparaison active : ${PREV[period]}` : ''}</p>
      <div className="an-export__formats" role="radiogroup" aria-label="Format">
        {(['pdf', 'csv', 'png'] as const).map((f) => <button key={f} type="button" role="radio" aria-checked={format === f} className={format === f ? 'is-on' : ''} onClick={() => setFormat(f)}><FigmaIcon name={format === f ? 'an-check-on' : 'an-check-off'} size={18} />{f.toUpperCase()}</button>)}
      </div>
      <div className="an-export__opts">
        {([['chart', 'Inclure le graphique'], ['values', 'Inclure les valeurs agrégées'], ['comparison', 'Inclure la période de comparaison si active']] as const).map(([k, l]) => (
          <button key={k} type="button" role="checkbox" aria-checked={opts[k]} onClick={() => setOpts({ ...opts, [k]: !opts[k] })}>{box(opts[k])}{l}</button>
        ))}
      </div>
      {failed && <p className="an-export__error" role="alert">L’export n’a pas pu être généré. Réessayez.</p>}
      <div className="an-export__actions">
        <button type="button" disabled={busy} onClick={go}>{busy ? <Spinner size={20} /> : <FigmaIcon name="an-download" size={20} />}{busy ? 'Export en cours' : 'Exporter'}</button>
        <button type="button" onClick={onClose}>Annuler</button>
      </div>
    </section>
  )
}

/** PNG : le graphique affiché, rendu sur fond noir. PDF : page d’impression du navigateur (indicateurs + graphique). */
async function exportVisual(format: 'pdf' | 'png', domain: Domain, data: Data, periodLabel: string, opts: { chart: boolean; values: boolean }) {
  const svg = document.querySelector<SVGSVGElement>('.an-svg')
  const title = `${domain.title || domain.label} — ${periodLabel}`
  const kpis = opts.values ? (domain.kpis || []).map((k) => `<div><span>${k.label}</span><b>${fmt(k, data.kpis?.[k.key])}</b></div>`).join('') : ''
  const chart = opts.chart && svg ? new XMLSerializer().serializeToString(svg) : ''
  if (format === 'pdf') {
    const w = window.open('', '_blank')
    if (!w) throw new Error('popup')
    w.document.write(`<!doctype html><html lang="fr"><head><title>${title}</title><style>body{font:14px Inter,system-ui,sans-serif;margin:32px;color:#000}h1{font-size:20px;font-weight:500}.k{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:24px 0}.k span{display:block;color:#555;font-size:12px}.k b{font-size:22px;font-weight:400}svg{width:100%;height:320px;background:#000}</style></head><body><h1>${title}</h1><div class="k">${kpis}</div>${chart}<p style="color:#555;font-size:11px">Données agrégées, sans information personnelle. Exporté le ${new Date().toLocaleString('fr-FR')}.</p></body></html>`)
    w.document.close(); w.focus(); w.print()
    return
  }
  if (!svg) throw new Error('no chart')
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(chart.replace('<svg', `<svg width="${1956}" height="${796}"`))}`
  await img.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: 1956, height: 796 })
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0)
  const a = Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: `${domain.slug}.png` })
  a.click()
}
