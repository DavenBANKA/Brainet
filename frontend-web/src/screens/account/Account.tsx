import { locale } from '../../lib/i18n'
import { CircleCheck, CircleHelp, CircleX, LoaderCircle, Square, SquareCheck, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { logout } from '../../lib/brainet'
import { useMe } from '../../lib/session'
import { Avatar } from '../../ui/Avatar'
import { BackButton, Btn, SettingRow, Title, VerifiedBadge } from '../../features/profile/ProfileParts'
import '../../features/account/account.css'
import { clearSession } from '../../lib/api'
import { toast } from '../../lib/store'
import { SettingsShell } from '../settings/Settings'
import { figStates } from '../../data/figStates'
import { FigStateBlock } from '../../features/states/FigState'

export type AccountView = 'logout' | 'before-delete' | 'delete'

const titles: Record<AccountView, string> = {
  logout: 'Déconnexion',
  'before-delete': 'Avant de supprimer votre compte',
  delete: 'Suppression du compte',
}

const asides: Record<AccountView, string> = {
  logout: 'Vous pourrez vous reconnecter avec votre méthode habituelle. La déconnexion ne supprime pas votre compte.',
  'before-delete': 'La suppression est une démarche sensible. Vous devrez vérifier votre identité, puis confirmer explicitement votre demande.',
  delete: 'Le compte reste connecté tant que la demande n’est pas confirmée par Brainet. Aucun succès n’est affiché sans confirmation du service.',
}

const isPreview = () => window.location.pathname.startsWith('/screen')
const longFr = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '—')
type Deletion = { pending: boolean; scheduledFor?: string | null; graceDays?: number }

function AccountId() {
  const { person } = useMe()
  if (!isPreview())
    return (
      <div className="bn-pro-account">
        <Avatar person={person} size={48} />
        <div>
          <p className="bn-pro-account__name">{person.name}{person.verified ? <span className="bn-pro-id__badge"><VerifiedBadge /></span> : null}</p>
          <p className="bn-pro-account__handle">@{person.handle}</p>
        </div>
      </div>
    )
  return (
    <div className="bn-pro-account">
      <img src="/media/profile/camille-48.webp" alt="" width={48} height={48} />
      <div>
        <p className="bn-pro-account__name">Camille Laurent<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
        <p className="bn-pro-account__handle">@camille.l</p>
      </div>
    </div>
  )
}

/** W-123 — Déconnexion : carte de confirmation. */
function Logout() {
  const navigate = useNavigate()
  return (
    <>
      <AccountId />
      <section className="bn-acc-card" role="alertdialog" aria-labelledby="acc-logout-title">
        <CircleHelp size={28} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
        <h2 id="acc-logout-title" className="bn-acc-card__title">Se déconnecter ?</h2>
        <p className="bn-acc-card__text">Vous devrez vous reconnecter pour accéder à votre compte.</p>
        <p className="bn-acc-card__note">Certains brouillons enregistrés uniquement sur cet appareil pourraient ne pas être disponibles ailleurs.</p>
        <div className="bn-set-actions">
          <Btn width={120} onClick={() => navigate('/settings')}>Annuler</Btn>
          <Btn
            primary
            width={141}
            onClick={async () => {
              if (!isPreview()) await logout()
              clearSession()
              navigate('/login', { replace: true })
            }}
          >
            Se déconnecter
          </Btn>
        </div>
      </section>
    </>
  )
}

/** W-124 — Avant de supprimer : conséquences, liens utiles, case de compréhension. */
function BeforeDelete({ accepted = false, dim }: { accepted?: boolean; dim?: boolean }) {
  const navigate = useNavigate()
  const [ok, setOk] = useState(accepted)
  return (
    <div className={'bn-acc-before' + (dim ? ' is-state' : '')}>
      <div className="bn-acc-intro">
      <h2 className="bn-acc-h">Prenez le temps de vérifier</h2>
      <div className="bn-acc-paras">
        <p>Votre profil deviendra inaccessible. Vos contenus seront traités selon la politique officielle.</p>
        <p>Vous perdrez votre accès aux groupes et aux communautés. Vos remises inutilisées seront perdues.</p>
        <p>Vérifiez votre badge et son renouvellement avant de continuer. Certaines données peuvent être conservées selon les obligations officielles.</p>
      </div>
      <div className="bn-acc-delays">
        <p>Suppression : {isPreview() ? '[DÉLAI OFFICIEL DE SUPPRESSION]' : '30 jours après la demande'}</p>
        <p>Rétractation : {isPreview() ? '[DÉLAI OFFICIEL DE RÉTRACTATION]' : 'possible pendant ces 30 jours, depuis Paramètres › Supprimer le compte'}</p>
      </div>
      </div>
      <div className="bn-acc-links">
        <SettingRow label="Vérifier mon badge" to="/settings/badge" />
        <SettingRow label="Contacter l’assistance" to="/help/assistance" />
      </div>
      <label className="bn-acc-check">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        {ok ? <SquareCheck size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" /> : <Square size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />}
        Je comprends les conséquences de la suppression de mon compte.
      </label>
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => navigate('/settings')}>Retour</Btn>
        <Btn primary width={254} disabled={!ok} onClick={() => navigate('/settings/compte/suppression')}>Continuer vers la suppression</Btn>
      </div>
    </div>
  )
}

