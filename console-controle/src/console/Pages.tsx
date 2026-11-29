/** Écrans sans maquette dédiée, harmonisés sur le langage du Figma : Modération, Gestion, Comptes administrateurs, Journal, Paramètres, Profil, Documents. */
import { useRealtime } from '../lib/realtime'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { BadgeCheck, CircleAlert, CreditCard, FileText, Gift, Inbox, LifeBuoy, ListChecks, Lock, LogIn, Shield, UserCog, UserRound, Users, UsersRound, X, type LucideIcon } from 'lucide-react'
import { CenteredTitle, SideRail } from './Rail'
import { api, type ApiError } from '../lib/api'
import { n, shortDateTime, time } from '../lib/format'
import { Button, Checkbox, Field, LinkButton, Lucide, Spinner } from '../components/ui'
import { Dialog, FullState, ROLE_LABELS, useShell } from './Shell'
import { VerifiedMark } from '../components/VerifiedMark'

type Row = Record<string, unknown> & { id: string }
type ListResult = { items: Row[]; total: number; limit: number; offset: number }
type Column = { key: string; label: string; render?: (row: Row) => ReactNode; primary?: boolean }

const LABELS: Record<string, string> = {
  pending: 'En attente', reviewing: 'En cours d’examen', decision_pending: 'Décision en attente', resolved: 'Traité', rejected: 'Rejeté',
  open: 'Ouvert', assigned: 'Attribué', closed: 'Fermé', active: 'Actif', restricted: 'Restreint', suspended: 'Suspendu', disabled: 'Désactivé', review: 'En examen',
  succeeded: 'Réussi', failed: 'Échoué', refunded: 'Remboursé', available: 'Disponible', reserved: 'Réservée', used: 'Utilisée', cancelled: 'Annulée', expired: 'Expirée',
  high: 'Haute', normal: 'Normale', low: 'Basse', critical: 'Critique', success: 'Réussi', failure: 'Échec', denied: 'Refusé',
  publication: 'Publication', reel: 'Reel', moment: 'Moment', memo: 'Mémo', comment: 'Commentaire', user: 'Membre', community: 'Communauté', message: 'Message',
}
const label = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : LABELS[String(v)] || String(v))
const plainName = (r: Row) => [r.first_name, r.last_name].filter(Boolean).join(' ') || (r.name as string) || (r.email as string) || '—'
const name = (r: Row): ReactNode => r.is_premium ? <>{plainName(r)}<VerifiedMark show /></> : plainName(r)

/* ---------- Briques communes ---------- */

function useList(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<ListResult | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [offset, setOffset] = useState(0)
  const [tick, setTick] = useState(0)
  useEffect(() => setOffset(0), deps) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!path) return
    let live = true
    setData(null); setError(null)
    api<ListResult>(`${path}${path.includes('?') ? '&' : '?'}limit=25&offset=${offset}`).then((r) => live && setData(r)).catch((e) => live && setError(e))
    return () => { live = false }
  }, [path, offset, tick])
  return { data, error, offset, setOffset, refresh: useCallback(() => setTick((t) => t + 1), []) }
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="ph"><h1>{title}</h1>{children && <div className="ph__tools">{children}</div>}</header>
}

function Tabs<T extends string>({ value, options, onChange, label: aria }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="tabs" role="tablist" aria-label={aria}>
      {options.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={value === k} className={value === k ? 'is-on' : ''} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  )
}

/** Liste au gabarit des lignes de résultat du Figma (A018) : 72 px, avatar 40, titre 15/500, détails 14/500 à .66. */
function Table({ list, columns, onOpen, selected, empty, avatar }: { list: ReturnType<typeof useList>; columns: Column[]; onOpen?: (row: Row) => void; selected?: string | null; empty: string; avatar?: boolean }) {
  const { data, error, offset, setOffset, refresh } = list
  if (error) return <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Les données n’ont pas pu être chargées" text={error.status === 403 ? 'Votre rôle ne permet pas de consulter cette liste.' : 'Le service est momentanément indisponible.'} actions={error.status !== 403 && <LinkButton onClick={refresh}>Réessayer</LinkButton>} />
  if (!data) return <div className="table-loading" role="status" aria-label="Chargement"><Spinner size={32} /></div>
  if (!data.items.length) return <FullState icon={<Lucide icon={Inbox} size={32} />} title={empty} />
  return (
    <>
      <ul className="rows" aria-label={columns.map((c) => c.label).join(', ')}>
        {data.items.map((row) => {
          const main = columns.find((c) => c.primary) || columns[0]
          const cell = (c: Column) => (c.render ? c.render(row) : label(row[c.key]))
          return (
            <li key={row.id}>
              <button type="button" className={`row${selected === row.id ? ' is-selected' : ''}`} disabled={!onOpen} onClick={() => onOpen?.(row)}>
                {avatar && <span className="row__avatar" aria-hidden="true"><Lucide icon={UserRound} size={24} /></span>}
                <span className="row__text">
                  <strong>{cell(main)}</strong>
                  <span className="row__meta">{columns.filter((c) => c !== main).map((c) => <span key={c.key} title={c.label}>{cell(c)}</span>)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <nav className="pager" aria-label="Pagination">
        <span>{n(offset + 1)}–{n(Math.min(offset + data.items.length, data.total))} sur {n(data.total)}</span>
        <button type="button" className="pill" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 25))}>Précédent</button>
        <button type="button" className="pill" disabled={offset + 25 >= data.total} onClick={() => setOffset(offset + 25)}>Suivant</button>
      </nav>
    </>
  )
}

function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <aside className="panel" aria-label={title}>
      <header><h2>{title}</h2><button type="button" className="round" aria-label="Fermer le détail" onClick={onClose}><Lucide icon={X} /></button></header>
      <div className="panel__body">{children}</div>
    </aside>
  )
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return <dl className="facts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v ?? '—'}</dd></div>)}</dl>
}

