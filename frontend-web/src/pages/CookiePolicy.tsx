import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { CONSENT_DAYS, getConsent, openCookieSettings, subscribeConsent, type ConsentRecord } from '../lib/consent'
import { COOKIE_CATEGORIES, INVENTORY_UPDATED, NO_ADS_NOTE } from '../lib/cookieInventory'
import { authToken } from '../lib/api'
import { logoOfficiel } from '../lib/brandAssets'
import '../features/cookies/cookies.css'
import './cookie-policy.css'

const STATE: Record<string, string> = { true: 'Acceptés', false: 'Refusés' }

/** Politique de cookies : page publique, lisible sans compte. */
export function CookiePolicyPage() {
  const navigate = useNavigate()
  const [record, setRecord] = useState<ConsentRecord | null>(() => getConsent())
  useEffect(() => subscribeConsent(setRecord), [])
  useEffect(() => { document.title = 'Politique de cookies · Yann' }, [])
  return (
    <main className="bn-cp">
      <header className="bn-cp__top">
        <button type="button" className="bn-cp__back" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(authToken() ? '/home' : '/'))}><ArrowLeft size={18} aria-hidden="true" /> Retour</button>
        <img src={logoOfficiel} alt="Yann" width={48} height={36} className="bn-logo-static" />
      </header>
      <article className="bn-cp__doc">
        <p className="bn-cp__kicker">Mise à jour le {INVENTORY_UPDATED}</p>
        <h1>Politique de cookies</h1>
        <p className="bn-cp__lead">Cette page explique, en clair, ce que Yann enregistre sur votre appareil, pourquoi, pour combien de temps, et comment vous gardez la main.</p>

        <section className="bn-cp__status" aria-label="Vos choix actuels">
          <div>
            <h2>Vos choix actuels</h2>
            {record ? (
              <ul>
                {COOKIE_CATEGORIES.map((c) => <li key={c.id}><span>{c.title}</span><b className={record.choices[c.id] ? 'is-on' : ''}>{c.required ? 'Toujours actifs' : STATE[String(record.choices[c.id])]}</b></li>)}
              </ul>
            ) : <p>Vous n’avez pas encore fait de choix : seuls les éléments strictement nécessaires sont utilisés.</p>}
            {record ? <small>Enregistré le {new Date(record.decidedAt).toLocaleDateString('fr-FR')} · identifiant de consentement <code>{record.id}</code></small> : null}
          </div>
          <button type="button" className="bn-ck-btn is-primary" onClick={openCookieSettings}>Gérer les cookies</button>
        </section>

        <h2>1. Qu’est-ce qu’un cookie ?</h2>
        <p>Un cookie est un petit fichier déposé par un site dans votre navigateur. Le « stockage local », le « stockage de session » et les bases locales (IndexedDB) jouent un rôle proche : ils gardent des informations sur votre appareil. Dans cette page, nous appelons tout cela des « traceurs », comme le fait la loi.</p>

        <h2>2. Ce que nous utilisons</h2>
        <p>La liste ci-dessous est complète et tenue à jour. Rien d’autre n’est déposé par Yann.</p>
        {COOKIE_CATEGORIES.map((cat) => (
          <section key={cat.id} className="bn-cp__cat">
            <h3>{cat.title} {cat.required ? <span className="bn-cp__tag">Sans consentement</span> : <span className="bn-cp__tag">Avec votre accord</span>}</h3>
            <p>{cat.summary}</p>
            {cat.items.length ? (
              <div className="bn-cp__table" role="region" aria-label={`Traceurs : ${cat.title}`} tabIndex={0}>
                <table>
                  <thead><tr><th>Nom</th><th>Fournisseur</th><th>Type</th><th>Finalité</th><th>Durée</th></tr></thead>
                  <tbody>{cat.items.map((it) => <tr key={it.name}><td><code>{it.name}</code></td><td>{it.provider}</td><td>{it.kind}</td><td>{it.purpose}</td><td>{it.duration}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <p className="bn-ck-note">{cat.emptyNote}</p>}
          </section>
        ))}
        <p className="bn-ck-note">{NO_ADS_NOTE}</p>

        <h2>3. Services tiers</h2>
        <ul>
          <li><b>Cloudflare Turnstile</b> (Cloudflare, Inc.) protège la connexion et l’inscription contre les robots. Il intervient seulement sur ces pages, le temps de la vérification. Il est strictement nécessaire à la sécurité du service.</li>
          <li><b>Google Firebase Authentication</b> (Google) n’est utilisé que si vous choisissez « Continuer avec Google ». Il garde alors la connexion à votre compte Google sur cet appareil.</li>
          <li><b>Cloudflare R2</b> sert les photos et les vidéos publiées. Il ne dépose aucun cookie.</li>
          <li><b>Cloudflare Web Analytics</b> (Cloudflare, Inc.) ne se charge <b>que si vous acceptez la mesure d’audience</b>. Il compte les pages vues et mesure la vitesse d’affichage, de façon agrégée. Il ne dépose aucun cookie et ne crée pas d’empreinte de votre navigateur.</li>
        </ul>
        <p>Ces prestataires peuvent traiter des données hors de l’Union européenne. Ils sont encadrés par des clauses contractuelles types de la Commission européenne ou par le cadre de protection des données UE–États-Unis.</p>

        <h2>4. Votre consentement</h2>
        <ul>
          <li>À votre première visite, un bandeau vous laisse <b>tout accepter</b>, <b>tout refuser</b> ou <b>personnaliser</b>, avec la même facilité. « Continuer sans accepter » vaut refus.</li>
          <li>Tant que vous n’avez pas choisi, seuls les traceurs strictement nécessaires sont utilisés.</li>
          <li>Si vous refusez les préférences, Yann fonctionne normalement. Vos réglages (thème, langue…) sont simplement oubliés à la fermeture de l’onglet.</li>
          <li>Votre choix est conservé {Math.round(CONSENT_DAYS / 30)} mois, puis nous vous le redemandons. Nous le redemandons aussi si la liste des traceurs soumis à votre accord change.</li>
          <li>Retirer votre accord est aussi simple que de le donner. Utilisez le bouton « Gérer les cookies » de cette page, ou le lien du même nom dans Paramètres › Confidentialité et en bas des pages. Les traceurs concernés sont effacés aussitôt.</li>
          <li>Le signal « Global Privacy Control » de votre navigateur est respecté.</li>
        </ul>

        <h2>5. Preuve de votre choix</h2>
        <p>Pour pouvoir prouver votre consentement, nous enregistrons sur nos serveurs :</p>
        <ul>
          <li>un identifiant aléatoire (sans lien avec votre identité tant que vous n’êtes pas connecté) ;</li>
          <li>vos choix par catégorie, la date, la version de cette politique et la page où vous avez choisi ;</li>
          <li>une empreinte irréversible de votre adresse IP et de votre navigateur.</li>
        </ul>
        <p>Ces preuves sont conservées 13 mois au plus.</p>

        <h2>6. Gérer les cookies depuis votre navigateur</h2>
        <p>Vous pouvez aussi effacer ou bloquer les traceurs dans les réglages de votre navigateur (Chrome, Safari, Firefox, Edge…). Bloquer les traceurs strictement nécessaires empêche la connexion à Yann.</p>

        <h2>7. Vos droits</h2>
        <p>Vous disposez d’un droit d’accès, de rectification, d’effacement, d’opposition et de portabilité sur vos données. Pour les exercer, écrivez-nous depuis le Centre d’aide (Aide › Assistance). Vous pouvez aussi adresser une réclamation à l’autorité de protection des données de votre pays (en France, la CNIL : cnil.fr).</p>
        <p>Voir aussi : <Link to="/faq">Foire aux questions (FAQ)</Link> · <Link to={authToken() ? '/help/confidentialite' : '/terms'}>Politique de confidentialité</Link> · <Link to={authToken() ? '/help/conditions' : '/terms'}>Conditions d’utilisation</Link></p>
      </article>
    </main>
  )
}