export type DeleteStep = 'verify' | 'confirm' | 'typed' | 'processing' | 'done' | 'failed'

/** Étape métier B — confirmation explicite (saisie exacte de SUPPRIMER). */
function ConfirmDelete({ initial = '', onCancel, onConfirm, effect }: { initial?: string; onCancel: () => void; onConfirm: () => void; effect?: string }) {
  const [text, setText] = useState(initial)
  const ok = text === 'SUPPRIMER'
  return (
    <section className="bn-acc-dialog" role="alertdialog" aria-labelledby="acc-final-title">
      <TriangleAlert size={28} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      <h2 id="acc-final-title" className="bn-acc-dialog__title">Supprimer définitivement le compte ?</h2>
      <p className="bn-acc-card__text">Votre profil deviendra inaccessible et votre compte sera traité selon la politique officielle.</p>
      <AccountId />
      <p className="bn-acc-card__note">Identité vérifiée · réauthentification confirmée</p>
      <label className="bn-pro-field bn-acc-confirm-field">
        <span className="bn-pro-field__label">Saisissez exactement SUPPRIMER</span>
        <input className="bn-pro-field__input" placeholder="Saisir SUPPRIMER" value={text} onChange={(e) => setText(e.target.value)} aria-describedby="acc-final-help" />
        <span id="acc-final-help" className="bn-pro-field__help">{ok ? 'Texte exact confirmé.' : 'L’action reste désactivée tant que le texte exact n’est pas saisi.'}</span>
      </label>
      <p className="bn-acc-card__note">Date d’effet : {effect ?? '[DATE_OFFICIELLE]'}</p>
      <div className="bn-set-actions">
        <Btn width={120} onClick={onCancel}>Annuler</Btn>
        <button type="button" className="bn-acc-danger" disabled={!ok} onClick={onConfirm}>
          Supprimer définitivement mon compte
        </button>
      </div>
    </section>
  )
}

/** « État de parcours » (étapes C, D, E) : icône 40, titre 28, texte. */
function PathStep({ icon: G, title, text }: { icon: typeof CircleCheck; title: string; text: string }) {
  return (
    <section className="bn-acc-path" role="status">
      <G size={40} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      <h2 className="bn-acc-path__title">{title}</h2>
      <p className="bn-acc-card__text">{text}</p>
    </section>
  )
}