function useDetail<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!path) { setData(null); return }
    let live = true
    setData(null); setError(null)
    api<T>(path).then((r) => live && setData(r)).catch((e) => live && setError(e))
    return () => { live = false }
  }, [path, tick])
  return { data, error, refresh: useCallback(() => setTick((t) => t + 1), []) }
}

function DetailState({ error }: { error: ApiError | null }) {
  return error ? <p className="panel__error" role="alert">{error.status === 404 ? 'Cet élément n’existe plus.' : 'Le détail n’a pas pu être chargé.'}</p> : <div className="table-loading"><Spinner size={24} /></div>
}

/** Action motivée (motif obligatoire, durée facultative, confirmation explicite), réauthentification si le serveur la demande. */
function ActionDialog({ title, text, confirmLabel, duration, onClose, onSubmit }: { title: string; text: string; confirmLabel: string; duration?: boolean; onClose: () => void; onSubmit: (v: { reason: string; durationHours?: number }) => Promise<void> }) {
  const { withReauth } = useShell()
  const [reason, setReason] = useState('')
  const [hours, setHours] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit() {
    setBusy(true); setError('')
    try { await withReauth(() => onSubmit({ reason: reason.trim(), durationHours: hours ? Number(hours) : undefined })); onClose() }
    catch (e) { setError((e as ApiError).message || 'L’action n’a pas pu être appliquée.') }
    finally { setBusy(false) }
  }
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="dialog__text">{text}</p>
      <label className="area"><span>Motif</span><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={2000} required /></label>
      {duration && <Field label="Durée (heures, facultatif)" type="number" min={1} max={8760} value={hours} onChange={(e) => setHours(e.target.value)} />}
      <Checkbox checked={confirmed} onChange={setConfirmed}>Je confirme cette action. Elle sera inscrite au journal.</Checkbox>
      {error && <p className="dialog__error" role="alert">{error}</p>}
      <div className="dialog__actions">
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button disabled={!reason.trim() || !confirmed} loading={busy} loadingLabel="Application en cours" onClick={submit}>{confirmLabel}</Button>
      </div>
    </Dialog>
  )
}

const post = (path: string, body: unknown, method = 'POST') => api(path, { method, body: JSON.stringify(body) }).then(() => undefined)

/* ---------- Modération ---------- */

const MOD_TABS = [['pending', 'À traiter'], ['reviewing', 'En cours'], ['decision_pending', 'Décision en attente'], ['resolved', 'Traités'], ['appeals', 'Contestations']] as const
const DECISIONS = [['keep', 'Conserver'], ['hide_temporarily', 'Masquer temporairement'], ['remove', 'Retirer'], ['warn', 'Avertir'], ['restrict', 'Restreindre'], ['suspend', 'Suspendre']] as const

export function ModerationPage() {
  const { can, admin } = useShell()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('onglet') as (typeof MOD_TABS)[number][0]) || 'pending'
  const id = params.get('id')
  const [summary, setSummary] = useState<Record<string, number> | null>(null)
  const list = useList(tab === 'appeals' ? '/admin/moderation/appeals?status=pending' : `/admin/moderation/reports?status=${tab}`, [tab])
  useRealtime(['admin:report'], () => { if (tab === 'pending') list.refresh() }, 1500)
  useEffect(() => { api<Record<string, number>>('/admin/moderation/summary').then(setSummary).catch(() => setSummary(null)) }, [list.data])
  const open = (rowId: string | null) => { const p = new URLSearchParams(params); if (rowId) p.set('id', rowId); else p.delete('id'); setParams(p) }
  const columns: Column[] = tab === 'appeals'
    ? [{ key: 'created_at', label: 'Reçue', render: (r) => shortDateTime(r.created_at) }, { key: 'reason', label: 'Motif', primary: true, render: (r) => String(r.reason || r.message || '—') }, { key: 'status', label: 'État' }]
    : [{ key: 'created_at', label: 'Reçu', render: (r) => shortDateTime(r.created_at) }, { key: 'target_type', label: 'Contenu' }, { key: 'reason', label: 'Motif', primary: true, render: (r) => String(r.reason || '—') }, { key: 'priority', label: 'Priorité' }, { key: 'status', label: 'État' }]
  return (
    <div className={`page page--list${id ? ' has-panel' : ''}`}>
      <PageHeader title="Modération" />
      <dl className="summary">
        {[['Prioritaires', summary?.priority], ['Dernières 24 h', summary?.recent], ['Attribués à moi', summary?.assigned], ['Décisions en attente', summary?.pendingDecisions]].map(([k, v]) => <div key={k as string}><dt>{k}</dt><dd>{n(v)}</dd></div>)}
      </dl>
      <Tabs label="États" value={tab} options={MOD_TABS} onChange={(v) => setParams({ onglet: v })} />
      <div className="list-area"><Table list={list} columns={columns} selected={id} onOpen={(r) => open(r.id)} empty={tab === 'appeals' ? 'Aucune contestation en attente' : 'Aucun signalement dans cet état'} /></div>
      {id && (tab === 'appeals'
        ? <AppealPanel id={id} row={list.data?.items.find((r) => r.id === id)} canWrite={can('moderation.write')} onClose={() => open(null)} onDone={() => { open(null); list.refresh() }} />
        : <ReportPanel id={id} canWrite={can('moderation.write')} adminId={admin?.id} onClose={() => open(null)} onDone={list.refresh} />)}
    </div>
  )
}

