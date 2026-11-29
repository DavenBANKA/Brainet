import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, Cookie, X } from 'lucide-react'
import { Dialog } from '../../ui/Dialog'
import { acceptAll, dismissConsent, getConsent, globalPrivacyControl, rejectAll, saveConsent, subscribeConsent, type ConsentChoices, type ConsentRecord } from '../../lib/consent'
import { COOKIE_CATEGORIES, NO_ADS_NOTE } from '../../lib/cookieInventory'
import { toast } from '../../lib/store'
import './cookies.css'

const fmt = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Bandeau de premier passage + centre de préférences, montés une fois pour toute l’application. */
export function CookieConsentHost() {
  const { pathname } = useLocation()
  const [record, setRecord] = useState<ConsentRecord | null>(() => getConsent())
  const [center, setCenter] = useState(false)
  useEffect(() => subscribeConsent(setRecord), [])
  useEffect(() => {
    const open = () => setCenter(true)
    window.addEventListener('brainet:cookies', open)
    return () => window.removeEventListener('brainet:cookies', open)
  }, [])
  // Pages de recette visuelle : aucun bandeau (captures comparées au Figma).
  if (pathname.startsWith('/screen')) return null
  return (
    <>
      {!record && !center ? <CookieBanner onCustomize={() => setCenter(true)} /> : null}
      {center ? <CookieCenter record={record} onClose={() => setCenter(false)} /> : null}
    </>
  )
}

function CookieBanner({ onCustomize }: { onCustomize: () => void }) {
  return (
    <section className="bn-ck-banner" role="dialog" aria-modal="false" aria-labelledby="bn-ck-title" aria-describedby="bn-ck-text">
      <button type="button" className="bn-ck-banner__skip" onClick={() => dismissConsent()}>Continuer sans accepter <X size={14} aria-hidden="true" /></button>
      <div className="bn-ck-banner__head">
        <span className="bn-ck-banner__icon" aria-hidden="true"><Cookie size={20} /></span>
        <h2 id="bn-ck-title">Votre vie privée, vos choix</h2>
      </div>
      <p id="bn-ck-text">
        Brainet utilise des cookies et un stockage local indispensables pour vous connecter et sécuriser votre compte. Avec votre accord, nous retenons aussi vos préférences (thème, langue…) et mesurons l’audience de façon anonyme, sans cookie.
        {' '}Aucun cookie publicitaire. Vous pouvez changer d’avis à tout moment depuis « Gérer les cookies ».
        {' '}<Link to="/cookies">Politique de cookies</Link>
      </p>
      <div className="bn-ck-banner__actions">
        <button type="button" className="bn-ck-btn" onClick={() => rejectAll()}>Tout refuser</button>
        <button type="button" className="bn-ck-btn" onClick={onCustomize}>Personnaliser</button>
        <button type="button" className="bn-ck-btn" onClick={() => acceptAll()}>Tout accepter</button>
      </div>
    </section>
  )
}

function CookieCenter({ record, onClose }: { record: ConsentRecord | null; onClose: () => void }) {
  const gpc = globalPrivacyControl()
  const [choices, setChoices] = useState<ConsentChoices>(() => record?.choices || { necessary: true, preferences: false, analytics: false })
  const [open, setOpen] = useState<string | null>(null)
  const done = (r: ConsentRecord) => { toast(r.choices.preferences || r.choices.analytics ? 'Vos choix ont été enregistrés' : 'Seuls les cookies nécessaires sont utilisés'); onClose() }
  return (
    <Dialog label="Gérer les cookies" width={640} onClose={onClose} className="bn-ck-center">
      <header className="bn-ck-center__head">
        <h2>Gérer les cookies</h2>
        <button type="button" className="bn-ck-center__close" aria-label="Fermer" onClick={onClose}><X size={20} /></button>
      </header>
      <div className="bn-ck-center__body">
        <p className="bn-ck-center__lead">Choisissez ce que Brainet peut conserver sur cet appareil. Vos choix s’appliquent immédiatement et sont valables 6 mois.</p>
        {gpc ? <p className="bn-ck-note">Votre navigateur envoie le signal « Global Privacy Control » : la mesure d’audience reste désactivée par défaut.</p> : null}
        {COOKIE_CATEGORIES.map((cat) => {
          const on = cat.required ? true : choices[cat.id]
          const expanded = open === cat.id
          return (
            <section key={cat.id} className="bn-ck-cat">
              <div className="bn-ck-cat__row">
                <button type="button" className="bn-ck-cat__title" aria-expanded={expanded} aria-controls={`bn-ck-${cat.id}`} onClick={() => setOpen(expanded ? null : cat.id)}>
                  <ChevronDown size={18} className={expanded ? 'is-open' : ''} aria-hidden="true" />
                  <span>{cat.title}</span>
                  <small>{cat.items.length ? `${cat.items.length} élément${cat.items.length > 1 ? 's' : ''}` : 'Aucun'}</small>
                </button>
                {cat.required ? <span className="bn-ck-cat__always">Toujours actifs</span> : (
                  <label className="bn-ck-switch">
                    <input type="checkbox" role="switch" checked={on} disabled={!cat.items.length} aria-label={`${cat.title} : ${on ? 'acceptés' : 'refusés'}`} onChange={(e) => setChoices((c) => ({ ...c, [cat.id]: e.target.checked }))} />
                    <span aria-hidden="true" />
                  </label>
                )}
              </div>
              <p className="bn-ck-cat__summary">{cat.summary}</p>
              {expanded ? (
                <div id={`bn-ck-${cat.id}`} className="bn-ck-items">
                  {cat.items.length ? cat.items.map((it) => (
                    <dl key={it.name} className="bn-ck-item">
                      <div><dt>Nom</dt><dd><code>{it.name}</code></dd></div>
                      <div><dt>Fournisseur</dt><dd>{it.provider}</dd></div>
                      <div><dt>Type</dt><dd>{it.kind}</dd></div>
                      <div><dt>Finalité</dt><dd>{it.purpose}</dd></div>
                      <div><dt>Durée</dt><dd>{it.duration}</dd></div>
                    </dl>
                  )) : <p className="bn-ck-note">{cat.emptyNote}</p>}
                </div>
              ) : null}
            </section>
          )
        })}
        <p className="bn-ck-note">{NO_ADS_NOTE}</p>
        {record ? <p className="bn-ck-proof">Choix enregistré le {fmt(record.decidedAt)} · valable jusqu’au {new Date(record.expiresAt).toLocaleDateString('fr-FR')} · identifiant <code>{record.id.slice(0, 8)}</code></p> : null}
        <p className="bn-ck-proof"><Link to="/cookies" onClick={onClose}>Lire la politique de cookies complète</Link></p>
      </div>
      <footer className="bn-ck-center__foot">
        <button type="button" className="bn-ck-btn" onClick={() => done(rejectAll())}>Tout refuser</button>
        <button type="button" className="bn-ck-btn" onClick={() => done(saveConsent(choices, 'custom'))}>Enregistrer mes choix</button>
        <button type="button" className="bn-ck-btn is-primary" onClick={() => done(acceptAll())}>Tout accepter</button>
      </footer>
    </Dialog>
  )
}
