import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Btn, Field, SettingRow, Tabs, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import '../../features/settings/settings.css'
import '../../features/help/help.css'
import { AppLayout } from '../../layout/AppLayout'
import { toast, useFlag } from '../../lib/store'
import { api } from '../../lib/api'
import { uploadFile } from '../../lib/yann'
import { figStates } from '../../data/figStates'
import { FigStateBlock } from '../../features/states/FigState'

export type HelpView = 'home' | 'feedback' | 'assist' | 'about' | 'terms' | 'privacy' | 'licences'

const titles: Record<HelpView, string> = {
  home: 'Centre d’aide',
  feedback: 'Envoyer un feedback',
  assist: 'Contacter l’assistance',
  about: 'À propos de Yann',
  terms: 'Conditions d’utilisation',
  privacy: 'Politique de confidentialité',
  licences: 'Licences',
}

const asides: Record<HelpView, string> = {
  home: 'Besoin d’une réponse adaptée à votre situation ? Contactez l’assistance. Les explications proposées sont à valider avant publication.',
  feedback: 'Votre retour aide à améliorer Yann. Pour un problème de compte ou de paiement, utilisez l’assistance.',
  assist: 'Après l’envoi, la référence de votre demande et le canal de réponse confirmés seront affichés. Aucun délai de réponse n’est promis.',
  about: 'Les informations de version et le site officiel sont renseignés depuis les données officielles.',
  terms: 'Document officiel. Aucun texte juridique de remplacement n’est proposé dans cette maquette.',
  privacy: 'Les rubriques indiquent la structure à compléter avec la politique officielle, sans inventer de paragraphes juridiques.',
  licences: 'Yann est édité par Horyzons. Les composants open source restent régis par leurs propres licences.',
}

/** Catégories du Centre d’aide (W-117) et rubrique de l’application où se trouve la réponse. */
const categories: [string, string][] = [
  ['Premiers pas', '/home'],
  ['Profil et confidentialité', '/settings/confidentialite'],
  ['Publications et Combinés', '/creer'],
  ['Messages, groupes et communautés', '/messages'],
  ['Parrainage', '/settings/parrainage'],
  ['Badge et paiement', '/settings/badge'],
  ['Sécurité', '/settings/securite'],
  ['Signalements', '/help/assistance'],
]

const articles = [
  {
    q: 'Quand un filleul est-il validé ?',
    a: 'Votre proche utilise votre code ou votre lien, vérifie son e-mail et complète son profil. Sa validation vous donne une remise de 10 % sur le badge.',
  },
]

function HelpHome() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const needle = q.trim().toLocaleLowerCase('fr')
  const isScreenPreview = window.location.pathname.startsWith('/screen')
  const cats = categories.filter(([c]) => !needle || c.toLocaleLowerCase('fr').includes(needle))
  const arts = articles.filter((a) => !needle || `${a.q} ${a.a}`.toLocaleLowerCase('fr').includes(needle))
  return (
    <>
      <h2 className="bn-help-h">Comment pouvons-nous vous aider ?</h2>
      <Field label="Rechercher dans l’aide" value="Une question, un sujet…" placeholder onChange={setQ} />
      {!isScreenPreview && !needle ? (
        <section className="bn-help-group">
          <h2 className="bn-set-group__title">Foire aux questions</h2>
          <SettingRow label="Consulter la FAQ complète (Version 2.0)" to="/faq" />
        </section>
      ) : null}
      <section className="bn-help-group">
        <h2 className="bn-set-group__title">Parcourir les catégories</h2>
        {cats.map(([c, to]) => (
          <SettingRow key={c} label={c} onClick={() => navigate(to)} />
        ))}
        {needle && !cats.length && !arts.length ? (
          <p className="bn-pro-note">
            Aucun résultat pour « {q.trim()} ». <button type="button" className="bn-help-link" onClick={() => navigate('/help/assistance')}>Contacter l’assistance</button>
          </p>
        ) : null}
      </section>
      {arts.length ? (
        <section className="bn-help-group">
          <h2 className="bn-set-group__title">Articles d’aide</h2>
          {arts.map((a) => (
            <div key={a.q}>
              <SettingRow label={a.q} onClick={() => setOpen((o) => (o === a.q ? null : a.q))} />
              {open === a.q ? <p className="bn-help-answer">{a.a}</p> : null}
            </div>
          ))}
        </section>
      ) : null}
    </>
  )
}