function ReportPanel({ id, canWrite, adminId, onClose, onDone }: { id: string; canWrite: boolean; adminId?: string; onClose: () => void; onDone: () => void }) {
  const { data, error, refresh } = useDetail<Row & { moderation_evidence?: Row[]; moderation_notes?: Row[]; moderation_decisions?: Row[] }>(`/admin/moderation/reports/${id}`)
  const [decision, setDecision] = useState<(typeof DECISIONS)[number] | null>(null)
  const [note, setNote] = useState('')
  const done = () => { refresh(); onDone() }
  return (
    <Panel title="Signalement" onClose={onClose}>
      {!data ? <DetailState error={error} /> : (
        <>
          <Facts items={[['État', label(data.status)], ['Priorité', label(data.priority)], ['Contenu', label(data.target_type)], ['Motif', String(data.reason || '—')], ['Reçu', shortDateTime(data.created_at)], ['Attribué', data.assigned_to ? (data.assigned_to === adminId ? 'À vous' : 'À un autre modérateur') : 'Personne']]} />
          <h3>Éléments de preuve</h3>
          {data.moderation_evidence?.length ? (
            <ul className="evidence">{data.moderation_evidence.map((e) => (
              <li key={e.id}>
                {typeof e.media_url === 'string' && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(e.media_url) && <img src={e.media_url} alt="Élément signalé" />}
                <p>{String(e.content_snapshot || e.description || e.content || 'Élément enregistré')}</p>
                <small>{shortDateTime(e.created_at)}</small>
              </li>
            ))}</ul>
          ) : <p className="muted">Aucun élément de preuve enregistré.</p>}
          {!!data.moderation_decisions?.length && <><h3>Décisions</h3><ul className="history">{data.moderation_decisions.map((d) => <li key={d.id}><b>{DECISIONS.find(([k]) => k === d.decision)?.[1] || label(d.decision)}</b> · {String(d.reason || '')} <small>{shortDateTime(d.applied_at || d.created_at)}</small></li>)}</ul></>}
          {!!data.moderation_notes?.length && <><h3>Notes internes</h3><ul className="history">{data.moderation_notes.map((x) => <li key={x.id}>{String(x.note)} <small>{shortDateTime(x.created_at)}</small></li>)}</ul></>}
          {canWrite && data.status !== 'resolved' && (
            <>
              {data.assigned_to !== adminId && adminId && <Button variant="secondary" onClick={() => post(`/admin/moderation/reports/${id}/assign`, { assigneeId: adminId }).then(done)}>Prendre en charge</Button>}
              <label className="area"><span>Ajouter une note interne</span><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} /></label>
              <Button variant="secondary" disabled={!note.trim()} onClick={() => post(`/admin/moderation/reports/${id}/notes`, { note }).then(() => { setNote(''); done() })}>Enregistrer la note</Button>
              <h3>Décision</h3>
              <div className="chips">{DECISIONS.map((d) => <button key={d[0]} type="button" className="pill" onClick={() => setDecision(d)}>{d[1]}</button>)}</div>
            </>
          )}
        </>
      )}
      {decision && (
        <ActionDialog title={decision[1]} confirmLabel="Appliquer la décision" duration={decision[0] === 'hide_temporarily' || decision[0] === 'restrict' || decision[0] === 'suspend'}
          text="La décision s’applique au contenu ou au compte signalé. Le membre en est informé selon les règles de modération."
          onClose={() => setDecision(null)}
          onSubmit={({ reason, durationHours }) => post(`/admin/moderation/reports/${id}/decisions`, { decision: decision[0], reason, durationHours, confirmed: true }).then(done)} />
      )}
    </Panel>
  )
}

function AppealPanel({ id, row, canWrite, onClose, onDone }: { id: string; row?: Row; canWrite: boolean; onClose: () => void; onDone: () => void }) {
  const [outcome, setOutcome] = useState<null | ['confirm' | 'modify' | 'cancel', string]>(null)
  return (
    <Panel title="Contestation" onClose={onClose}>
      {!row ? <p className="muted">Cette contestation n’est plus dans la liste.</p> : (
        <>
          <Facts items={[['État', label(row.status)], ['Reçue', shortDateTime(row.created_at)], ['Motif du membre', String(row.reason || row.message || '—')], ['Décision contestée', String(row.decision_id || '—')]]} />
          {canWrite && row.status !== 'resolved' && <div className="chips">{([['confirm', 'Confirmer la décision'], ['modify', 'Modifier la décision'], ['cancel', 'Annuler la décision']] as const).map((o) => <button key={o[0]} type="button" className="pill" onClick={() => setOutcome([o[0], o[1]])}>{o[1]}</button>)}</div>}
        </>
      )}
      {outcome && <ActionDialog title={outcome[1]} confirmLabel="Clore la contestation" text="Le membre reçoit la réponse motivée." onClose={() => setOutcome(null)} onSubmit={({ reason }) => post(`/admin/moderation/appeals/${id}/resolve`, { outcome: outcome[0], reason }).then(onDone)} />}
    </Panel>
  )
}

