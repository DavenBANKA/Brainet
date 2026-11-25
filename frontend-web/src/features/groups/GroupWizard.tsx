/**
 * Création d'un groupe privé ou d'une communauté : assistant en étapes (identité, accès, règles, membres)
 * avec un aperçu vivant à côté. Monochrome, sans couleur d'accent.
 */
import { Camera, Check, ChevronLeft, ChevronRight, ImagePlus, Lock, Globe2, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from '../../lib/api'
import { myId, searchUsers, toPerson, uploadFile, type ApiAuthor } from '../../lib/brainet'
import type { Person } from '../../data/people'
import { toast } from '../../lib/store'
import { invalidate, useApi } from '../../lib/useApi'
import { Avatar } from '../../ui/Avatar'
import { CATEGORIES, RULE_IDEAS, joinChoices, postChoices, slugify, type Choice, type GroupKind } from './wizard'
import './group-wizard.css'
import { VerifiedMark } from '../../ui/VerifiedMark'

export function Choices({ title, items, value, onChange, disabled }: { title: string; items: Choice[]; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div className="bn-grp-choices" role="radiogroup" aria-label={title}>
      <p className="bn-grp-choices__title">{title}</p>
      {items.map((c) => (
        <button key={c.value} type="button" role="radio" aria-checked={value === c.value} disabled={disabled} className={'bn-grp-choice' + (value === c.value ? ' is-on' : '')} onClick={() => onChange(c.value)}>
          <span className="bn-grp-choice__dot" aria-hidden="true" />
          <span className="bn-grp-choice__text"><strong>{c.title}</strong><small>{c.text}</small></span>
        </button>
      ))}
    </div>
  )
}

type Img = { file: File; url: string } | null

function ImagePick({ value, onChange, round, label, children }: { value: Img; onChange: (v: Img) => void; round?: boolean; label: string; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className={'bn-gw-pick' + (round ? ' is-round' : '')}>
      <button type="button" className="bn-gw-pick__btn" aria-label={label} onClick={() => input.current?.click()} style={value ? { backgroundImage: `url(${value.url})` } : undefined}>
        {value ? null : children}
        <span className="bn-gw-pick__badge" aria-hidden="true"><Camera size={14} /></span>
      </button>
      {value ? <button type="button" className="bn-gw-pick__clear" aria-label="Retirer l’image" onClick={() => onChange(null)}><X size={13} /></button> : null}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange({ file: f, url: URL.createObjectURL(f) }); e.target.value = '' }} />
    </div>
  )
}

function Field({ label, hint, count, children }: { label: string; hint?: string; count?: string; children: ReactNode }) {
  return (
    <label className="bn-gw-field">
      <span className="bn-gw-field__label">{label}{count ? <span>{count}</span> : null}</span>
      {children}
      {hint ? <span className="bn-gw-field__hint">{hint}</span> : null}
    </label>
  )
}

