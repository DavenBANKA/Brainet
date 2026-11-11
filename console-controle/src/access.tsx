import { FormEvent, useEffect, useState } from 'react'
import { ChevronLeft, KeyRound } from 'lucide-react'
import { adminReauthenticate, api, type Admin } from './lib/api'
import { statusText, useI18n } from './i18n'

type Role = { id: string; label: string; summary: string; limits: string[]; permissions: string[] }
type Account = { id: string; email: string; name?: string; role: string; status?: string; last_login_at?: string; created_at?: string }
type AuditItem = { id?: string; action?: string; target_type?: string; target_id?: string; reason?: string; created_at?: string }
type Catalog = { roles: Role[]; sensitiveActions: { action: string; label: string; requiresReauth: boolean }[] }

const emptyForm = { name: '', email: '', role: 'moderator', password: '', reason: '', status: 'active' }

function when(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function AccessView({ admin }: { admin: Admin | null }) {
  const { t, roleCopy } = useI18n()
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [events, setEvents] = useState<AuditItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState<Account | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [reauth, setReauth] = useState<null | (() => Promise<void>)>(null)
  const superAdmin = admin?.role === 'super_admin'

  async function load() {
    const [roles, people, journal] = await Promise.allSettled([
      api<Catalog>('/admin/access/roles'),
      superAdmin ? api<{ items: Account[] }>('/admin/management/admins?limit=50') : Promise.resolve({ items: [] }),
      api<{ items: AuditItem[] }>('/admin/audit?limit=30&actionPrefix=admin.'),
    ])
    if (roles.status === 'fulfilled') setCatalog(roles.value)
    else setError(roles.reason instanceof Error ? roles.reason.message : t('access.catalogError'))
    if (people.status === 'fulfilled') setAccounts(people.value.items || [])
    else if (superAdmin) setError(people.reason instanceof Error ? people.reason.message : t('access.accountsError'))
    if (journal.status === 'fulfilled') setEvents((journal.value.items || []).filter((item) => String(item.action || '').startsWith('admin.')))
  }

  useEffect(() => { load().catch((e: Error) => setError(e.message)) }, [admin?.role])

  function roleLabel(id?: string) {
    const copy = id ? roleCopy(id) : null
    const key = id ? `role.${id}` as 'role.super_admin' : null
    if (key && t(key) !== key) return t(key)
    return catalog?.roles.find((role) => role.id === id)?.label || copy?.summary || id || '—'
  }

  function ask(action: () => Promise<void>) {
    setReauth(() => async () => {
      await action()
      setReauth(null)
    })
  }

  async function createAccount(event: FormEvent) {
    event.preventDefault()
    ask(async () => {
      await api('/admin/management/admins', { method: 'POST', body: JSON.stringify({ name: form.name, email: form.email, role: form.role, password: form.password, reason: form.reason }) })
      setNotice(t('access.created'))
      setCreating(false)
      setForm(emptyForm)
      await load()
    })
  }

  async function updateAccount(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    const target = selected
    ask(async () => {
      await api(`/admin/management/admins/${target.id}`, { method: 'PATCH', body: JSON.stringify({ role: form.role, status: form.status, reason: form.reason }) })
      setNotice(t('access.updated'))
      setSelected(null)
      await load()
    })
  }

  if (creating || selected) {
    const editing = Boolean(selected)
    return <section className="view access-view management-subpage">
      <button className="text-button subpage-back" type="button" onClick={() => { setCreating(false); setSelected(null) }}><ChevronLeft size={18} />{t('back')}</button>
      <header className="view-title"><span>{t('access.kicker')}</span><h1>{editing ? t('access.editTitle') : t('access.createTitle')}</h1></header>
      <form className="setting-list" onSubmit={editing ? updateAccount : createAccount}>
        {!editing && <label>{t('access.name')}<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>}
        {!editing && <label>{t('access.email')}<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>}
        <label>{t('access.role')}<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{(catalog?.roles || []).map((role) => <option key={role.id} value={role.id}>{roleLabel(role.id)}</option>)}</select></label>
        {editing && <label>{t('access.state')}<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">{t('status.active')}</option><option value="suspended">{t('status.suspended')}</option><option value="disabled">{t('status.disabled')}</option></select></label>}
        {!editing && <label>{t('access.password')}<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={12} /></label>}
        <label>{t('access.reason')}<textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required /></label>
        <div className="sheet-actions subpage-actions"><button className="primary" type="submit"><KeyRound size={16} />{editing ? t('access.update') : t('access.create')}</button></div>
      </form>
      {reauth && <Reauth onComplete={reauth} onClose={() => setReauth(null)} />}
    </section>
  }

  return <section className="view access-view">
    <header className="view-title">
      <span>{t('access.kicker')}</span>
      <h1>{t('access.title')}</h1>
      <p>{t('access.description')}</p>
    </header>
    {error && <div className="form-status">{error}</div>}
    {notice && <div className="form-status">{notice}</div>}

    <section className="access-block">
      <h2>{t('access.rights')}</h2>
      <div className="role-grid">
        {(catalog?.roles || []).map((role) => { const copy = roleCopy(role.id); return <article className="role-card" key={role.id}>
          <h3>{roleLabel(role.id)}</h3>
          <p>{copy?.summary || role.summary}</p>
          <ul>{(copy?.limits || role.limits).map((limit) => <li key={limit}>{limit}</li>)}</ul>
          <div className="perm-list">{role.permissions.map((permission) => <code key={permission}>{permission}</code>)}</div>
        </article> })}
      </div>
    </section>

    {superAdmin && <section className="access-block">
      <div className="access-heading">
        <h2>{t('access.accounts')}</h2>
        <button className="primary" type="button" onClick={() => { setCreating(true); setForm(emptyForm); setSelected(null) }}><KeyRound size={16} />{t('access.new')}</button>
      </div>
      {!accounts.length && !error && <p className="access-empty">{t('access.empty')}</p>}
      <div className="plain-list">
        {accounts.map((account) => { const state = statusText(account.status || 'active', t); const email = account.email === 'admin@brainet.com' ? '' : account.email; return <button className="row row--management" key={account.id} onClick={() => { setSelected(account); setCreating(false); setForm({ ...emptyForm, role: account.role, status: account.status || 'active', name: account.name || '', email: account.email }) }}>
          <div className="management-info">
            <strong>{account.name || email || roleLabel(account.role)}</strong>
            {email ? <small>{email}</small> : null}
            <span className="sub-role">{roleLabel(account.role)}</span>
          </div>
          <span className={`status-badge ${state.kind}`}>{state.label}</span>
          <time>{when(account.last_login_at || account.created_at)}</time>
        </button> })}
      </div>
    </section>}

    <section className="access-block">
      <h2>{t('access.journal')}</h2>
      <p className="access-note">{t('access.journalNote')}</p>
      <ul className="sensitive-list">{(catalog?.sensitiveActions || []).map((action) => <li key={action.action}><code>{action.action}</code> {action.label}</li>)}</ul>
      <div className="plain-list">
        {events.map((item, index) => <div className="row row--audit" key={item.id || index}>
          <div className="audit-action"><strong>{item.action}</strong>{item.reason ? <small>{item.reason}</small> : null}</div>
          <div className="audit-target"><span>{item.target_type || 'admin'}</span>{item.target_id ? <code>{item.target_id}</code> : null}</div>
          <time>{when(item.created_at)}</time>
        </div>)}
      </div>
    </section>

    {reauth && <Reauth onComplete={reauth} onClose={() => setReauth(null)} />}
  </section>
}

function Reauth({ onComplete, onClose }: { onComplete: () => Promise<void>; onClose: () => void }) {
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      setPending(true)
      await adminReauthenticate(password)
      await onComplete()
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Réauthentification refusée')
    } finally {
      setPending(false)
    }
  }
  return <div className="sheet"><form className="reauth-sheet" onSubmit={submit}>
    <button type="button" className="close" onClick={onClose} aria-label="Fermer">×</button>
    <span>{t('reauth.kicker')}</span>
    <h2>{t('reauth.title')}</h2>
    <p>{t('reauth.body')}</p>
    <label>{t('reauth.password')}<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus /></label>
    {status && <div className="form-status">{status}</div>}
    <button className="primary" disabled={pending}>{pending ? t('reauth.pending') : t('reauth.confirm')}</button>
  </form></div>
}