/* ---------- Gestion ---------- */

const MGMT_TABS = [
  ['users', 'Membres', 'users.read', Users], ['private-groups', 'Groupes privés', 'users.read', Lock], ['communities', 'Communautés', 'users.read', UsersRound],
  ['subscriptions', 'Badge payant', 'payments.read', BadgeCheck], ['payments', 'Paiements', 'payments.read', CreditCard], ['referrals', 'Parrainage', 'referrals.read', Gift], ['support', 'Assistance', 'support.read', LifeBuoy],
] as const satisfies readonly (readonly [string, string, string, LucideIcon])[]
type MgmtTab = (typeof MGMT_TABS)[number][0]
const MGMT_COLUMNS: Record<MgmtTab, Column[]> = {
  users: [{ key: 'name', label: 'Membre', render: name }, { key: 'email', label: 'E-mail', render: (r) => String(r.email || '—') }, { key: 'status', label: 'État' }, { key: 'created_at', label: 'Inscription', render: (r) => shortDateTime(r.created_at) }],
  'private-groups': [{ key: 'name', label: 'Groupe', render: (r) => String(r.name || '—') }, { key: 'created_at', label: 'Création', render: (r) => shortDateTime(r.created_at) }],
  communities: [{ key: 'name', label: 'Communauté', render: (r) => String(r.name || '—') }, { key: 'created_at', label: 'Création', render: (r) => shortDateTime(r.created_at) }],
  subscriptions: [{ key: 'status', label: 'État' }, { key: 'member_id', label: 'Membre', render: (r) => String(r.member_id || '—').slice(0, 8) }, { key: 'created_at', label: 'Début', render: (r) => shortDateTime(r.created_at) }],
  payments: [{ key: 'amount', label: 'Montant', render: (r) => `${n(r.amount)} ${String(r.currency || 'XOF')}` }, { key: 'status', label: 'État' }, { key: 'provider', label: 'Moyen', render: (r) => String(r.provider || '—') }, { key: 'created_at', label: 'Date', render: (r) => shortDateTime(r.created_at) }],
  referrals: [{ key: 'state', label: 'État' }, { key: 'owner_id', label: 'Parrain', render: (r) => String(r.owner_id || '—').slice(0, 8) }, { key: 'created_at', label: 'Date', render: (r) => shortDateTime(r.created_at) }],
  support: [{ key: 'subject', label: 'Demande', render: (r) => String(r.subject || '—') }, { key: 'status', label: 'État' }, { key: 'created_at', label: 'Reçue', render: (r) => shortDateTime(r.created_at) }],
}

const MGMT_BASE = '/gestion/membres'

export function ManagementPage() {
  const { can } = useShell()
  const { tab: slug } = useParams()
  const [params, setParams] = useSearchParams()
  const tabs = MGMT_TABS.filter(([, , p]) => can(p))
  const legacy = params.get('onglet')
  const tab = tabs.find(([k]) => k === slug)?.[0] as MgmtTab | undefined
  const id = params.get('id')
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t) }, [q])
  useEffect(() => { setQ(''); setTerm('') }, [tab])
  const list = useList(tab ? `/admin/management/${tab}${tab === 'users' && term ? `?q=${encodeURIComponent(term)}` : ''}` : null, [tab, term])
  if (!slug && legacy && tabs.some(([k]) => k === legacy)) return <Navigate to={`${MGMT_BASE}/${legacy}${id ? `?id=${encodeURIComponent(id)}` : ''}`} replace />
  if (slug && !tab) return <Navigate to={MGMT_BASE} replace />
  const rail = <SideRail label="Outils · Membres et transactions" items={tabs.map(([k, l, , icon]) => ({ to: `${MGMT_BASE}/${k}`, label: l, icon }))} />
  if (!tabs.length) return <div className="page"><FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Aucune rubrique de gestion disponible" text="Votre rôle ne donne accès à aucune rubrique de gestion." /></div>
  if (!tab) return <div className="page ws"><CenteredTitle title="Membres et transactions" />{rail}</div>
  const label = tabs.find(([k]) => k === tab)?.[1] || 'Gestion'
  const open = (rowId: string | null) => { const p = new URLSearchParams(params); if (rowId) p.set('id', rowId); else p.delete('id'); setParams(p) }
  return (
    <div className={`page page--list ws${id ? ' has-panel' : ''}`}>
      <PageHeader title={label}>
        {tab === 'users' && <input className="ph__search" type="search" placeholder="Rechercher un membre" aria-label="Rechercher un membre" value={q} onChange={(e) => setQ(e.target.value)} />}
      </PageHeader>
      <div className="list-area list-area--top"><Table list={list} avatar={tab === 'users'} columns={MGMT_COLUMNS[tab]} selected={id} onOpen={(r) => open(r.id)} empty={term ? 'Aucun résultat pour cette recherche' : 'Aucun élément pour le moment'} /></div>
      {id && <ManagementPanel tab={tab} id={id} onClose={() => open(null)} onDone={list.refresh} />}
      {rail}
    </div>
  )
}