/** Formulaire commun Feedback (W-118) / Assistance (W-119). */
function RequestForm({ kind, filled }: { kind: 'feedback' | 'assist'; filled?: boolean }) {
  const navigate = useNavigate()
  const feedback = kind === 'feedback'
  const types = feedback ? ['Idée', 'Problème', 'Expérience générale', 'Autre'] : ['Compte', 'Sécurité', 'Publication', 'Messagerie', 'Parrainage', 'Badge et paiement', 'Signalement', 'Autre']
  const [type, setType] = useState(0)
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<string[]>([])
  const [picked, setPicked] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [payRef, setPayRef] = useState('')
  const [tech, , setTech] = useFlag('feedback-infos-techniques', false)
  const [formKey, setFormKey] = useState(0)
  const pick = (accept?: string) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    if (accept) input.accept = accept
    input.onchange = () => {
      const list = Array.from(input.files ?? [])
      const names = list.map((f) => f.name)
      if (names.length) {
        setFiles((l) => [...l, ...names])
        setPicked((l) => [...l, ...list])
        toast(names.length > 1 ? `${names.length} fichiers ajoutés` : `« ${names[0]} » ajouté`)
      }
    }
    input.click()
  }
  const send = async () => {
    if (!subject.trim() || !text.trim()) return toast('Renseignez le sujet et la description')
    if (window.location.pathname.startsWith('/screen')) {
      const ref = `BRN-${Date.now().toString(36).toUpperCase().slice(-6)}`
      toast(feedback ? 'Merci ! Votre feedback a été envoyé.' : `Demande envoyée · référence ${ref}`)
    } else {
      setBusy(true)
      try {
        const links: string[] = []
        for (const f of picked) links.push((await uploadFile(f, 'media')).url)
        const extra = [
          links.length ? `Pièces jointes :\n${links.join('\n')}` : '',
          !feedback && payRef.trim() ? `Référence de paiement : ${payRef.trim()}` : '',
          feedback && tech ? `Informations techniques : ${navigator.userAgent} · ${window.innerWidth}×${window.innerHeight} · ${window.location.href}` : '',
        ].filter(Boolean).join('\n\n')
        const body = `${text.trim()}${extra ? `\n\n${extra}` : ''}`
        if (feedback) {
          await api('/feedbacks', { method: 'POST', body: JSON.stringify({ content: `[${types[type]}] ${subject.trim()}\n\n${body}` }) })
          toast('Merci ! Votre feedback a été envoyé.')
        } else {
          const t = await api<{ id: string }>('/member/support/tickets', { method: 'POST', body: JSON.stringify({ subject: subject.trim(), body, category: types[type] }) })
          toast(`Demande envoyée · référence ${String(t.id).slice(0, 8).toUpperCase()}`)
        }
      } catch (e) {
        setBusy(false)
        return toast(e instanceof Error ? e.message : 'Envoi impossible')
      }
      setBusy(false)
    }
    setSubject('')
    setText('')
    setFiles([])
    setPicked([])
    setPayRef('')
    setFormKey((k) => k + 1)
  }
  return (
    <>
      {feedback ? (
        <p className="bn-help-lead">Une idée, un problème ou un retour sur votre expérience ? Nous vous écoutons.</p>
      ) : (
        <h2 className="bn-help-h bn-help-h--sm">Dites-nous ce qui se passe.</h2>
      )}
      <Tabs items={types} active={type} onChange={setType} />
      <div key={formKey} className="bn-help-form">
        {filled ? (
          <>
            <Field label="Sujet" value="Améliorer la navigation des favoris" onChange={setSubject} />
            <Field label="Description" value="Je souhaiterais retrouver plus facilement le filtre actif après avoir ouvert un contenu." tall onChange={setText} />
          </>
        ) : (
          <>
            <Field label="Sujet" value={feedback ? 'Ce que vous souhaitez partager' : 'Résumez votre demande'} placeholder onChange={setSubject} />
            <Field label="Description" value={feedback ? 'Décrivez votre idée ou votre expérience…' : 'Précisez le problème et les étapes qui l’ont précédé…'} tall placeholder onChange={setText} />
          </>
        )}
        {feedback ? null : <Field label="Référence de paiement · facultatif" value="[RÉFÉRENCE_OFFICIELLE]" placeholder onChange={setPayRef} />}
      </div>
      <div className="bn-set-actions">
        <Btn width={feedback ? 201 : 120} onClick={() => pick()}>{feedback ? 'Parcourir les fichiers' : 'Parcourir'}</Btn>
        <Btn primary width={feedback ? 179 : 216} onClick={() => pick(feedback ? 'image/*' : undefined)}>{feedback ? 'Ajouter une capture' : 'Ajouter une pièce jointe'}</Btn>
      </div>
      {files.length ? <p className="bn-pro-note">Pièces jointes : {files.join(' · ')}</p> : null}
      {feedback ? (
        <label className="bn-set-toggle bn-help-toggle">
          <span className="bn-help-toggle__labels">
            <span className="bn-set-toggle__label">Joindre des informations techniques</span>
            <span className="bn-pro-note">Facultatif · navigateur et version Web, pour comprendre le contexte.</span>
          </span>
          <span className="bn-set-toggle__state">{tech ? 'Activé' : 'Désactivé'}</span>
          <input type="checkbox" className="bn-set-switch" role="switch" checked={tech} aria-label="Joindre des informations techniques" onChange={(e) => setTech(e.target.checked)} />
        </label>
      ) : null}
      <p className={feedback ? 'bn-help-warn' : 'bn-pro-note'}>Ne partagez pas de mot de passe ni d’informations bancaires.</p>
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => navigate('/help')}>Annuler</Btn>
        <Btn primary width={feedback ? 120 : 171} disabled={filled || busy} onClick={() => void send()}>{feedback ? 'Envoyer' : 'Envoyer la demande'}</Btn>
      </div>
    </>
  )
}

