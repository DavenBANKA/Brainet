import { CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Btn, SettingRow, VerifiedBadge } from '../../features/profile/ProfileParts'
import '../../features/account/account.css'
import { clearSession } from '../../lib/api'
import { toast } from '../../lib/store'
import { SettingsShell } from '../settings/Settings'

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

function AccountId() {
  return (
    <div className="bn-pro-account">
      <img src="/media/profile/camille-48.png" alt="" width={48} height={48} />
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
        <CircleHelp size={24} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
        <h2 id="acc-logout-title" className="bn-acc-card__title">Se déconnecter ?</h2>
        <p className="bn-acc-card__text">Vous devrez vous reconnecter pour accéder à votre compte.</p>
        <p className="bn-acc-card__note">Certains brouillons enregistrés uniquement sur cet appareil pourraient ne pas être disponibles ailleurs.</p>
        <div className="bn-set-actions">
          <Btn width={120} onClick={() => navigate('/settings')}>Annuler</Btn>
          <Btn
            primary
            width={141}
            onClick={() => {
              clearSession()
              navigate('/login')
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
function BeforeDelete() {
  const navigate = useNavigate()
  const [ok, setOk] = useState(false)
  return (
    <div className="bn-acc-before">
      <div className="bn-acc-intro">
      <h2 className="bn-acc-h">Prenez le temps de vérifier</h2>
      <div className="bn-acc-paras">
        <p>Votre profil deviendra inaccessible. Vos contenus seront traités selon la politique officielle.</p>
        <p>Vous perdrez votre accès aux groupes et aux communautés. Vos remises inutilisées seront perdues.</p>
        <p>Vérifiez votre badge et son renouvellement avant de continuer. Certaines données peuvent être conservées selon les obligations officielles.</p>
      </div>
      <div className="bn-acc-delays">
        <p>Suppression : [DÉLAI OFFICIEL DE SUPPRESSION]</p>
        <p>Rétractation : [DÉLAI OFFICIEL DE RÉTRACTATION]</p>
      </div>
      </div>
      <div className="bn-acc-links">
        <SettingRow label="Vérifier mon badge" to="/settings/badge" />
        <SettingRow label="Contacter l’assistance" to="/help/assistance" />
      </div>
      <label className="bn-acc-check">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span className="bn-acc-check__box" aria-hidden="true" />
        Je comprends les conséquences de la suppression de mon compte.
      </label>
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => navigate('/settings')}>Retour</Btn>
        <Btn primary width={254} disabled={!ok} onClick={() => navigate('/settings/compte/suppression')}>Continuer vers la suppression</Btn>
      </div>
    </div>
  )
}

/** W-125 — Réauthentification puis confirmation finale. */
function Delete() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [verified, setVerified] = useState(false)
  if (verified)
    return (
      <>
        <AccountId />
        <section className="bn-acc-card" role="alertdialog" aria-labelledby="acc-del-title">
          <h2 id="acc-del-title" className="bn-acc-card__title">Supprimer définitivement votre compte ?</h2>
          <p className="bn-acc-card__text">Identité vérifiée. Cette action ne peut pas être annulée après le délai de rétractation.</p>
          <div className="bn-set-actions">
            <Btn width={120} onClick={() => navigate('/settings')}>Annuler</Btn>
            <Btn
              danger
              width={220}
              onClick={() => {
                toast('Demande de suppression envoyée')
                clearSession()
                navigate('/login')
              }}
            >
              Supprimer mon compte
            </Btn>
          </div>
        </section>
      </>
    )
  return (
    <>
      <AccountId />
      <div className="bn-acc-verify">
        <h2 className="bn-acc-h">Vérifiez votre identité</h2>
        <p className="bn-acc-lead">Pour continuer, confirmez votre identité avec votre méthode de connexion.</p>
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
              if (password.length < 6) return toast('Saisissez votre mot de passe actuel')
              setVerified(true)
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

/** Gestion du compte (W-123 → W-125). */
export function Account({ view }: { view: AccountView }) {
  return (
    <SettingsShell category="Gestion du compte" title={titles[view]} aside={asides[view]}>
      {view === 'logout' ? <Logout /> : view === 'before-delete' ? <BeforeDelete /> : <Delete />}
    </SettingsShell>
  )
}