function ManagementPanel({ tab, id, onClose, onDone }: { tab: MgmtTab; id: string; onClose: () => void; onDone: () => void }) {
  const { can } = useShell()
  const detail = useDetail<Row & { ticket?: Row; messages?: Row[] }>(`/admin/management/${tab}/${id}`)
  const relations = useDetail<{ referrals: Row[]; subscriptions: Row[]; payments: Row[] }>(tab === 'users' ? `/admin/management/users/${id}/relationships` : null)
  const [action, setAction] = useState<null | { title: string; label: string; duration?: boolean; run: (v: { reason: string; durationHours?: number }) => Promise<void> }>(null)
  const [reply, setReply] = useState('')
  const done = () => { detail.refresh(); onDone() }
  const d = detail.data
  const titles: Record<MgmtTab, string> = { users: 'Membre', 'private-groups': 'Groupe privé', communities: 'Communauté', subscriptions: 'Abonnement', payments: 'Paiement', referrals: 'Remise de parrainage', support: 'Demande d’assistance' }
  return (
    <Panel title={titles[tab]} onClose={onClose}>
      {!d ? <DetailState error={detail.error} /> : (
        <>
          {tab === 'users' && <>
            <Facts items={[['Nom', name(d)], ['E-mail', String(d.email || '—')], ['État', label(d.status)], ['Badge payant', d.is_premium ? 'Oui' : 'Non'], ['Inscription', shortDateTime(d.created_at)]]} />
            {relations.data && <Facts items={[['Parrainages', n(relations.data.referrals.length)], ['Abonnements', n(relations.data.subscriptions.length)], ['Paiements', n(relations.data.payments.length)]]} />}
            {can('moderation.write') && <div className="chips">
              {d.status !== 'active' && <button type="button" className="pill" onClick={() => setAction({ title: 'Rétablir le compte', label: 'Rétablir', run: (v) => post(`/admin/management/users/${id}/status`, { status: 'active', ...v }).then(done) })}>Rétablir</button>}
              {d.status !== 'restricted' && <button type="button" className="pill" onClick={() => setAction({ title: 'Restreindre le compte', label: 'Restreindre', duration: true, run: (v) => post(`/admin/management/users/${id}/status`, { status: 'restricted', ...v }).then(done) })}>Restreindre</button>}
              {d.status !== 'suspended' && <button type="button" className="pill pill--danger" onClick={() => setAction({ title: 'Suspendre le compte', label: 'Suspendre', duration: true, run: (v) => post(`/admin/management/users/${id}/status`, { status: 'suspended', ...v }).then(done) })}>Suspendre</button>}
            </div>}
          </>}
          {(tab === 'private-groups' || tab === 'communities') && <Facts items={[['Nom', String(d.name || '—')], ['Type', d.type === 'public' ? 'Publique' : 'Privé'], ['Création', shortDateTime(d.created_at)]]} />}
          {tab === 'subscriptions' && <Facts items={[['État', label(d.status)], ['Membre', String(d.member_id || '—')], ['Début', shortDateTime(d.created_at)], ['Fin', shortDateTime(d.ends_at || d.expires_at)]]} />}
          {tab === 'payments' && <>
            <Facts items={[['Montant', `${n(d.amount)} ${String(d.currency || 'XOF')}`], ['État', label(d.status)], ['Moyen', String(d.provider || '—')], ['Référence', String(d.provider_reference || d.reference || '—')], ['Date', shortDateTime(d.created_at)]]} />
            {can('payments.write') && d.status === 'succeeded' && <Button variant="secondary" onClick={() => setAction({ title: 'Demander un remboursement', label: 'Envoyer la demande', run: (v) => post(`/admin/management/payments/${id}/refunds`, { reason: v.reason }).then(done) })}>Demander un remboursement</Button>}
          </>}
          {tab === 'referrals' && <>
            <Facts items={[['État', label(d.state)], ['Parrain', String(d.owner_id || '—')], ['Création', shortDateTime(d.created_at)]]} />
            {can('payments.write') && ['available', 'reserved'].includes(String(d.state)) && <Button variant="secondary" onClick={() => setAction({ title: 'Annuler la remise', label: 'Annuler la remise', run: (v) => post(`/admin/management/referrals/${id}/cancel`, { reason: v.reason }).then(done) })}>Annuler la remise</Button>}
          </>}
          {tab === 'support' && d.ticket && <>
            <Facts items={[['Demande', String(d.ticket.subject || '—')], ['État', label(d.ticket.status)], ['Reçue', shortDateTime(d.ticket.created_at)]]} />
            <ul className="thread">{(d.messages || []).map((m) => <li key={m.id} className={m.sender_type === 'admin' ? 'is-admin' : ''}><p>{String(m.body)}</p><small>{m.sender_type === 'admin' ? 'Assistance' : 'Membre'} · {shortDateTime(m.created_at)}</small></li>)}</ul>
            {can('support.write') && (d.ticket.status === 'closed'
              ? <Button variant="secondary" onClick={() => post(`/admin/management/support/${id}/reopen`, {}).then(done)}>Rouvrir</Button>
              : <>
                <label className="area"><span>Réponse</span><textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={10000} /></label>
                <div className="chips">
                  <Button disabled={!reply.trim()} onClick={() => post(`/admin/management/support/${id}/replies`, { body: reply }).then(() => { setReply(''); done() })}>Envoyer</Button>
                  <Button variant="secondary" onClick={() => post(`/admin/management/support/${id}/close`, {}).then(done)}>Fermer la demande</Button>
                </div>
              </>)}
          </>}
        </>
      )}
      {action && <ActionDialog title={action.title} confirmLabel={action.label} duration={action.duration} text="Cette action est sensible : elle peut demander de confirmer votre identité." onClose={() => setAction(null)} onSubmit={action.run} />}
    </Panel>
  )
}

