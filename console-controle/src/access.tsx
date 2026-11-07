import { FormEvent, useEffect, useState } from 'react'
import { adminReauthenticate, api, type Admin } from './lib/api'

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
    else setError(roles.reason instanceof Error ? roles.reason.message : 'Catalogue des rôles indisponible.')
    if (people.status === 'fulfilled') setAccounts(people.value.items || [])
    else if (superAdmin) setError(people.reason instanceof Error ? people.reason.message : 'Comptes indisponibles.')
    if (journal.status === 'fulfilled') setEvents((journal.value.items || []).filter((item) => String(item.action || '').startsWith('admin.')))
  }

  useEffect(() => { load().catch((e: Error) => setError(e.message)) }, [admin?.role])

  function roleLabel(id?: string) {
    return catalog?.roles.find((role) => role.id === id)?.label || id || '—'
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
      setNotice('Compte créé. L’action est journalisée.')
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
      setNotice('Accès mis à jour et journalisé.')
      setSelected(null)
      await load()
    })
  }

  return <section className="view access-view">
    <header className="view-title">
      <span>Administration</span>
      <h1>Gestion des accès</h1>
      <p>Droits de chaque rôle, comptes administratifs et traçabilité des actions sensibles. Les limites sont celles appliquées par l’API.</p>
    </header>
    {error && <div className="form-status">{error}</div>}
    {notice && <div className="form-status">{notice}</div>}

    <section className="access-block">
      <h2>Droits et limites</h2>
      <div className="role-grid">
        {(catalog?.roles || []).map((role) => <article className="role-card" key={role.id}>
          <h3>{role.label}</h3>
          <p>{role.summary}</p>
          <ul>{role.limits.map((limit) => <li key={limit}>{limit}</li>)}</ul>
          <div className="perm-list">{role.permissions.map((permission) => <code key={permission}>{permission}</code>)}</div>
        </article>)}
      </div>
    </section>

    {superAdmin && <section className="access-block">
      <div className="access-heading">
        <h2>Comptes administratifs</h2>
        <button className="primary" type="button" onClick={() => { setCreating(true); setForm(emptyForm); setSelected(null) }}>Nouvel accès</button>
      </div>
      {!accounts.length && !error && <p className="access-empty">Aucun compte à afficher.</p>}
      <div className="plain-list">
        {accounts.map((account) => <button className="row row--management" key={account.id} onClick={() => { setSelected(account); setCreating(false); setForm({ ...emptyForm, role: account.role, status: account.status || 'active', name: account.name || '', email: account.email }) }}>
          <div className="management-info">
            <strong>{account.name || account.email}</strong>
            <small>{account.email}</small>
            <span className="sub-role">{roleLabel(account.role)}</span>
          </div>
          <span className="status-badge">{account.status || 'active'}</span>
          <time>{when(account.last_login_at || account.created_at)}</time>
        </button>)}
      </div>
    </section>}

    <section className="access-block">
      <h2>Actions sensibles journalisées</h2>
      <p className="access-note">Création et modification d’accès : réauthentification, motif, journal en ajout uniquement.</p>
      <ul className="sensitive-list">{(catalog?.sensitiveActions || []).map((action) => <li key={action.action}><code>{action.action}</code> {action.label}</li>)}</ul>
      <div className="plain-list">
        {events.map((item, index) => <div className="row row--audit" key={item.id || index}>
          <div className="audit-action"><strong>{item.action}</strong>{item.reason ? <small>{item.reason}</small> : null}</div>
          <div className="audit-target"><span>{item.target_type || 'admin'}</span>{item.target_id ? <code>{item.target_id}</code> : null}</div>
          <time>{when(item.created_at)}</time>
        </div>)}
      </div>
    </section>

    {creating && <div className="sheet"><form className="access-form-sheet" onSubmit={createAccount}>
      <button className="close" type="button" onClick={() => setCreating(false)} aria-label="Fermer">×</button>
      <span>Nouvel accès</span>
      <h2>Créer un compte</h2>
      <label>Nom<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
      <label>E-mail<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
      <label>Rôle<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{(catalog?.roles || []).map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}</select></label>
      <label>Mot de passe provisoire<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={12} /></label>
      <label>Motif<textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required /></label>
      <button className="primary" type="submit">Créer et journaliser</button>
    </form></div>}

    {selected && <div className="sheet"><form className="access-form-sheet" onSubmit={updateAccount}>
      <button className="close" type="button" onClick={() => setSelected(null)} aria-label="Fermer">×</button>
      <span>Modifier l’accès</span>
      <h2>{selected.email}</h2>
      <label>Rôle<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{(catalog?.roles || []).map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}</select></label>
      <label>État<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Actif</option><option value="suspended">Suspendu</option><option value="disabled">Désactivé</option></select></label>
      <label>Motif<textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required /></label>
      <button className="primary" type="submit">Enregistrer</button>
    </form></div>}

    {reauth && <Reauth onComplete={reauth} onClose={() => setReauth(null)} />}
  </section>
}

function Reauth({ onComplete, onClose }: { onComplete: () => Promise<void>; onClose: () => void }) {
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
    <span>Vérification de sécurité</span>
    <h2>Confirmez votre mot de passe</h2>
    <p>Cette modification d’accès doit être confirmée, puis elle est journalisée.</p>
    <label>Mot de passe<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus /></label>
    {status && <div className="form-status">{status}</div>}
    <button className="primary" disabled={pending}>{pending ? 'Vérification…' : 'Confirmer'}</button>
  </form></div>
}