function About() {
  const navigate = useNavigate()
  return (
    <>
      <span className="bn-help-logo" aria-hidden="true" />
      <p className="bn-help-brand">yann</p>
      <p className="bn-help-lead">Un espace pour partager vos idées, vos créations et vos échanges.</p>
      <p className="bn-pro-note">Version Web · [VERSION_OFFICIELLE]</p>
      <section className="bn-help-group">
        <h2 className="bn-set-group__title">En savoir plus</h2>
        <SettingRow label="Site officiel" value="[SITE_OFFICIEL]" onClick={() => window.open(window.location.origin, '_blank', 'noopener')} />
        <SettingRow label="Centre d’aide" to="/help" />
        {!window.location.pathname.startsWith('/screen') ? <SettingRow label="Foire aux questions (FAQ)" to="/faq" /> : null}
        <SettingRow label="Règles de la communauté" to="/help/conditions" />
        <SettingRow label="Conditions d’utilisation" to="/help/conditions" />
        <SettingRow label="Politique de confidentialité" to="/help/confidentialite" />
        <SettingRow label="Licences" to="/help/licences" />
      </section>
      <button type="button" className="bn-help-link" onClick={() => navigate('/help/feedback')}>Envoyer un feedback</button>
    </>
  )
}

/** Licences et mentions : éditeur, propriété intellectuelle, licence d'utilisation, open source. */
function Licences() {
  const annee = new Date().getFullYear()
  return (
    <div className="bn-help-licences">
      <div className="bn-help-licences__hero">
        <img src="/brand/yann-mark.png" alt="" width={56} height={56} className="bn-help-licences__mark" />
        <p className="bn-help-licences__name">Yann</p>
        <p className="bn-help-licences__by">Powered by <strong>Horyzons</strong></p>
        <p className="bn-pro-note">© {annee} Horyzons. Tous droits réservés.</p>
      </div>
      <h2 className="bn-set-group__title">Éditeur</h2>
      <p className="bn-help-legal">Yann est un réseau social conçu, développé et exploité par Horyzons, à Lomé (Togo). Horyzons est responsable du site web, de l’application mobile et des services associés.</p>
      <h2 className="bn-set-group__title">Propriété intellectuelle</h2>
      <p className="bn-help-legal">La marque Yann, son logo, son symbole, son identité visuelle, ses formats (dont le Combiné, les Mémos et les Moments) et l’ensemble des éléments du service sont la propriété exclusive de Horyzons. Toute reproduction, représentation ou adaptation, totale ou partielle, sans autorisation écrite préalable est interdite.</p>
      <h2 className="bn-set-group__title">Licence d’utilisation</h2>
      <p className="bn-help-legal">Horyzons vous accorde un droit personnel, non exclusif, non transférable et révocable d’utiliser Yann à des fins privées, conformément aux Conditions d’utilisation. Il est interdit de copier, modifier, décompiler ou extraire le code du service, de le revendre, de le louer ou de l’utiliser pour développer un service concurrent.</p>
      <h2 className="bn-set-group__title">Vos contenus</h2>
      <p className="bn-help-legal">Vous restez propriétaire des contenus que vous publiez. Vous accordez à Horyzons le droit de les héberger, de les afficher et de les diffuser dans Yann selon vos réglages d’audience, le temps nécessaire au fonctionnement du service.</p>
      <h2 className="bn-set-group__title">Composants open source</h2>
      <p className="bn-help-legal">Yann s’appuie sur des logiciels libres, notamment React, React Router, Vite, Lucide (ISC), Flutter et Dart (BSD), ainsi que d’autres bibliothèques de la communauté publiées sous licences MIT, BSD, ISC ou Apache 2.0. Leurs avis de droits d’auteur sont conservés dans le code distribué.</p>
      <h2 className="bn-set-group__title">Contact</h2>
      <p className="bn-help-legal">Pour toute question sur ces mentions ou pour une demande d’autorisation, écrivez-nous depuis <Link to="/help/assistance">Contacter l’assistance</Link>.</p>
    </div>
  )
}