/* ---------- Comptes administrateurs (super administrateur) ---------- */

export function AdminAccountsPage() {
  const { admin } = useShell()
  const [params, setParams] = useSearchParams()
  const id = params.get('id')
  const list = useList(admin?.role === 'super_admin' ? '/admin/management/admins' : null)
  const [creating, setCreating] = useState(false)
  if (admin && admin.role !== 'super_admin') return <div className="page"><FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Accès réservé" text="Seul un super administrateur peut gérer les comptes administrateurs." /></div>
  return (
    <div className={`page page--list${id ? ' has-panel' : ''}`}>
      <PageHeader title="Comptes administrateurs"><button type="button" className="pill" onClick={() => setCreating(true)}>Ajouter un administrateur</button></PageHeader>
      <div className="list-area list-area--top"><Table list={list} avatar selected={id} onOpen={(r) => setParams({ id: r.id })} empty="Aucun administrateur"
        columns={[{ key: 'name', label: 'Nom', render: name }, { key: 'email', label: 'E-mail', render: (r) => String(r.email) }, { key: 'role', label: 'Rôle', render: (r) => ROLE_LABELS[String(r.role)] || String(r.role) }, { key: 'status', label: 'État' }]} /></div>
      {id && <AdminPanel id={id} self={admin?.id === id} onClose={() => setParams({})} onDone={list.refresh} />}
      {creating && <CreateAdminDialog onClose={() => setCreating(false)} onDone={list.refresh} />}
    </div>
  )
}