export function GroupWizard({ kind, onCancel, onCreated }: { kind: GroupKind; onCancel: () => void; onCreated: (id: string) => void }) {
  const community = kind === 'communities'
  const steps = community ? ['Identité', 'Accès', 'Règles', 'Récapitulatif'] : ['Identité', 'Accès', 'Membres', 'Récapitulatif']
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [handleTouched, setHandleTouched] = useState(false)
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [avatar, setAvatar] = useState<Img>(null)
  const [cover, setCover] = useState<Img>(null)
  const [joinPolicy, setJoinPolicy] = useState('open')
  const [whoCanPost, setWhoCanPost] = useState('all')
  const [postApproval, setPostApproval] = useState(false)
  const [rules, setRules] = useState<string[]>([])
  const [rule, setRule] = useState('')
  const [members, setMembers] = useState<Person[]>([])
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [busy, setBusy] = useState('')
  useEffect(() => { const t = window.setTimeout(() => setTerm(query.trim().replace(/^@/, '')), 300); return () => window.clearTimeout(t) }, [query])
  const people = useApi(term.length >= 2 ? `gw-people:${term}` : null, () => searchUsers(term))
  const shownHandle = handleTouched ? handle : slugify(name)

  const valid = [name.trim().length >= 2 && (!community || !shownHandle || /^[a-z0-9._-]{3,40}$/.test(shownHandle)), true, true, true]
  const next = () => {
    if (!valid[step]) return toast(name.trim().length < 2 ? 'Donnez un nom d’au moins 2 caractères' : 'Identifiant : 3 à 40 caractères (lettres, chiffres, . _ -)')
    setStep((s) => Math.min(steps.length - 1, s + 1))
  }
  const addRule = (r: string) => { const v = r.trim(); if (!v || rules.includes(v) || rules.length >= 10) return; setRules((l) => [...l, v]); setRule('') }

  const create = async () => {
    if (!valid[0]) { setStep(0); return }
    try {
      setBusy('Création…')
      const g = await api<{ id: string }>(`/students/${encodeURIComponent(myId())}/${community ? 'communities' : 'private-groups'}`, { method: 'POST', body: JSON.stringify({ name: name.trim(), description: description.trim() }) })
      setBusy('Images…')
      const patch: Record<string, unknown> = { joinPolicy, whoCanPost }
      if (avatar) patch.avatarUrl = (await uploadFile(avatar.file, 'media')).url
      if (community && cover) patch.coverUrl = (await uploadFile(cover.file, 'media')).url
      if (community) { patch.postApproval = postApproval; if (category) patch.category = category; if (rules.length) patch.rules = rules; if (shownHandle) patch.handle = shownHandle }
      setBusy('Réglages…')
      try { await api(`/groups/${g.id}`, { method: 'PATCH', body: JSON.stringify(patch) }) }
      catch (e) { toast(`Créé, mais un réglage n’a pas été appliqué : ${e instanceof Error ? e.message : 'réessayez dans Paramètres'}`) }
      if (members.length) {
        setBusy('Membres…')
        await Promise.all(members.map((p) => api(`/groups/${g.id}/members`, { method: 'POST', body: JSON.stringify({ memberId: p.id }) }).catch(() => null)))
      }
      invalidate('groups:')
      toast(community ? 'Communauté créée' : 'Groupe créé')
      onCreated(g.id)
    } catch (e) { toast(e instanceof Error ? e.message : 'Création impossible') } finally { setBusy('') }
  }

  const access = joinChoices(kind).find((c) => c.value === joinPolicy)?.title
  const posting = postChoices.find((c) => c.value === whoCanPost)?.title
  const previewPerson = { id: 'preview', name: name || (community ? 'Communauté' : 'Groupe'), firstName: name, handle: shownHandle || 'nom', verified: false, sizes: [], avatarUrl: avatar?.url || null } as Person

  return (
    <div className="bn-gw-wrap">
    <div className="bn-gw">
      <div className="bn-gw__main">
        <header className="bn-gw__head">
          <p className="bn-gw__kicker">{community ? <Globe2 size={14} /> : <Lock size={14} />}{community ? 'Nouvelle communauté publique' : 'Nouveau groupe privé'}</p>
          <ol className="bn-gw__steps" aria-label="Étapes">
            {steps.map((s, i) => (
              <li key={s} className={(i === step ? 'is-current' : '') + (i < step ? ' is-done' : '')}>
                <button type="button" disabled={i > step && !valid[0]} onClick={() => setStep(i)}>
                  <span className="bn-gw__step-num">{i < step ? <Check size={12} /> : i + 1}</span>{s}
                </button>
              </li>
            ))}
          </ol>
        </header>

        <div className="bn-gw__body" key={step}>
          {step === 0 ? (
            <>
              {community ? (
                <div className="bn-gw-cover">
                  <ImagePick value={cover} onChange={setCover} label="Choisir une couverture"><ImagePlus size={20} strokeWidth={1.5} /><span>Couverture</span></ImagePick>
                </div>
              ) : null}
              <div className="bn-gw-identity">
                <ImagePick value={avatar} onChange={setAvatar} round label="Choisir une photo"><Camera size={22} strokeWidth={1.5} /></ImagePick>
                <div className="bn-gw-identity__fields">
                  <Field label={community ? 'Nom de la communauté' : 'Nom du groupe'} count={`${name.length}/80`}>
                    <input className="bn-gw-input" value={name} maxLength={80} autoFocus placeholder={community ? 'Ex. Regards du monde' : 'Ex. Projet de fin d’études'} onChange={(e) => setName(e.target.value)} />
                  </Field>
                  {community ? (
                    <Field label="Identifiant" hint="Adresse courte de la communauté. Lettres, chiffres, point, tiret.">
                      <span className="bn-gw-input bn-gw-input--prefix"><span>@</span><input value={shownHandle} maxLength={40} placeholder="regards.du.monde" onChange={(e) => { setHandleTouched(true); setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '')) }} /></span>
                    </Field>
                  ) : null}
                </div>
              </div>
              <Field label="Description" count={`${description.length}/1000`} hint={community ? 'Dites en une ou deux phrases ce qu’on vient y partager.' : 'Facultatif · visible par les membres.'}>
                <textarea className="bn-gw-input is-tall" value={description} maxLength={1000} placeholder={community ? 'De quoi parle votre communauté ?' : 'À quoi sert ce groupe ?'} onChange={(e) => setDescription(e.target.value)} />
              </Field>
              {community ? (
                <div className="bn-gw-field">
                  <span className="bn-gw-field__label">Catégorie</span>
                  <div className="bn-gw-chips">
                    {CATEGORIES.map((c) => <button key={c} type="button" className={'bn-gw-chip' + (category === c ? ' is-on' : '')} aria-pressed={category === c} onClick={() => setCategory(category === c ? '' : c)}>{c}</button>)}
                  </div>
                </div>
              ) : null}
            </>
          ) : step === 1 ? (
            <>
              <Choices title="Adhésion" items={joinChoices(kind)} value={joinPolicy} onChange={setJoinPolicy} />
              <Choices title="Qui peut écrire" items={postChoices} value={whoCanPost} onChange={setWhoCanPost} />
              {community ? (
                <button type="button" role="switch" aria-checked={postApproval} className={'bn-gw-switch' + (postApproval ? ' is-on' : '')} onClick={() => setPostApproval((v) => !v)}>
                  <span className="bn-gw-switch__text"><strong>Valider les publications</strong><small>Les publications des membres attendent l’accord d’un administrateur avant d’apparaître.</small></span>
                  <span className="bn-gw-switch__track" aria-hidden="true"><span /></span>
                </button>
              ) : null}
            </>
          ) : step === 2 && community ? (
            <>
              <p className="bn-gw-lead">Les règles s’affichent aux nouveaux membres. Jusqu’à 10.</p>
              <ol className="bn-gw-rules">
                {rules.map((r, i) => (
                  <li key={r}><span className="bn-gw-rules__n">{i + 1}</span><span className="bn-gw-rules__t">{r}</span><button type="button" aria-label="Retirer la règle" onClick={() => setRules((l) => l.filter((x) => x !== r))}><Trash2 size={15} /></button></li>
                ))}
              </ol>
              <div className="bn-gw-add">
                <input className="bn-gw-input" value={rule} maxLength={300} placeholder="Écrire une règle…" onChange={(e) => setRule(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addRule(rule) } }} />
                <button type="button" className="bn-gw-round" aria-label="Ajouter la règle" disabled={!rule.trim() || rules.length >= 10} onClick={() => addRule(rule)}><Plus size={18} /></button>
              </div>
              <div className="bn-gw-chips">
                {RULE_IDEAS.filter((r) => !rules.includes(r)).map((r) => <button key={r} type="button" className="bn-gw-chip" onClick={() => addRule(r)}><Plus size={12} />{r}</button>)}
              </div>
            </>
          ) : step === 2 ? (
            <>
              <p className="bn-gw-lead">Ajoutez des membres maintenant ou plus tard, avec un lien d’invitation.</p>
              <label className="bn-gw-search"><Search size={16} /><input value={query} placeholder="Rechercher un membre…" onChange={(e) => setQuery(e.target.value)} /></label>
              {members.length ? (
                <div className="bn-gw-picked">
                  {members.map((p) => <button key={p.id} type="button" className="bn-gw-picked__item" onClick={() => setMembers((l) => l.filter((x) => x.id !== p.id))}><Avatar person={p} size={22} />{p.name}<X size={13} /></button>)}
                </div>
              ) : null}
              <div className="bn-gw-results">
                {term.length < 2 ? <p className="bn-gw-muted">Tapez au moins 2 caractères.</p> : people.loading ? <p className="bn-gw-muted">Recherche…</p> : !(people.data || []).length ? <p className="bn-gw-muted">Aucun membre trouvé.</p> : (people.data || []).map((a: ApiAuthor) => {
                  const p = toPerson(a, a.id)
                  const on = members.some((m) => m.id === p.id)
                  return (
                    <button key={p.id} type="button" className={'bn-gw-person' + (on ? ' is-on' : '')} onClick={() => setMembers((l) => on ? l.filter((x) => x.id !== p.id) : [...l, p])}>
                      <Avatar person={p} size={36} /><span><strong>{p.name}<VerifiedMark show={p.verified} /></strong><small>@{p.handle}</small></span>
                      <span className="bn-gw-person__tick" aria-hidden="true">{on ? <Check size={14} /> : null}</span>
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <dl className="bn-gw-recap">
              <div><dt>Nom</dt><dd>{name || '—'}</dd></div>
              {community ? <div><dt>Identifiant</dt><dd>{shownHandle ? `@${shownHandle}` : '—'}</dd></div> : null}
              {community ? <div><dt>Catégorie</dt><dd>{category || '—'}</dd></div> : null}
              <div><dt>Adhésion</dt><dd>{access}</dd></div>
              <div><dt>Qui peut écrire</dt><dd>{posting}</dd></div>
              {community ? <div><dt>Validation des publications</dt><dd>{postApproval ? 'Activée' : 'Désactivée'}</dd></div> : null}
              {community ? <div><dt>Règles</dt><dd>{rules.length || 'Aucune'}</dd></div> : <div><dt>Membres ajoutés</dt><dd>{members.length || 'Aucun pour l’instant'}</dd></div>}
            </dl>
          )}
        </div>

        <footer className="bn-gw__foot">
          <button type="button" className="bn-gw-btn" onClick={step ? () => setStep(step - 1) : onCancel}>{step ? <><ChevronLeft size={16} />Retour</> : 'Annuler'}</button>
          <span className="bn-gw__progress" aria-hidden="true"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></span>
          {step < steps.length - 1
            ? <button type="button" className="bn-gw-btn is-primary" onClick={next}>Continuer<ChevronRight size={16} /></button>
            : <button type="button" className="bn-gw-btn is-primary" disabled={Boolean(busy)} onClick={() => void create()}>{busy || (community ? 'Créer la communauté' : 'Créer le groupe')}</button>}
        </footer>
      </div>

      <aside className="bn-gw__preview" aria-label="Aperçu">
        <p className="bn-gw__preview-label">Aperçu</p>
        <div className="bn-gw-card">
          {community ? <div className="bn-gw-card__cover" style={cover ? { backgroundImage: `url(${cover.url})` } : undefined} /> : null}
          <div className={'bn-gw-card__id' + (community ? ' has-cover' : '')}>
            <Avatar person={previewPerson} size={64} />
            <strong>{name || (community ? 'Nom de la communauté' : 'Nom du groupe')}</strong>
            <small>{community ? <>{shownHandle ? `@${shownHandle}` : '@identifiant'}{category ? ` · ${category}` : ''}</> : <><Lock size={11} /> Groupe privé · {1 + members.length} membre{members.length ? 's' : ''}</>}</small>
            {description ? <p>{description}</p> : <p className="is-muted">La description apparaîtra ici.</p>}
          </div>
          <ul className="bn-gw-card__facts">
            <li><span>Adhésion</span><strong>{access}</strong></li>
            <li><span>Écriture</span><strong>{posting}</strong></li>
            {community && rules.length ? <li><span>Règles</span><strong>{rules.length}</strong></li> : null}
          </ul>
          {community ? <span className="bn-gw-card__cta">{joinPolicy === 'approval' ? 'Demander à rejoindre' : joinPolicy === 'invite' ? 'Sur invitation' : 'Rejoindre'}</span> : null}
        </div>
      </aside>
    </div>
    </div>
  )
}
