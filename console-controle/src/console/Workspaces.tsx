/**
 * Espaces de travail : Modération (outils), Gestion (choix de l'espace),
 * Gestion administrative et Gestion de la plateforme. Chaque outil est un vrai
 * poste de travail : ajout, modification, suppression, recherche, filtres d'état.
 */
import { useRealtime } from '../lib/realtime'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, BadgeCheck, BellRing, CheckCircle2, FileKey2, Building2, CircleAlert, Cookie, Globe2, ImagePlus, Inbox, Megaphone, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { api, uploadMedia, type ApiError } from '../lib/api'
import { n, shortDateTime } from '../lib/format'
import { Button, Lucide, Spinner } from '../components/ui'
import { Dialog, FullState, useShell } from './Shell'
import { ManagementPage, ModerationPage } from './Pages'
import { MODERATION, OFFICE, PLATFORM, type FieldDef, type ToolDef, type Workspace } from './workspaceConfig'
import '../styles/workspaces.css'

type Rec = { id: string; title: string; status: string; data: Record<string, unknown>; created_at: string; updated_at: string }
const send = <T,>(path: string, method: string, body?: unknown) => api<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })
const errText = (e: unknown, fallback: string) => (e as ApiError)?.status === 403 ? 'Votre rôle ne permet pas cette action.' : (e as Error)?.message || fallback

/* ───────── Rail d'outils (même verre que les Analyses) ───────── */

function ToolRail({ ws, counts }: { ws: Workspace; counts?: Record<string, { open: number; total: number }> }) {
  return (
    <nav className="an-rail ws-rail" aria-label={`Outils · ${ws.title}`}>
      {ws.tools.map((t) => (
        <NavLink key={t.slug} to={t.special === 'link' && t.to ? t.to : `${ws.base}/${t.slug}`} className={({ isActive }) => `sq an-rail__item${isActive ? ' is-selected' : ''}`} aria-label={t.label} title={t.label}>
          <Lucide icon={t.icon} size={22} />
          {counts?.[t.slug]?.open ? <span className="ws-rail__count">{counts[t.slug].open > 99 ? '99+' : counts[t.slug].open}</span> : null}
        </NavLink>
      ))}
    </nav>
  )
}

function useCounts(ws: Workspace['id']) {
  const [counts, setCounts] = useState<Record<string, { open: number; total: number }>>()
  const [tick, setTick] = useState(0)
  useEffect(() => { api<{ counts: Record<string, { open: number; total: number }> }>(`/admin/workspaces/${ws}/summary`).then((r) => setCounts(r.counts)).catch(() => setCounts(undefined)) }, [ws, tick])
  return { counts, refresh: useCallback(() => setTick((t) => t + 1), []) }
}

/* ───────── Téléversement d’image ou de vidéo ───────── */

const isVideo = (u: string) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u)