/** Documents légaux (W-121, W-122) : dates, ouverture dans un onglet, sommaire, texte officiel. */
function Legal({ privacy }: { privacy?: boolean }) {
  const sections = privacy ? ['Données', 'Utilisation', 'Partage', 'Conservation', 'Sécurité', 'Droits', 'Technologies similaires', 'Contact'] : ['[SOMMAIRE_OFFICIEL]']
  const scrollTo = () => document.getElementById('bn-legal-text')?.scrollIntoView({ behavior: 'smooth' })
  return (
    <>
      <p className="bn-pro-note bn-help-date">Entrée en vigueur : [DATE_OFFICIELLE]</p>
      <p className="bn-pro-note bn-help-date">Mise à jour : [DATE_DE_MISE_À_JOUR_OFFICIELLE]</p>
      <Btn width={246} onClick={() => window.open(window.location.href, '_blank', 'noopener')}>Ouvrir dans un nouvel onglet</Btn>
      <section className="bn-help-group">
        <h2 className="bn-set-group__title">{privacy ? 'Sommaire indicatif' : 'Sommaire'}</h2>
        {sections.map((s) => (
          <SettingRow key={s} label={s} onClick={scrollTo} />
        ))}
      </section>
      <p id="bn-legal-text" className="bn-help-legal">{privacy ? '[POLITIQUE DE CONFIDENTIALITÉ OFFICIELLE À INSÉRER]' : '[CONDITIONS OFFICIELLES À INSÉRER]'}</p>
    </>
  )
}

/** Aide & légal (W-117 → W-122). */
const helpScreen: Record<HelpView, number> = { home: 117, feedback: 118, assist: 119, about: 120, terms: 121, privacy: 122, licences: 120 }

export function Help({ view = 'home', state }: { view?: HelpView; state?: string }) {
  const fs = state ? figStates[helpScreen[view]]?.[state] : undefined
  return (
    <AppLayout section="help" variant="surface">
      <Workspace header={<Title>{titles[view]}</Title>} aside={{ title: 'À savoir', text: asides[view] }}>
        {fs && state ? <FigStateBlock s={fs} slug={state} /> : null}
        {fs?.only ? null : <div className="bn-help">
          {view === 'home' ? <HelpHome /> : null}
          {view === 'feedback' || view === 'assist' ? <RequestForm kind={view} filled={view === 'feedback' && state === 'envoi'} /> : null}
          {view === 'about' ? <About /> : null}
          {view === 'terms' || view === 'privacy' ? <Legal privacy={view === 'privacy'} /> : null}
          {view === 'licences' ? <Licences /> : null}
        </div>}
      </Workspace>
    </AppLayout>
  )
}