function AdminPanel({ id, self, onClose, onDone }: { id: string; self: boolean; onClose: () => void; onDone: () => void }) {
  const detail = useDetail<Row>(`/admin/management/admins/${id}`)
  const [change, setChange] = useState<null | { title: string; body: Record<string, string> }>(null)
  const [role, setRole] = useState('')
  const d = detail.data
  useEffect(() => { if (d) setRole(String(d.role)) }, [d])
  return (
    <Panel title="Administrateur" onClose={onClose}>
      {!d ? <DetailState error={detail.error} /> : (
        <>
          <Facts items={[['Nom', name(d)], ['E-mail', String(d.email)], ['Rôle', ROLE_LABELS[String(d.role)] || String(d.role)], ['État', label(d.status)], ['Dernière connexion', shortDateTime(d.last_login_at)]]} />
          <label className="select"><span>Rôle</span>
            <select value={role} onChange={(e) => setRole(e.target.value)}>{Object.entries(ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
          <div className="chips">
            <Button variant="secondary" disabled={role === d.role} onClick={() => setChange({ title: 'Changer le rôle', body: { role } })}>Enregistrer le rôle</Button>
            {!self && (d.status === 'active'
              ? <button type="button" className="pill pill--danger" onClick={() => setChange({ title: 'Suspendre l’accès', body: { status: 'suspended' } })}>Suspendre l’accès</button>
              : <button type="button" className="pill" onClick={() => setChange({ title: 'Rétablir l’accès', body: { status: 'active' } })}>Rétablir l’accès</button>)}
          </div>
          {self && <p className="muted">Vous ne pouvez pas suspendre votre propre accès.</p>}
        </>
      )}
      {change && <ActionDialog title={change.title} confirmLabel="Appliquer" text="Les sessions ouvertes de cet administrateur sont fermées si son accès est suspendu." onClose={() => setChange(null)} onSubmit={({ reason }) => post(`/admin/management/admins/${id}`, { ...change.body, reason }, 'PATCH').then(() => { detail.refresh(); onDone() })} />}
    </Panel>
  )
}

function CreateAdminDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { withReauth } = useShell()
  const [form, setForm] = useState({ name: '', email: '', role: 'moderator', password: '', reason: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  async function submit() {
    setBusy(true); setError('')
    try { await withReauth(() => post('/admin/management/admins', form)); onDone(); onClose() }
    catch (e) { setError((e as ApiError).message || 'Le compte n’a pas pu être créé.') } finally { setBusy(false) }
  }
  return (
    <Dialog title="Ajouter un administrateur" onClose={onClose}>
      <Field label="Nom" value={form.name} onChange={set('name')} />
      <Field label="E-mail" type="email" value={form.email} onChange={set('email')} />
      <label className="select"><span>Rôle</span><select value={form.role} onChange={set('role')}>{Object.entries(ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <Field label="Mot de passe provisoire" type="password" hint="12 caractères minimum, une majuscule et un chiffre. Il devra être changé à la première connexion." value={form.password} onChange={set('password')} />
      <label className="area"><span>Motif</span><textarea rows={2} value={form.reason} onChange={set('reason')} /></label>
      {error && <p className="dialog__error" role="alert">{error}</p>}
      <div className="dialog__actions">
        <Button variant="secondary" onClick={onClose}>Annuler</Button>
        <Button loading={busy} loadingLabel="Création en cours" disabled={!form.name || !form.email || !form.password || !form.reason} onClick={submit}>Créer le compte</Button>
      </div>
    </Dialog>
  )
}

/* ---------- Journal ---------- */

const AUDIT_FILTERS = [
  ['tout', 'Toutes les actions', '', ListChecks], ['connexions', 'Connexions', 'auth', LogIn], ['moderation', 'Modération', 'moderation', Shield], ['membres', 'Membres', 'user', Users],
  ['paiements', 'Paiements et parrainage', 'payment', CreditCard], ['assistance', 'Assistance', 'support', LifeBuoy], ['plateforme', 'Gestion de la plateforme', 'platform', BadgeCheck],
  ['bureau', 'Gestion administrative', 'office', FileText], ['administrateurs', 'Administrateurs', 'admin', UserCog],
] as const satisfies readonly (readonly [string, string, string, LucideIcon])[]
const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Connexion', 'auth.logout': 'Déconnexion', 'auth.login.failed': 'Échec de connexion', 'auth.reauthenticate': 'Identité confirmée', 'auth.password.reset': 'Mot de passe réinitialisé',
  'moderation.assign': 'Signalement pris en charge', 'moderation.note.add': 'Note interne ajoutée', 'moderation.decision': 'Décision de modération', 'moderation.appeal.resolve': 'Contestation close',
  'user.active': 'Compte rétabli', 'user.restricted': 'Compte restreint', 'user.suspended': 'Compte suspendu', 'payment.refund.request': 'Remboursement demandé', 'payment.refund.confirm': 'Remboursement confirmé',
  'referral.reward.cancel': 'Remise annulée', 'support.assign': 'Demande attribuée', 'support.reply': 'Réponse envoyée', 'support.closed': 'Demande fermée', 'support.open': 'Demande rouverte',
  'admin.create': 'Administrateur ajouté', 'admin.update_access': 'Accès modifié', 'admin.profile.update': 'Profil modifié', 'admin.sessions.revoke_all': 'Sessions fermées', 'admin.rules.accept': 'Règles acceptées',
  'analytics.export': 'Analyse exportée',
  'platform.badge.grant': 'Badge attribué', 'platform.badge.revoke': 'Badge retiré', 'platform.announcement.create': 'Annonce publiée', 'platform.announcement.update': 'Annonce modifiée',
  'platform.announcement.delete': 'Annonce supprimée', 'platform.campaign.send': 'Campagne envoyée',
}
const VERB: Record<string, string> = { create: 'ajout', update: 'modification', delete: 'suppression' }
const actionLabel = (a: unknown) => {
  const key = String(a || '')
  if (ACTION_LABELS[key]) return ACTION_LABELS[key]
  const m = /^(office|platform|moderation)\.([a-z0-9-]+)\.(create|update|delete)$/.exec(key)
  if (m) return `${m[2].replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())} : ${VERB[m[3]]}`
  return key
}
export function AuditPage() {
  const { cat } = useParams()
  const filter = AUDIT_FILTERS.find(([k]) => k === cat)
  const prefix = filter?.[2] ?? ''
  const list = useList(filter ? `/admin/audit${prefix ? `?actionPrefix=${prefix}` : ''}` : null, [cat])
  if (cat && !filter) return <Navigate to="/audit" replace />
  const rail = <SideRail label="Catégories du journal" items={AUDIT_FILTERS.map(([k, l, , icon]) => ({ to: `/audit/${k}`, label: l, icon }))} />
  if (!filter) return <div className="page ws"><CenteredTitle title="Journal d’audit" text="Sélectionnez une catégorie" />{rail}</div>
  return (
    <div className="page page--list ws">
      <PageHeader title={filter[1]}><button type="button" className="pill" onClick={list.refresh}>Actualiser</button></PageHeader>
      <div className="list-area list-area--top"><Table list={list} empty="Aucune action enregistrée dans cette catégorie"
        columns={[{ key: 'created_at', label: 'Date', render: (r) => shortDateTime(r.created_at) }, { key: 'action', label: 'Action', primary: true, render: (r) => actionLabel(r.action) }, { key: 'target_type', label: 'Cible', render: (r) => label(r.target_type) }, { key: 'reason', label: 'Motif', render: (r) => String(r.reason || '—') }, { key: 'result', label: 'Résultat', render: (r) => r.result === 'failed' ? 'Échec' : 'Réussi' }]} /></div>
      {rail}
    </div>
  )
}

/* ---------- Paramètres ---------- */

export function SettingsPage() {
  const { admin, withReauth } = useShell()
  const sessions = useDetail<{ sessions: (Row & { current?: boolean })[] }>('/admin/settings/sessions')
  const [reduced, setReduced] = useState(Boolean(admin?.preferences?.reducedMotion))
  const [closing, setClosing] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { document.documentElement.classList.toggle('reduce-motion', reduced) }, [reduced])
  return (
    <div className="page page--scroll page--form">
      <PageHeader title="Paramètres" />
      <section className="block">
        <h2>Affichage</h2>
        <Checkbox checked={reduced} onChange={(v) => { setReduced(v); post('/admin/settings/preferences', { reducedMotion: v }, 'PATCH').catch(() => setReduced(!v)) }}>Réduire les animations</Checkbox>
      </section>
      <section className="block">
        <h2>Sessions ouvertes</h2>
        {!sessions.data ? <DetailState error={sessions.error} /> : (
          <ul className="sessions">{sessions.data.sessions.map((s) => (
            <li key={s.id}><b>{String(s.user_agent || 'Navigateur')}{s.current ? ' · Cette session' : ''}</b><small>{String(s.ip_address || '')} · Ouverte le {shortDateTime(s.created_at)} · Expire le {shortDateTime(s.expires_at)}</small></li>
          ))}</ul>
        )}
        <Button variant="secondary" loading={closing} loadingLabel="Fermeture en cours" onClick={async () => {
          setClosing(true); setMsg('')
          try { await withReauth(() => api('/admin/settings/sessions', { method: 'DELETE' }).then(() => undefined)); sessions.refresh(); setMsg('Les autres sessions ont été fermées.') }
          catch { setMsg('Les sessions n’ont pas pu être fermées.') } finally { setClosing(false) }
        }}>Fermer les autres sessions</Button>
        {msg && <p className="muted" role="status">{msg}</p>}
      </section>
    </div>
  )
}

/* ---------- Profil ---------- */

export function ProfilePage() {
  const { admin } = useShell()
  const [nameValue, setName] = useState(admin?.name || '')
  const [state, setState] = useState<'' | 'saving' | 'saved' | 'error'>('')
  useEffect(() => setName(admin?.name || ''), [admin])
  return (
    <div className="page page--scroll page--form">
      <PageHeader title="Profil" />
      <section className="block">
        <Facts items={[['E-mail', admin?.email], ['Rôle', ROLE_LABELS[admin?.role || ''] || admin?.role], ['Règles acceptées', admin?.rulesAcceptedAt ? shortDateTime(admin.rulesAcceptedAt) : '—']]} />
        <Field label="Nom affiché" value={nameValue} maxLength={120} onChange={(e) => setName(e.target.value)} />
        <Button disabled={!nameValue.trim() || nameValue === admin?.name} loading={state === 'saving'} loadingLabel="Enregistrement" onClick={() => { setState('saving'); post('/admin/settings/profile', { name: nameValue }, 'PATCH').then(() => setState('saved'), () => setState('error')) }}>Enregistrer</Button>
        {state === 'saved' && <p className="muted" role="status">Profil enregistré à {time()}.</p>}
        {state === 'error' && <p className="dialog__error" role="alert">Le profil n’a pas pu être enregistré.</p>}
        <p className="muted">Pour changer de mot de passe, utilisez « Mot de passe oublié » depuis l’écran de connexion : un lien vous est envoyé par e-mail.</p>
      </section>
    </div>
  )
}

/* ---------- Documents (liens de la première connexion) ---------- */

const DOCS: Record<string, { title: string; body: string[] }> = {
  'politique-administrative': { title: 'Politique administrative', body: [
    'L’accès à la console Brainet est personnel. Il ne se partage pas, ne se prête pas et ne s’utilise que pour les missions confiées par votre rôle.',
    'Chaque action sensible est motivée, peut demander de confirmer votre identité et est inscrite au journal d’audit, consultable par les super administrateurs.',
    'Toute suspicion de compromission d’un accès doit être signalée immédiatement ; les sessions concernées sont alors fermées.',
  ] },
  'regles-moderation': { title: 'Règles de modération', body: [
    'Une décision s’appuie sur les éléments de preuve du signalement et sur les règles publiques de la communauté.',
    'La mesure choisie est proportionnée : conserver, masquer temporairement, retirer, avertir, restreindre ou suspendre.',
    'Le membre peut contester une décision ; la contestation est examinée par un autre modérateur lorsque c’est possible.',
  ] },
  confidentialite: { title: 'Confidentialité', body: [
    'La console n’affiche que les données nécessaires à votre mission. Les analyses sont agrégées et ne permettent pas d’identifier un membre.',
    'Les messages privés ne sont jamais consultés hors d’un signalement qui les porte en preuve.',
    'Les exports ne contiennent aucune donnée personnelle et sont inscrits au journal.',
  ] },
}
export function DocumentPage() {
  const { id = '' } = useParams()
  const doc = DOCS[id]
  return (
    <div className="access-doc">
      <Link to={-1 as unknown as string} className="link" onClick={(e) => { e.preventDefault(); history.back() }}>Retour</Link>
      {doc ? <article><Lucide icon={FileText} size={32} /><h1>{doc.title}</h1>{doc.body.map((p) => <p key={p}>{p}</p>)}</article> : <article><h1>Document introuvable</h1></article>}
    </div>
  )
}