/** W-125 — Réauthentification puis confirmation finale, traitement, résultat. */
function Delete({ step: initialStep = 'verify' }: { step?: DeleteStep }) {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [step, setStep] = useState<DeleteStep>(initialStep)
  const [info, setInfo] = useState<Deletion | null>(null)
  const [error, setError] = useState('')
  const live = !isPreview()
  useEffect(() => {
    if (!live) return
    api<Deletion>('/me/account/deletion').then((d) => { setInfo(d); if (d.pending) setStep('done') }).catch(() => undefined)
  }, [live])
  const effect = live ? longFr(new Date(Date.now() + (info?.graceDays ?? 30) * 864e5).toISOString()) : undefined
  const submit = async () => {
    if (!live) {
      setStep('processing')
      window.setTimeout(() => { setStep('done'); toast('Demande de suppression enregistrée') }, 1500)
      return
    }
    setStep('processing')
    try {
      const d = await api<Deletion>('/me/account/deletion', { method: 'POST', body: JSON.stringify({ confirmation: 'SUPPRIMER', password }) })
      setInfo(d)
      setStep('done')
      toast('Demande de suppression enregistrée')
    } catch (e) {
      setError(e instanceof Error ? e.message : '')
      setStep('failed')
    }
  }
  const cancelDeletion = async () => {
    if (!live) return (toast('Demande de suppression annulée'), navigate('/settings'))
    try { await api('/me/account/deletion', { method: 'DELETE' }); toast('Demande de suppression annulée'); navigate('/settings') }
    catch (e) { toast(e instanceof Error ? e.message : 'Annulation impossible') }
  }
  if (step === 'confirm' || step === 'typed')
    return (
      <ConfirmDelete
        initial={step === 'typed' ? 'SUPPRIMER' : ''}
        onCancel={() => navigate('/settings')}
        effect={effect}
        onConfirm={() => void submit()}
      />
    )
  if (step === 'processing')
    return (
      <>
        <PathStep icon={LoaderCircle} title="Suppression du compte en cours" text="Votre demande est en cours de traitement. Ne soumettez pas de nouvelle demande." />
        <div className="bn-set-actions">
          <Btn primary width={186} disabled>Suppression en cours</Btn>
        </div>
      </>
    )
  if (step === 'done')
    return (
      <>
        <PathStep icon={CircleCheck} title="Votre demande a été enregistrée" text="La confirmation du service a été reçue." />
        <p className="bn-acc-lead">Date d’effet : {live ? longFr(info?.scheduledFor) : '[DATE_OFFICIELLE]'}</p>
        <p className="bn-acc-card__text">Rétractation : {live ? 'vous pouvez annuler jusqu’à cette date.' : '[DÉLAI OFFICIEL DE RÉTRACTATION]'}</p>
        <SettingRow label={live ? 'Annuler la demande de suppression' : '[ANNULATION_SI_AUTORISÉE_OFFICIELLEMENT]'} onClick={() => void cancelDeletion()} />
        <SettingRow label="Assistance" to="/help/assistance" />
      </>
    )
  if (step === 'failed')
    return (
      <>
        <PathStep icon={CircleX} title="Le compte n’a pas pu être supprimé" text={error || 'La demande n’a pas été confirmée. Votre compte n’est pas supprimé et votre session est conservée.'} />
        <div className="bn-set-actions">
          <Btn width={120} to="/help/assistance">Assistance</Btn>
          <Btn primary width={120} onClick={() => setStep('confirm')}>Réessayer</Btn>
        </div>
        <SettingRow label="Retour aux paramètres" to="/settings" />
      </>
    )
  return (
    <>
      <AccountId />
      <div className="bn-acc-verify">
        <h2 className="bn-acc-h">Vérifiez votre identité</h2>
        <p className="bn-acc-lead">Pour continuer, confirmez votre identité avec votre mot de passe{live ? ' (laissez vide si vous vous connectez avec Google)' : ''}.</p>
        <label className="bn-pro-field">
          <span className="bn-pro-field__label">Mot de passe</span>
          <input className="bn-pro-field__input" type={show ? 'text' : 'password'} placeholder="••••••••••••" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          <button type="button" className="bn-pro-field__help bn-acc-toggle" onClick={() => setShow((s) => !s)}>Afficher / masquer</button>
        </label>
        <div className="bn-set-actions">
          <Btn width={120} onClick={() => navigate('/settings/compte')}>Annuler</Btn>
          <Btn
            primary
            width={194}
            onClick={() => {
              if (password.length < 6 && !live) return toast('Saisissez votre mot de passe actuel')
              setStep('confirm')
            }}
          >
            Vérifier mon identité
          </Btn>
        </div>
        <p className="bn-pro-note">La confirmation finale intervient à l’étape suivante. Cette vérification ne supprime pas votre compte.</p>
      </div>
    </>
  )
}

/** Étape du parcours de suppression montrée par chaque variante G de W-125. */
const deleteSteps: Record<string, DeleteStep> = {
  '125b-confirmation-finale': 'confirm',
  '125b-supprimer-saisi': 'typed',
  '125c-traitement': 'processing',
  '125d-demande-enregistree': 'done',
  '125e-echec': 'failed',
}

/** Gestion du compte (W-123 → W-125). */
const accountScreen: Record<AccountView, number> = { logout: 123, 'before-delete': 124, delete: 125 }

export function Account({ view, state }: { view: AccountView; state?: string }) {
  const fs = state ? figStates[accountScreen[view]]?.[state] : undefined
  /** W-123G04 : après déconnexion, page seule (sans navigation ni colonne d’aide). */
  if (fs && state === 'succes-vers-connexion')
    return (
      <div className="bn-acc-out">
        <header className="bn-pro__header">
          <BackButton />
          <Title>{titles[view]}</Title>
        </header>
        <FigStateBlock s={fs} slug={state} />
      </div>
    )
  return (
    <SettingsShell category="Gestion du compte" title={titles[view]} aside={asides[view]}>
      {fs && state ? <FigStateBlock s={fs} slug={state} /> : null}
      {fs?.only ? null : view === 'logout' ? <Logout /> : view === 'before-delete' ? <BeforeDelete accepted={state === 'accepte'} dim={state === 'non-accepte'} /> : <Delete step={state ? deleteSteps[state] : undefined} />}
    </SettingsShell>
  )
}