export function MediaPicker({ value, onChange, disabled }: { value: string; onChange: (url: string) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (file?: File | null) => {
    if (!file) return
    setBusy(true); setErr('')
    try { onChange((await uploadMedia(file)).url) } catch (e) { setErr(errText(e, 'Envoi impossible')) } finally { setBusy(false) }
  }
  return (
    <div className="ws-media">
      {value ? (
        <div className="ws-media__preview">
          {isVideo(value) ? <video src={value} controls muted playsInline /> : <img src={value} alt="" />}
          {!disabled && <button type="button" className="round" aria-label="Retirer le média" onClick={() => onChange('')}><Lucide icon={X} size={16} /></button>}
        </div>
      ) : (
        <label className={`ws-media__drop${disabled ? ' is-disabled' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!disabled) void pick(e.dataTransfer.files?.[0]) }}>
          {busy ? <Spinner size={22} /> : <Lucide icon={ImagePlus} size={24} />}
          <span>{busy ? 'Envoi en cours…' : 'Déposez une image ou une vidéo, ou cliquez pour choisir'}</span>
          <input type="file" accept="image/*,video/*" hidden disabled={disabled || busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
        </label>
      )}
      {err && <p className="ws-error">{err}</p>}
    </div>
  )
}

/* ───────── Outil générique (fiches) ───────── */

function fmtValue(f: FieldDef, v: unknown) {
  if (v === undefined || v === null || v === '') return '—'
  if (f.type === 'money') return `${n(v)} XOF`
  if (f.type === 'date') return new Date(String(v)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
  return String(v)
}

function RecordTool({ ws, tool, onChanged }: { ws: Workspace; tool: ToolDef; onChanged: () => void }) {
  const { can } = useShell()
  const writable = can(`${ws.id}.write`) || can('*')
  const [items, setItems] = useState<Rec[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<Rec | 'new' | null>(null)
  const [confirm, setConfirm] = useState<Rec | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t) }, [q])
  useEffect(() => {
    let live = true
    setItems(null); setError(null)
    api<{ items: Rec[] }>(`/admin/workspaces/${ws.id}/${tool.slug}?limit=100${term ? `&q=${encodeURIComponent(term)}` : ''}${status ? `&status=${status}` : ''}`)
      .then((r) => live && setItems(r.items)).catch((e) => live && setError(e))
    return () => { live = false }
  }, [ws.id, tool.slug, term, status, tick])
  const reload = () => { setTick((t) => t + 1); onChanged() }
  const statusLabel = (s: string) => tool.statuses.find(([k]) => k === s)?.[1] || s
  const shown = tool.fields.filter((f) => f.type !== 'textarea' && f.type !== 'media').slice(0, 3)
  const counts = useMemo(() => Object.fromEntries(tool.statuses.map(([k]) => [k, (items || []).filter((i) => i.status === k).length])), [items, tool.statuses])
  return (
    <div className="ws-page">
      <header className="ws-head">
        <div><p className="ws-kicker">{ws.title}</p><h1>{tool.label}</h1><p className="ws-desc">{tool.desc}</p></div>
        <div className="ws-head__tools">
          <label className="ws-search"><Lucide icon={Search} size={18} /><input type="search" placeholder="Rechercher" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {writable && <Button onClick={() => setEditing('new')}><Lucide icon={Plus} size={18} />Ajouter</Button>}
        </div>
      </header>
      <div className="ws-filters" role="tablist" aria-label="États">
        <button type="button" role="tab" aria-selected={!status} className={!status ? 'is-on' : ''} onClick={() => setStatus('')}>Tout{items && !status ? ` · ${items.length}` : ''}</button>
        {tool.statuses.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={status === k} className={status === k ? 'is-on' : ''} onClick={() => setStatus(k)}>{l}{!status && items ? ` · ${counts[k]}` : ''}</button>)}
      </div>
      {error ? <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Cette liste n’a pas pu être chargée" text={errText(error, 'Le service est momentanément indisponible.')} />
        : !items ? <div className="table-loading" role="status" aria-label="Chargement"><Spinner size={32} /></div>
        : !items.length ? (
          <div className="ws-empty">
            <Lucide icon={Inbox} size={32} />
            <h2>{term || status ? 'Aucun résultat' : `Aucun ${tool.item} pour le moment`}</h2>
            {writable && !term && !status && <Button variant="secondary" onClick={() => setEditing('new')}><Lucide icon={Plus} size={18} />Ajouter un {tool.item}</Button>}
          </div>
        ) : (
          <div className="ws-table-wrap">
            <table className="ws-table">
              <thead><tr><th>{tool.titleLabel || 'Intitulé'}</th>{shown.map((f) => <th key={f.key}>{f.label}</th>)}<th>État</th><th>Modifié</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} tabIndex={0} onClick={() => setEditing(r)} onKeyDown={(e) => { if (e.key === 'Enter') setEditing(r) }}>
                    <td className="ws-table__title">{r.title}</td>
                    {shown.map((f) => <td key={f.key}>{fmtValue(f, r.data?.[f.key])}</td>)}
                    <td><span className={`ws-status ws-status--${r.status}`}>{statusLabel(r.status)}</span></td>
                    <td className="ws-muted">{shortDateTime(r.updated_at)}</td>
                    <td className="ws-actions">
                      {writable && <>
                        <button type="button" className="round" aria-label="Modifier" onClick={(e) => { e.stopPropagation(); setEditing(r) }}><Lucide icon={Pencil} size={16} /></button>
                        <button type="button" className="round" aria-label="Supprimer" onClick={(e) => { e.stopPropagation(); setConfirm(r) }}><Lucide icon={Trash2} size={16} /></button>
                      </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {editing && <RecordForm ws={ws} tool={tool} record={editing === 'new' ? null : editing} readOnly={!writable} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      {confirm && (
        <Dialog title={`Supprimer « ${confirm.title} » ?`} onClose={() => setConfirm(null)}>
          <p className="muted">Cette fiche sera supprimée définitivement. L’action est inscrite au journal d’audit.</p>
          <div className="ws-dialog-actions">
            <Button variant="secondary" onClick={() => setConfirm(null)}>Annuler</Button>
            <Button onClick={() => send(`/admin/workspaces/${ws.id}/${tool.slug}/${confirm.id}`, 'DELETE').then(() => { setConfirm(null); reload() }, (e) => alert(errText(e, 'Suppression impossible')))}>Supprimer</Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

function RecordForm({ ws, tool, record, readOnly, onClose, onSaved }: { ws: Workspace; tool: ToolDef; record: Rec | null; readOnly: boolean; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(record?.title || '')
  const [status, setStatus] = useState(record?.status || tool.statuses[0]?.[0] || 'open')
  const [data, setData] = useState<Record<string, unknown>>(record?.data || {})
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const sendCampaign = async () => {
    if (!record) return
    if (!window.confirm(`Envoyer « ${title} » maintenant à : ${String(data.audience || 'Tous les membres')} ?`)) return
    setSending(true); setErr('')
    try {
      await send(`/admin/workspaces/${ws.id}/${tool.slug}/${record.id}`, 'PATCH', { title: title.trim(), status, data })
      const r = await send<{ sent: number }>(`/admin/platform/campaigns/${record.id}/send`, 'POST', {})
      window.alert(`Campagne envoyée à ${r.sent} membre${r.sent > 1 ? 's' : ''}.`)
      onSaved()
    } catch (e2) { setErr(errText(e2, 'Envoi impossible')) } finally { setSending(false) }
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setErr(`${tool.titleLabel || 'L’intitulé'} est requis.`)
    const missing = tool.fields.find((f) => f.required && !String(data[f.key] ?? '').trim())
    if (missing) return setErr(`« ${missing.label} » est requis.`)
    setBusy(true); setErr('')
    try {
      const body = { title: title.trim(), status, data }
      if (record) await send(`/admin/workspaces/${ws.id}/${tool.slug}/${record.id}`, 'PATCH', body)
      else await send(`/admin/workspaces/${ws.id}/${tool.slug}`, 'POST', body)
      onSaved()
    } catch (e2) { setErr(errText(e2, 'Enregistrement impossible')) } finally { setBusy(false) }
  }
  const input = (f: FieldDef) => {
    const v = (data[f.key] ?? '') as string | number
    const set = (val: string) => setData((d) => ({ ...d, [f.key]: f.type === 'number' || f.type === 'money' ? (val === '' ? '' : Number(val)) : val }))
    if (f.type === 'media') return <MediaPicker value={String(v || '')} disabled={readOnly} onChange={set} />
    if (f.type === 'textarea') return <textarea rows={4} value={String(v)} disabled={readOnly} onChange={(e) => set(e.target.value)} />
    if (f.type === 'select') return <select value={String(v)} disabled={readOnly} onChange={(e) => set(e.target.value)}><option value="">—</option>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
    const type = f.type === 'money' ? 'number' : f.type || 'text'
    return <input type={type} value={type === 'date' ? String(v).slice(0, 10) : String(v)} disabled={readOnly} step={f.type === 'money' ? 'any' : undefined} onChange={(e) => set(e.target.value)} />
  }
  return (
    <aside className="ws-drawer" aria-label={record ? `Modifier · ${record.title}` : `Nouveau · ${tool.item}`}>
      <form onSubmit={submit}>
        <header><h2>{record ? 'Modifier' : `Nouveau ${tool.item}`}</h2><button type="button" className="round" aria-label="Fermer" onClick={onClose}><Lucide icon={X} /></button></header>
        <div className="ws-drawer__body">
          <label className="ws-field is-wide"><span>{tool.titleLabel || 'Intitulé'} *</span><input value={title} disabled={readOnly} maxLength={300} autoFocus onChange={(e) => setTitle(e.target.value)} /></label>
          {tool.statuses.length ? (
            <div className="ws-field is-wide"><span>État</span><div className="ws-seg">{tool.statuses.map(([k, l]) => <button key={k} type="button" disabled={readOnly} className={status === k ? 'is-on' : ''} onClick={() => setStatus(k)}>{l}</button>)}</div></div>
          ) : null}
          {tool.fields.map((f) => <label key={f.key} className={`ws-field${f.wide || f.type === 'textarea' ? ' is-wide' : ''}`}><span>{f.label}{f.required ? ' *' : ''}</span>{input(f)}</label>)}
          {record && <p className="ws-muted ws-field is-wide">Créé le {shortDateTime(record.created_at)} · modifié le {shortDateTime(record.updated_at)}</p>}
          {err && <p className="ws-error" role="alert">{err}</p>}
        </div>
        {!readOnly && (
          <footer>
            {tool.slug === 'campagnes' && record && record.status !== 'sent' ? <Button type="button" variant="secondary" loading={sending} onClick={() => void sendCampaign()}>Envoyer maintenant</Button> : null}
            <Button type="button" variant="secondary" onClick={onClose}>Annuler</Button>
            <Button type="submit" loading={busy}>{record ? 'Enregistrer' : 'Ajouter'}</Button>
          </footer>
        )}
      </form>
    </aside>
  )
}

/* ───────── Badges (attribution sans paiement) ───────── */

type Member = { id: string; uid?: string; name: string; email?: string; username?: string | null; avatar_url?: string | null; is_premium: boolean }
type Grant = { id: string; member_id: string; reason?: string; expires_at?: string | null; revoked_at?: string | null; revoke_reason?: string | null; created_at: string; active: boolean; member: Member | null }

function BadgesTool() {
  const { can } = useShell()
  const writable = can('platform.write')
  const [data, setData] = useState<{ items: Grant[]; activeGrants: number } | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [tick, setTick] = useState(0)
  const [filter, setFilter] = useState<'active' | 'all'>('active')
  const [giving, setGiving] = useState(false)
  const [revoking, setRevoking] = useState<Grant | null>(null)
  useEffect(() => { setData(null); api<{ items: Grant[]; activeGrants: number }>('/admin/platform/badges').then(setData, setError) }, [tick])
  const items = (data?.items || []).filter((g) => filter === 'all' || g.active)
  return (
    <div className="ws-page">
      <header className="ws-head">
        <div><p className="ws-kicker">Gestion de la plateforme</p><h1>Badges</h1><p className="ws-desc">Attribuez le badge Yann à un compte sans paiement, avec ou sans échéance, ou retirez-le. Le badge apparaît aussitôt sur le profil, le fil et les commentaires du membre.</p></div>
        <div className="ws-head__tools">{writable && <Button onClick={() => setGiving(true)}><Lucide icon={BadgeCheck} size={18} />Attribuer un badge</Button>}</div>
      </header>
      <dl className="ws-stats">
        <div><dt>Badges attribués actifs</dt><dd>{n(data?.activeGrants)}</dd></div>
        <div><dt>Attributions au total</dt><dd>{n(data?.items.length)}</dd></div>
        <div><dt>Retirés ou expirés</dt><dd>{n(data ? data.items.filter((g) => !g.active).length : null)}</dd></div>
      </dl>
      <div className="ws-filters"><button type="button" className={filter === 'active' ? 'is-on' : ''} onClick={() => setFilter('active')}>Actifs</button><button type="button" className={filter === 'all' ? 'is-on' : ''} onClick={() => setFilter('all')}>Historique complet</button></div>
      {error ? <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Les badges n’ont pas pu être chargés" text={errText(error, 'Réessayez dans un instant.')} />
        : !data ? <div className="table-loading"><Spinner size={32} /></div>
        : !items.length ? <div className="ws-empty"><Lucide icon={BadgeCheck} size={32} /><h2>Aucun badge attribué</h2>{writable && <Button variant="secondary" onClick={() => setGiving(true)}>Attribuer un badge</Button>}</div>
        : (
          <div className="ws-table-wrap"><table className="ws-table">
            <thead><tr><th>Membre</th><th>Motif</th><th>Échéance</th><th>État</th><th>Attribué le</th><th aria-label="Actions" /></tr></thead>
            <tbody>{items.map((g) => (
              <tr key={g.id}>
                <td className="ws-table__title"><span className="ws-person">{g.member?.avatar_url ? <img src={g.member.avatar_url} alt="" /> : <span className="ws-person__ph"><Lucide icon={Users} size={16} /></span>}<span><b>{g.member?.name || g.member_id}</b><small>{g.member?.username ? `@${g.member.username}` : g.member?.email}</small></span></span></td>
                <td>{g.reason || '—'}</td>
                <td>{g.expires_at ? shortDateTime(g.expires_at) : 'Sans échéance'}</td>
                <td><span className={`ws-status ws-status--${g.active ? 'active' : 'expired'}`}>{g.active ? 'Actif' : g.revoke_reason || 'Retiré'}</span></td>
                <td className="ws-muted">{shortDateTime(g.created_at)}</td>
                <td className="ws-actions">{writable && g.active && <Button variant="secondary" onClick={() => setRevoking(g)}>Retirer</Button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      {giving && <GiveBadge onClose={() => setGiving(false)} onDone={() => { setGiving(false); setTick((t) => t + 1) }} />}
      {revoking && <ReasonDialog title={`Retirer le badge de ${revoking.member?.name || 'ce membre'} ?`} label="Motif du retrait" action="Retirer le badge" onClose={() => setRevoking(null)}
        onSubmit={(reason) => send(`/admin/platform/badges/${revoking.member_id}/revoke`, 'POST', { reason }).then(() => { setRevoking(null); setTick((t) => t + 1) })} />}
    </div>
  )
}

function GiveBadge({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Record<string, unknown>[] | null>(null)
  const [picked, setPicked] = useState<Record<string, unknown> | null>(null)
  const [reason, setReason] = useState('')
  const [until, setUntil] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return }
    const t = setTimeout(() => { api<{ items: Record<string, unknown>[] }>(`/admin/management/users?q=${encodeURIComponent(q.trim())}&limit=8`).then((r) => setResults(r.items), () => setResults([])) }, 300)
    return () => clearTimeout(t)
  }, [q])
  const nm = (r: Record<string, unknown>) => [r.first_name, r.last_name].filter(Boolean).join(' ') || String(r.name || r.email || r.id)
  const submit = async () => {
    if (!picked) return setErr('Choisissez un membre.')
    setBusy(true); setErr('')
    try { await send('/admin/platform/badges', 'POST', { memberId: picked.id, reason: reason.trim(), expiresAt: until || null }); onDone() }
    catch (e) { setErr(errText(e, 'Attribution impossible')) } finally { setBusy(false) }
  }
  return (
    <Dialog title="Attribuer le badge Yann" onClose={onClose} wide>
      {!picked ? (
        <>
          <label className="ws-search ws-search--block"><Lucide icon={Search} size={18} /><input autoFocus placeholder="Nom, e-mail ou pseudo du membre" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <ul className="ws-results">
            {results === null ? <li className="ws-muted">Tapez au moins 2 caractères.</li> : !results.length ? <li className="ws-muted">Aucun membre trouvé.</li> : results.map((r) => (
              <li key={String(r.id)}><button type="button" onClick={() => setPicked(r)}><b>{nm(r)}</b><small>{String(r.email || '')}{r.is_premium ? ' · a déjà le badge' : ''}</small><Lucide icon={ArrowRight} size={16} /></button></li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <div className="ws-picked"><b>{nm(picked)}</b><small>{String(picked.email || '')}</small><button type="button" className="link" onClick={() => setPicked(null)}>Changer</button></div>
          <label className="ws-field is-wide"><span>Motif (visible dans le journal)</span><input value={reason} maxLength={500} placeholder="Ex. Partenaire officiel, créateur invité…" onChange={(e) => setReason(e.target.value)} /></label>
          <label className="ws-field is-wide"><span>Échéance (facultatif)</span><input type="date" value={until} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setUntil(e.target.value)} /></label>
          <p className="ws-muted">Le membre est prévenu par une notification. Aucun paiement n’est demandé.</p>
        </>
      )}
      {err && <p className="ws-error" role="alert">{err}</p>}
      <div className="ws-dialog-actions"><Button variant="secondary" onClick={onClose}>Annuler</Button><Button disabled={!picked} loading={busy} onClick={() => void submit()}>Attribuer le badge</Button></div>
    </Dialog>
  )
}

function ReasonDialog({ title, label, action, onClose, onSubmit }: { title: string; label: string; action: string; onClose: () => void; onSubmit: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <Dialog title={title} onClose={onClose}>
      <label className="ws-field is-wide"><span>{label}</span><textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      {err && <p className="ws-error" role="alert">{err}</p>}
      <div className="ws-dialog-actions"><Button variant="secondary" onClick={onClose}>Annuler</Button><Button loading={busy} disabled={!reason.trim()} onClick={() => { setBusy(true); onSubmit(reason.trim()).catch((e) => setErr(errText(e, 'Action impossible'))).finally(() => setBusy(false)) }}>{action}</Button></div>
    </Dialog>
  )
}

/* ───────── Annonces officielles ───────── */

type Ann = { id: string; title: string; body: string; media_url?: string | null; cta_label?: string | null; cta_url?: string | null; status: string; starts_at?: string | null; ends_at?: string | null; frequency: number; impressions: number; clicks: number; ctr: number; created_at: string }
const ANN_STATUS: [string, string][] = [['draft', 'Brouillon'], ['live', 'En diffusion'], ['paused', 'En pause'], ['ended', 'Terminée']]

function AnnouncementsTool() {
  const { can } = useShell()
  const writable = can('platform.write')
  const [items, setItems] = useState<Ann[] | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [tick, setTick] = useState(0)
  const [editing, setEditing] = useState<Ann | 'new' | null>(null)
  useEffect(() => { setItems(null); api<{ items: Ann[] }>('/admin/platform/announcements').then((r) => setItems(r.items), setError) }, [tick])
  const quick = (a: Ann, status: string) => send(`/admin/platform/announcements/${a.id}`, 'PATCH', { status }).then(() => setTick((t) => t + 1), (e) => alert(errText(e, 'Action impossible')))
  const live = (items || []).filter((a) => a.status === 'live')
  return (
    <div className="ws-page">
      <header className="ws-head">
        <div><p className="ws-kicker">Gestion de la plateforme</p><h1>Annonces officielles</h1><p className="ws-desc">Messages de Yann affichés dans le fil comme une publicité, avec le logo officiel et sans profil. Ils apparaissent toutes les N publications pendant leur période de diffusion.</p></div>
        <div className="ws-head__tools">{writable && <Button onClick={() => setEditing('new')}><Lucide icon={Megaphone} size={18} />Nouvelle annonce</Button>}</div>
      </header>
      <dl className="ws-stats">
        <div><dt>En diffusion</dt><dd>{n(items ? live.length : null)}</dd></div>
        <div><dt>Vues</dt><dd>{n(items ? items.reduce((s, a) => s + a.impressions, 0) : null)}</dd></div>
        <div><dt>Clics</dt><dd>{n(items ? items.reduce((s, a) => s + a.clicks, 0) : null)}</dd></div>
      </dl>
      {error ? <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Les annonces n’ont pas pu être chargées" text={errText(error, 'Réessayez dans un instant.')} />
        : !items ? <div className="table-loading"><Spinner size={32} /></div>
        : !items.length ? <div className="ws-empty"><Lucide icon={Megaphone} size={32} /><h2>Aucune annonce</h2>{writable && <Button variant="secondary" onClick={() => setEditing('new')}>Créer la première annonce</Button>}</div>
        : (
          <div className="ws-ann-grid">
            {items.map((a) => (
              <article key={a.id} className="ws-ann">
                {a.media_url ? (isVideo(a.media_url) ? <video src={a.media_url} muted playsInline /> : <img src={a.media_url} alt="" />) : <div className="ws-ann__ph">YANN</div>}
                <div className="ws-ann__body">
                  <span className={`ws-status ws-status--${a.status}`}>{ANN_STATUS.find(([k]) => k === a.status)?.[1]}</span>
                  <h3>{a.title}</h3>
                  <p>{a.body}</p>
                  <small className="ws-muted">{n(a.impressions)} vues · {n(a.clicks)} clics · {a.ctr} % · toutes les {a.frequency} publications</small>
                  {writable && <div className="ws-ann__actions">
                    {a.status !== 'live' ? <Button onClick={() => quick(a, 'live')}>Diffuser</Button> : <Button variant="secondary" onClick={() => quick(a, 'paused')}>Mettre en pause</Button>}
                    <Button variant="secondary" onClick={() => setEditing(a)}>Modifier</Button>
                    <button type="button" className="round" aria-label="Supprimer" onClick={() => { if (confirm(`Supprimer « ${a.title} » ?`)) send(`/admin/platform/announcements/${a.id}`, 'DELETE').then(() => setTick((t) => t + 1)) }}><Lucide icon={Trash2} size={16} /></button>
                  </div>}
                </div>
              </article>
            ))}
          </div>
        )}
      {editing && <AnnouncementForm ann={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setTick((t) => t + 1) }} />}
    </div>
  )
}

function AnnouncementForm({ ann, onClose, onSaved }: { ann: Ann | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ title: ann?.title || '', body: ann?.body || '', mediaUrl: ann?.media_url || '', ctaLabel: ann?.cta_label || '', ctaUrl: ann?.cta_url || '', status: ann?.status || 'draft', startsAt: ann?.starts_at?.slice(0, 10) || '', endsAt: ann?.ends_at?.slice(0, 10) || '', frequency: ann?.frequency || 8 })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.title.trim()) return setErr('Le titre est requis.')
    setBusy(true); setErr('')
    const body = { ...f, startsAt: f.startsAt || null, endsAt: f.endsAt || null, frequency: Number(f.frequency) }
    try { if (ann) await send(`/admin/platform/announcements/${ann.id}`, 'PATCH', body); else await send('/admin/platform/announcements', 'POST', body); onSaved() }
    catch (e2) { setErr(errText(e2, 'Enregistrement impossible')) } finally { setBusy(false) }
  }
  return (
    <aside className="ws-drawer ws-drawer--wide" aria-label="Annonce">
      <form onSubmit={submit}>
        <header><h2>{ann ? 'Modifier l’annonce' : 'Nouvelle annonce'}</h2><button type="button" className="round" aria-label="Fermer" onClick={onClose}><Lucide icon={X} /></button></header>
        <div className="ws-drawer__body">
          <label className="ws-field is-wide"><span>Titre *</span><input value={f.title} maxLength={140} onChange={set('title')} autoFocus /></label>
          <label className="ws-field is-wide"><span>Message</span><textarea rows={4} value={f.body} maxLength={2000} onChange={set('body')} /></label>
          <div className="ws-field is-wide"><span>Image ou vidéo</span><MediaPicker value={f.mediaUrl} onChange={(url) => setF((x) => ({ ...x, mediaUrl: url }))} /></div>
          <label className="ws-field"><span>Bouton</span><input value={f.ctaLabel} maxLength={40} onChange={set('ctaLabel')} placeholder="Découvrir" /></label>
          <label className="ws-field"><span>Lien du bouton</span><input value={f.ctaUrl} onChange={set('ctaUrl')} placeholder="https://… ou /explore" /></label>
          <label className="ws-field"><span>Début</span><input type="date" value={f.startsAt} onChange={set('startsAt')} /></label>
          <label className="ws-field"><span>Fin</span><input type="date" value={f.endsAt} onChange={set('endsAt')} /></label>
          <label className="ws-field"><span>Fréquence (toutes les N publications)</span><input type="number" min={3} max={30} value={f.frequency} onChange={set('frequency')} /></label>
          <div className="ws-field"><span>État</span><div className="ws-seg">{ANN_STATUS.map(([k, l]) => <button key={k} type="button" className={f.status === k ? 'is-on' : ''} onClick={() => setF((x) => ({ ...x, status: k }))}>{l}</button>)}</div></div>
          <div className="ws-field is-wide"><span>Aperçu dans le fil</span>
            <div className="ws-preview">
              <div className="ws-preview__head"><span className="ws-preview__logo">b</span><b>Yann</b><span className="ws-preview__tag">Officiel · Sponsorisé</span></div>
              {f.mediaUrl ? (isVideo(f.mediaUrl) ? <video src={f.mediaUrl} muted playsInline controls /> : <img src={f.mediaUrl} alt="" />) : null}
              <strong>{f.title || 'Titre de l’annonce'}</strong>
              <p>{f.body || 'Votre message apparaîtra ici.'}</p>
              {f.ctaLabel ? <span className="ws-preview__cta">{f.ctaLabel}</span> : null}
            </div>
          </div>
          {err && <p className="ws-error" role="alert">{err}</p>}
        </div>
        <footer><Button type="button" variant="secondary" onClick={onClose}>Annuler</Button><Button type="submit" loading={busy}>{ann ? 'Enregistrer' : 'Créer l’annonce'}</Button></footer>
      </form>
    </aside>
  )
}


type ConsentStats = { days: number; decisions: number; visitors: number; members: number; methods: Record<string, number>; rates: Record<'acceptAll' | 'rejectAll' | 'custom' | 'preferences' | 'analytics' | 'gpc', number>; series: { day: string; accept: number; reject: number; custom: number }[] }

function CookiesTool() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState<ConsentStats | null>(null)
  const [error, setError] = useState<unknown>(null)
  useEffect(() => { setData(null); setError(null); api<ConsentStats>(`/admin/platform/cookie-consents?days=${days}`).then(setData, setError) }, [days])
  const max = Math.max(1, ...(data?.series || []).map((d) => d.accept + d.reject + d.custom))
  const pct = (v?: number) => (v == null ? '—' : `${String(v).replace('.', ',')} %`)
  return (
    <div className="ws-page">
      <header className="ws-head">
        <div><p className="ws-kicker">Gestion de la plateforme</p><h1>Cookies et consentements</h1><p className="ws-desc">Choix des visiteurs sur le bandeau cookies du site (dernier choix de chaque navigateur). Les preuves sont conservées 13 mois, sans adresse IP en clair.</p></div>
      </header>
      <div className="ws-filters">{[7, 30, 90, 365].map((d) => <button key={d} type="button" className={days === d ? 'is-on' : ''} onClick={() => setDays(d)}>{d === 365 ? '12 mois' : `${d} jours`}</button>)}</div>
      {error ? <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Les consentements n’ont pas pu être chargés" text={errText(error, 'Réessayez dans un instant.')} />
        : !data ? <div className="table-loading"><Spinner size={32} /></div>
        : !data.visitors ? <div className="ws-empty"><Lucide icon={Cookie} size={32} /><h2>Aucun choix enregistré sur la période</h2></div>
        : (
          <>
            <dl className="ws-stats">
              <div><dt>Visiteurs ayant choisi</dt><dd>{n(data.visitors)}</dd></div>
              <div><dt>Tout accepté</dt><dd>{pct(data.rates.acceptAll)}</dd></div>
              <div><dt>Tout refusé ou sans accepter</dt><dd>{pct(data.rates.rejectAll)}</dd></div>
              <div><dt>Choix personnalisé</dt><dd>{pct(data.rates.custom)}</dd></div>
              <div><dt>Préférences acceptées</dt><dd>{pct(data.rates.preferences)}</dd></div>
              <div><dt>Signal GPC du navigateur</dt><dd>{pct(data.rates.gpc)}</dd></div>
            </dl>
            <h2 className="ws-subtitle">Décisions par jour</h2>
            <div className="ck-chart" role="img" aria-label="Décisions par jour : acceptations, refus et choix personnalisés">
              {data.series.map((d) => {
                const t = d.accept + d.reject + d.custom
                return (
                  <div key={d.day} className="ck-chart__col" title={`${d.day} · ${d.accept} acceptés · ${d.reject} refusés · ${d.custom} personnalisés`}>
                    <span style={{ height: `${(t / max) * 100}%` }}>
                      <i className="is-accept" style={{ flexGrow: d.accept }} /><i className="is-custom" style={{ flexGrow: d.custom }} /><i className="is-reject" style={{ flexGrow: d.reject }} />
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="ck-legend"><span className="is-accept" />Tout accepté <span className="is-custom" />Personnalisé <span className="is-reject" />Refusé · {n(data.decisions)} décisions au total, dont {n(data.members)} visiteurs connectés</p>
          </>
        )}
    </div>
  )
}

/* ───────── Notifications push : compte de service Firebase ───────── */

type EtatFirebase = { pushActif: boolean; source: 'environnement' | 'console' | null; compte: { projectId: string; clientEmail: string; majLe?: string } | null }

function FirebaseTool() {
  const [etat, setEtat] = useState<EtatFirebase | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [envoi, setEnvoi] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const charger = useCallback(() => { setError(null); api<EtatFirebase>('/admin/integrations/firebase').then(setEtat, setError) }, [])
  useEffect(() => { charger() }, [charger])
  const choisir = async (f: File | undefined) => {
    if (!f) return
    setMessage(null)
    if (f.size > 20_000) { setMessage({ ok: false, text: 'Ce fichier est trop grand pour être un compte de service.' }); return }
    setEnvoi(true)
    try {
      const texte = await f.text()
      const r = await send<{ pushActif: boolean }>('/admin/integrations/firebase', 'PUT', { serviceAccount: texte })
      setMessage(r.pushActif ? { ok: true, text: 'Compte enregistré : les notifications push sont actives.' } : { ok: false, text: 'Compte enregistré, mais Firebase ne l’a pas accepté. Vérifiez le fichier.' })
      charger()
    } catch (e) {
      setMessage({ ok: false, text: errText(e, 'Le fichier n’a pas pu être enregistré.') })
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <div className="ws-page">
      <header className="ws-head">
        <div><p className="ws-kicker">Gestion de la plateforme</p><h1>Notifications push (Firebase)</h1><p className="ws-desc">Le compte de service Firebase permet au serveur d’envoyer les notifications aux téléphones. Il est chiffré avant d’être enregistré et n’est jamais réaffiché.</p></div>
      </header>
      {error ? <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="État indisponible" text={errText(error, 'Réservé au super administrateur.')} />
        : !etat ? <div className="table-loading"><Spinner size={32} /></div>
        : (
          <>
            <dl className="ws-stats">
              <div><dt>Notifications push</dt><dd>{etat.pushActif ? 'Actives' : 'Inactives'}</dd></div>
              <div><dt>Compte de service</dt><dd>{etat.compte ? etat.compte.clientEmail : etat.source === 'environnement' ? 'Variable du serveur' : 'Aucun'}</dd></div>
              <div><dt>Mis à jour</dt><dd>{etat.compte?.majLe ? shortDateTime(etat.compte.majLe) : '—'}</dd></div>
            </dl>
            <div className="ws-card" style={{ display: 'grid', gap: 12, maxWidth: 560 }}>
              <h2 className="ws-subtitle" style={{ margin: 0 }}><Lucide icon={FileKey2} size={18} /> {etat.compte ? 'Remplacer le compte de service' : 'Ajouter le compte de service'}</h2>
              <p className="ws-desc" style={{ margin: 0 }}>Firebase › Paramètres du projet › Comptes de service › « Générer une nouvelle clé privée », puis choisissez le fichier .json téléchargé. Supprimez-le ensuite de votre ordinateur.</p>
              <label className="btn btn--primary" style={{ justifySelf: 'start', width: 'auto', height: 44, cursor: envoi ? 'progress' : 'pointer' }}>
                {envoi ? <Spinner size={16} /> : <Lucide icon={BellRing} size={16} />} Choisir le fichier .json
                <input type="file" accept="application/json,.json" hidden disabled={envoi} onChange={(e) => { void choisir(e.target.files?.[0]); e.target.value = '' }} />
              </label>
              {message ? <p role="status" style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'center', color: message.ok ? 'var(--success, #16a34a)' : 'var(--danger, #dc2626)' }}>{message.ok ? <Lucide icon={CheckCircle2} size={16} /> : <Lucide icon={CircleAlert} size={16} />}{message.text}</p> : null}
            </div>
          </>
        )}
    </div>
  )
}

/* ───────── Pages ───────── */

function WorkspaceView({ ws }: { ws: Workspace }) {
  const { tool: slug } = useParams()
  const { counts, refresh } = useCounts(ws.id)
  useRealtime(['admin:report', 'admin:ticket', 'admin:signup'], () => refresh(), 1500)
  const tool = ws.tools.find((t) => t.slug === slug)
  if (slug && !tool) return <Navigate to={ws.base} replace />
  let body
  if (!tool) body = <div className="an-empty"><h1>{ws.title}</h1><p>Sélectionnez un outil</p></div>
  else if (tool.special === 'reports') body = <ModerationPage />
  else if (tool.special === 'badges') body = <BadgesTool />
  else if (tool.special === 'announcements') body = <AnnouncementsTool />
  else if (tool.special === 'cookies') body = <CookiesTool />
  else if (tool.special === 'firebase') body = <FirebaseTool />
  else body = <RecordTool key={tool.slug} ws={ws} tool={tool} onChanged={refresh} />
  return <div className="page ws">{body}<ToolRail ws={ws} counts={counts} /></div>
}

export const ModerationWorkspace = () => <WorkspaceView ws={MODERATION} />
export const OfficeWorkspace = () => <WorkspaceView ws={OFFICE} />
export const PlatformWorkspace = () => <WorkspaceView ws={PLATFORM} />

/** « Gestion » : choisir le type de gestion. */
export function GestionHome() {
  const navigate = useNavigate()
  const { can } = useShell()
  const params = new URLSearchParams(window.location.search)
  if (params.get('onglet')) return <ManagementPage />
  const choices = [
    { to: '/gestion/administrative', icon: Building2, title: 'Gestion administrative', text: 'Le bureau : employés, services, recrutement, congés, paie, contrats, matériel, budget, projets.', count: OFFICE.tools.length, perm: 'office.read' },
    { to: '/gestion/plateforme', icon: Globe2, title: 'Gestion de la plateforme', text: 'Badges, annonces officielles, fonctionnalités, versions, campagnes, vérifications, sécurité.', count: PLATFORM.tools.length, perm: 'platform.read' },
    { to: '/gestion/membres', icon: Users, title: 'Membres et transactions', text: 'Comptes, groupes, communautés, abonnements, paiements, parrainage et assistance.', count: 7, perm: 'gestion' },
  ]
  return (
    <div className="page ws">
      <div className="ws-page ws-page--center">
        <header className="ws-head ws-head--center"><div><h1>Gestion</h1><p className="ws-desc">Quel type de gestion souhaitez-vous ouvrir ?</p></div></header>
        <div className="ws-choices">
          {choices.map((c) => {
            const allowed = can(c.perm) || can('*')
            return (
              <button key={c.to} type="button" className="ws-choice" disabled={!allowed} onClick={() => navigate(c.to)}>
                <span className="ws-choice__icon"><Lucide icon={c.icon} size={28} /></span>
                <strong>{c.title}</strong>
                <span>{c.text}</span>
                <small>{allowed ? `${c.count} outils` : 'Non autorisé pour votre rôle'}<Lucide icon={ArrowRight} size={16} /></small>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function MembersManagement() {
  return <ManagementPage />
}
