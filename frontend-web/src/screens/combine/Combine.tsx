import { AtSign, Bookmark, Heart, Repeat2, Blocks, Check, Circle, Loader, Globe, MessageCircle, Share2, SlidersHorizontal, Users, Eye, GripVertical, Hash, Image as ImageIcon, Layers, MapPin, Accessibility, Move, Pencil, Sparkles, Square, Text, X } from 'lucide-react'
import { createContext, useContext, useEffect, useState } from 'react'
import { toast, useFollow, appUrl, copyText } from '../../lib/store'
import { setPending, finalizePending } from '../../lib/publish'
import { Menu } from '../../ui/Menu'
import { Flag, Link as LinkIcon } from 'lucide-react'
import { people } from '../../data/people'
import { useNavigate } from 'react-router-dom'
import { CreateOption, CreateShell, CreateStatePanel, CreateToolbar } from '../../features/create/CreateShell'
import { combineDisabled, combineInfo, combinePanels, combineSaved, combineStatus } from '../../features/combine/combineStates'
import { CombineCentered, CompactPart } from '../../features/combine/CombineParts'
import { coastImage, coastParts } from '../../data/combine'
import { CombineSymbol } from '../../features/combine/CombineSymbol'
import { Author } from '../create/Create'
import { LiveCombineReader, LiveCombineStudio } from './LiveCombine'

export type CombineView = 'intro' | 'add' | 'post' | 'memo' | 'added' | 'organize' | 'edit' | 'reorder' | 'remove' | 'cover' | 'preview' | 'publish' | 'read' | 'part'

export function Combine({ view = 'intro', state }: { view?: CombineView; state?: string }) {
  // Pages réelles (hors aperçus /screen) : studio unique et lecteur branchés sur l’API.
  if (!window.location.pathname.startsWith('/screen') && !state) return view === 'read' || view === 'part' ? <LiveCombineReader /> : <LiveCombineStudio />
  return <DemoCombine view={view} state={state} />
}

function DemoCombine({ view = 'intro', state }: { view?: CombineView; state?: string }) {
  const panel = state ? combinePanels[view]?.[state] : undefined
  if (panel) {
    return (
      <CreateShell title={panelTitle[view] ?? 'Combiné'} action={panelAction[view]} saved={combineSaved(view, state)} bodyClassName="bn-create-paneled">
        <CreateStatePanel {...panel} />
      </CreateShell>
    )
  }
  return (
    <CombineStateContext.Provider value={{ view, state }}>
      <CombineView view={view} />
    </CombineStateContext.Provider>
  )
}

const panelTitle: Partial<Record<CombineView, string>> = { publish: 'Publication du Combiné', edit: 'Modifier la partie 2 · Post' }
const panelAction: Partial<Record<CombineView, string>> = { edit: 'Enregistrer' }

/** Shell du Combiné : ajoute le bandeau, le libellé d’état et l’action désactivée de l’état courant. */
function Shell(props: Parameters<typeof CreateShell>[0]) {
  const { view, state } = useContext(CombineStateContext)
  return (
    <CreateShell
      fadeDisabled
      {...props}
      status={state ? (combineStatus[view]?.[state] ?? combineInfo[view]?.[state]) : undefined}
      saved={combineSaved(view, state) ?? props.saved}
      actionDisabled={state ? combineDisabled.has(`${view}:${state}`) : props.actionDisabled}
    />
  )
}

const CombineStateContext = createContext<{ view: CombineView; state?: string }>({ view: 'intro' })
const useCombineState = () => useContext(CombineStateContext).state

function CombineView({ view }: { view: CombineView }) {
  switch (view) {
    case 'add':
      return <AddPart />
    case 'post':
      return <PostPart />
    case 'memo':
      return <MemoPart />
    case 'added':
      return <PartAdded />
    case 'organize':
      return <Organize />
    case 'edit':
      return <EditPart />
    case 'reorder':
      return <Reorder />
    case 'remove':
      return <RemovePart />
    case 'cover':
      return <Cover />
    case 'preview':
      return <FinalPreview />
    case 'publish':
      return <Publish />
    case 'read':
      return <Read />
    case 'part':
      return <ReadPart />
    default:
      return <Intro />
  }
}

/** W-074 — Découverte du Combiné. */
function Intro() {
  const navigate = useNavigate()
  return (
    <Shell title="Combiné">
      <div className="bn-create-editor">
        <div className="bn-create-editor__media bn-combine-intro">
          <CombineSymbol />
          <h2 className="bn-combine-intro__title">Créez votre premier Combiné</h2>
          <p className="bn-combine-intro__lead">Rassemblez plusieurs Posts et Mémos dans une seule publication pour raconter, expliquer ou partager une idée en profondeur.</p>
          <CreateOption icon={Blocks} title="Mélangez médias et textes" onClick={() => navigate('/combine/ajouter')} />
          <CreateOption icon={GripVertical} title="Organisez les parties" onClick={() => navigate('/combine/organiser')} />
          <CreateOption icon={Layers} title="Publiez l’ensemble comme un contenu unique" onClick={() => navigate('/combine/apercu')} />
          <div className="bn-combine-actions">
            <button type="button" className="bn-create-btn bn-create-btn--primary" style={{ width: 160 }} onClick={() => navigate('/combine/ajouter')}>
              Créer un Combiné
            </button>
            <button type="button" className="bn-create-btn bn-create-btn--secondary" style={{ width: 152 }} onClick={() => navigate('/combine/lecture')}>
              Voir un exemple
            </button>
          </div>
          <CreateOption icon={Square} title="Ne plus afficher cette introduction" />
        </div>
        <aside className="bn-create-editor__side">
          <div className="bn-create-media bn-combine-cover">
            <img src={coastImage} alt="Pirogues sur le rivage" />
          </div>
          <p className="bn-combine-kicker">COMBINÉ · 3 PARTIES</p>
          <p className="bn-combine-sample-title">Ce que la côte nous raconte</p>
          <ol className="bn-combine-parts">
            {coastParts.slice(0, 3).map((p, i) => (
              <CompactPart key={p.title} index={i} part={p} selected={i === 1} />
            ))}
          </ol>
          <p className="bn-create-note">Partie 1 · Post / Partie 2 · Mémo / Partie 3 · Post</p>
        </aside>
      </div>
    </Shell>
  )
}

/** W-075 — Ajouter une partie. */
function AddPart() {
  const navigate = useNavigate()
  return (
    <Shell title="Ajouter une partie" bodyClassName="bn-combine-body--centered">
      <CombineCentered width={720} symbol={36} title="Ajouter une partie" titleSize={36}>
        <p className="bn-create-lead">Votre Combiné contient 3 parties. Continuez le récit.</p>
        <CreateOption icon={ImageIcon} title="POST" detail="Ajoutez une photo, une vidéo ou plusieurs médias avec une légende." to="/combine/post" />
        <CreateOption icon={Text} title="MÉMO" detail="Développez une idée avec du texte, des mentions et des hashtags." to="/combine/memo" />
        <button type="button" className="bn-create-btn bn-create-btn--secondary" style={{ width: 200 }} onClick={() => navigate('/combine/organiser')}>
          Retour à l’assemblage
        </button>
      </CombineCentered>
    </Shell>
  )
}

const caption = 'La lumière se pose sur les pirogues. Ce matin, j’ai pris le temps de regarder le rivage autrement. @nora.ocean #photographie #lomé'

/** W-076 — Nouvelle partie · Post. */
function PostPart() {
  const state = useCombineState()
  const navigate = useNavigate()
  const [ratio, setRatio] = useState('Original')
  const [text, setText] = useState(caption)
  return (
    <Shell title="Nouvelle partie · Post" action="Ajouter la partie" actionWidth={168} onAction={() => navigate('/combine/ajoutee')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-media">
            <img src={coastImage} alt="Pirogues sur le rivage dans la lumière du matin." />
          </div>
          <CreateToolbar items={['Original', '1:1', '4:5', '16:9', 'Rotation', 'Réinitialiser']} active={ratio} onChange={setRatio} />
          <p className="bn-create-note">Aperçu non destructif du média</p>
          {state === 'carrousel' ? (
            <div className="bn-create-thumbs bn-combine-thumbs">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bn-create-media">
                  <img src={coastImage} alt={`Média ${i} sur 3`} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <aside className="bn-create-editor__side">
          <p className="bn-create-note">PARTIE POST</p>
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Légende</span>
            <textarea className="bn-create-text bn-combine-caption" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractères</span>
          </label>
          <CreateOption icon={AtSign} title="Mentions" />
          <CreateOption icon={Hash} title="Hashtags" />
          <CreateOption icon={MapPin} title="Localisation" />
          <CreateOption icon={Accessibility} title="Texte alternatif" detail="Pirogues sur le rivage dans la lumière du matin." />
          <p className="bn-create-note">Cette légende appartient à la partie. Le titre général sera ajouté plus tard.</p>
        </aside>
      </div>
    </Shell>
  )
}

const memoText = 'Prendre le temps de regarder, c’est déjà changer ce que l’on voit.\n\nSur le rivage, les gestes se répondent : préparer les filets, pousser une pirogue, attendre la bonne lumière. Je veux garder cette attention dans mes images, sans transformer chaque rencontre en sujet.\n\nEt vous, qu’est-ce qui vous fait ralentir ?'

/** W-077 — Nouvelle partie · Mémo. */
function MemoPart() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('Prendre le temps de regarder')
  const [text, setText] = useState(memoText)
  return (
    <Shell title="Nouvelle partie · Mémo" action="Ajouter la partie" actionWidth={168} onAction={() => navigate('/combine/ajoutee')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <p className="bn-create-note">PARTIE MÉMO</p>
          <label className="bn-create-field">
            <span className="bn-create-field__label">Titre de la partie · facultatif</span>
            <input className="bn-create-field__control" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <CreateToolbar items={['Gras', 'Italique', 'Citation', 'Liste']} />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Texte du Mémo</span>
            <textarea className="bn-create-text bn-combine-memo" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractères</span>
          </label>
        </div>
        <aside className="bn-create-editor__side">
          <p className="bn-combine-side-title">Options de la partie</p>
          <CreateOption icon={AtSign} title="Mentions" />
          <CreateOption icon={Hash} title="Hashtags" />
          <CreateOption icon={MapPin} title="Localisation" />
          <CreateOption icon={Sparkles} title="Assistance IA" />
          <CreateOption icon={Eye} title="Aperçu du Mémo" />
          <p className="bn-create-note">Le titre de cette partie est distinct du titre général de votre Combiné.</p>
        </aside>
      </div>
    </Shell>
  )
}

/** W-078 — Partie ajoutée. */
function PartAdded() {
  const navigate = useNavigate()
  return (
    <Shell title="Combiné" bodyClassName="bn-combine-body--centered">
      <CombineCentered width={640} title="Partie ajoutée à votre Combiné" titleSize={32}>
        <p className="bn-create-note">Partie 3 · Post · Arriver avant le bruit</p>
        <div className="bn-create-media bn-combine-added__media">
          <img src={coastImage} alt="" />
        </div>
        <div className="bn-combine-info" role="status">
          <p className="bn-combine-info__title">Brouillon enregistré</p>
          <p className="bn-combine-info__text">La position et les médias de cette partie sont conservés.</p>
        </div>
        <button type="button" className="bn-create-btn bn-create-btn--primary" onClick={() => navigate('/combine/ajouter')}>
          Ajouter une autre partie
        </button>
        <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate('/combine/organiser')}>
          Organiser le Combiné
        </button>
        <p className="bn-create-note">Terminer plus tard · Retrouver dans Brouillons</p>
      </CombineCentered>
    </Shell>
  )
}

/** W-079 — Organiser le Combiné. */
function Organize() {
  const navigate = useNavigate()
  const st = useCombineState()
  const postsOnly = st === 'posts-uniquement'
  const parts = postsOnly ? coastParts.map((p) => ({ ...p, type: 'POST' as const })) : st === 'deux-parties' ? coastParts.slice(0, 2) : coastParts
  const [active, setActive] = useState(1)
  return (
    <Shell title="Organiser le Combiné" leading="close" action="Suivant" onAction={() => navigate('/combine/couverture')}>
      <div className="bn-create-editor">
        <div className="bn-combine-rail">
          <p className="bn-create-note">PARTIES · {parts.length}</p>
          <ol className="bn-combine-parts">
            {parts.map((p, i) => (
              <CompactPart key={p.title} index={i} part={p} selected={i === active} thumb hint="Monter · Descendre" grip>
                <button type="button" className="bn-combine-part__hit" aria-label={`Partie ${i + 1} · ${p.title}`} onClick={() => setActive(i)} />
              </CompactPart>
            ))}
          </ol>
          <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate('/combine/ajouter')}>
            Ajouter une partie
          </button>
          <p className="bn-create-count">Déplacer par glisser-déposer ou avec Monter / Descendre.</p>
        </div>
        <div className="bn-create-editor__media bn-combine-organize">
          <p className="bn-create-note">PARTIE 2 · {postsOnly ? 'POST' : 'MÉMO'}</p>
          {postsOnly ? (
            <div className="bn-create-media bn-combine-organize__media">
              <img src={coastImage} alt="" />
            </div>
          ) : null}
          <h2 className="bn-combine-organize__title">Prendre le temps de regarder</h2>
          <p className="bn-combine-organize__text">{memoText}</p>
          <CreateOption icon={Pencil} title="Modifier cette partie" to="/combine/modifier" />
          <CreateOption icon={Move} title="Déplacer cette partie" to="/combine/reordonner" />
          <CreateOption icon={X} title="Retirer cette partie" to="/combine/retirer" />
        </div>
        <aside className="bn-create-editor__side bn-combine-summary">
          <CombineSymbol size={28} />
          <p className="bn-combine-summary__title">Votre Combiné</p>
          <p className="bn-create-lead">{parts.length} parties · Brouillon</p>
          <div className="bn-create-media bn-combine-summary__media">
            <img src={coastImage} alt="" />
          </div>
          <CreateOption icon={ImageIcon} title="Couverture et présentation" to="/combine/couverture" />
          <CreateOption icon={Eye} title="Aperçu final" to="/combine/apercu" />
          <p className="bn-create-note">Un Combiné contient au moins deux parties. Toutes les parties seront publiées ensemble.</p>
        </aside>
      </div>
    </Shell>
  )
}

/** W-080 — Modifier une partie existante. */
function EditPart() {
  const navigate = useNavigate()
  const [ratio, setRatio] = useState('Original')
  const [text, setText] = useState(caption)
  if (useCombineState() === 'modification-memo') return <EditMemo />
  return (
    <Shell title="Modifier la partie 2 · Post" action="Enregistrer" onAction={() => navigate('/combine/organiser')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-media bn-combine-edit__media">
            <img src={coastImage} alt="Pirogues sur le rivage dans la lumière du matin." />
          </div>
          <CreateToolbar items={['Original', '1:1', '4:5', '16:9', 'Réinitialiser']} active={ratio} onChange={setRatio} />
          <CreateOption icon={GripVertical} title="Ordre du carrousel" detail="Monter / Descendre · Retirer un média" />
        </div>
        <aside className="bn-create-editor__side">
          <p className="bn-create-note">PARTIE 2 · POSITION CONSERVÉE</p>
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Légende</span>
            <textarea className="bn-create-text bn-combine-caption" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractères</span>
          </label>
          <CreateOption icon={AtSign} title="Mentions" />
          <CreateOption icon={Hash} title="Hashtags" />
          <CreateOption icon={MapPin} title="Localisation" />
        </aside>
      </div>
    </Shell>
  )
}

/** W-081 — Réordonner les parties. */
function Reorder() {
  const navigate = useNavigate()
  const [parts, setParts] = useState(coastParts)
  const [active, setActive] = useState(1)
  const move = (d: number) => {
    const j = active + d
    if (j < 0 || j >= parts.length) return
    const next = [...parts]
    ;[next[active], next[j]] = [next[j], next[active]]
    setParts(next)
    setActive(j)
  }
  return (
    <Shell title="Réordonner les parties" action="Terminer" onAction={() => navigate('/combine/organiser')} bodyClassName="bn-combine-body--centered">
      <div className="bn-combine-centered" style={{ width: 720 }}>
        <h2 className="bn-combine-reorder__title">Un récit, dans le bon ordre.</h2>
        <p className="bn-create-lead">Glissez les parties pour les déplacer. Au clavier, utilisez Monter ou Descendre.</p>
        <ol
          className="bn-combine-parts bn-combine-parts--wide"
          tabIndex={0}
          aria-label="Ordre des parties"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
            e.preventDefault()
            move(e.key === 'ArrowUp' ? -1 : 1)
          }}
        >
          {parts.map((p, i) => (
            <CompactPart key={p.title} index={i} part={p} selected={i === active} thumb hint="Monter · Descendre" grip>
              <button type="button" className="bn-combine-part__hit" aria-label={`Partie ${i + 1} · ${p.title}`} onClick={() => setActive(i)} />
            </CompactPart>
          ))}
        </ol>
        <div className="bn-combine-actions">
          <button type="button" className="bn-create-btn bn-create-btn--secondary" style={{ width: 120 }} onClick={() => navigate(-1)}>
            Annuler
          </button>
          <button type="button" className="bn-create-btn bn-create-btn--primary" style={{ width: 120 }} onClick={() => navigate('/combine/organiser')}>
            Terminer
          </button>
        </div>
      </div>
    </Shell>
  )
}

/** W-082 — Retirer une partie. */
function RemovePart() {
  const navigate = useNavigate()
  return (
    <Shell title="Combiné" bodyClassName="bn-combine-body--centered">
      <section className="bn-combine-confirm" role="alertdialog" aria-labelledby="combine-remove-title">
        <h2 id="combine-remove-title" className="bn-combine-reorder__title">Retirer cette partie ?</h2>
        <p className="bn-create-note">Partie 3 · Post · Les voix du rivage</p>
        <div className="bn-create-media bn-combine-confirm__media">
          <img src={coastImage} alt="" />
        </div>
        <p className="bn-combine-confirm__text">Elle sera retirée de ce Combiné.</p>
        <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate(-1)}>
          Annuler
        </button>
        <button type="button" className="bn-combine-confirm__danger" onClick={() => navigate('/combine/organiser')}>
          Retirer
        </button>
      </section>
    </Shell>
  )
}

const coastTitle = 'Ce que la côte nous raconte'
const coastPitch = 'Un lieu, une rencontre, une idée. Un récit en plusieurs temps.'

/** W-083 — Couverture et présentation. */
function Cover() {
  const navigate = useNavigate()
  const [tool, setTool] = useState('Recadrer')
  const [title, setTitle] = useState(useCombineState() === 'titre-vide' ? '' : coastTitle)
  const [pitch, setPitch] = useState(coastPitch)
  return (
    <Shell title="Couverture et présentation" action="Suivant" onAction={() => navigate('/combine/apercu')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-media is-selected bn-combine-cover-edit">
            <img src={coastImage} alt="Couverture du Combiné" />
          </div>
          <CreateToolbar items={['Choisir un média', 'Image vidéo', 'Recadrer']} active={tool} onChange={setTool} />
          <p className="bn-create-note">APERÇU DANS LE FIL</p>
          <CombineSymbol size={24} />
          <p className="bn-combine-organize__title bn-combine-feed-title">{title || coastTitle}</p>
          <Author />
          <p className="bn-create-note">5 parties · Post et Mémo</p>
          <p className="bn-combine-confirm__text">{pitch}</p>
        </div>
        <aside className="bn-create-editor__side">
          <label className="bn-create-field">
            <span className="bn-create-field__label">Titre du Combiné · obligatoire</span>
            <input className="bn-create-field__control" value={title} placeholder="Titre du Combiné" required onChange={(e) => setTitle(e.target.value)} />
          </label>
          <p className="bn-create-count">{title.length} caractères</p>
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Présentation du Combiné</span>
            <textarea className="bn-create-text bn-combine-pitch" value={pitch} onChange={(e) => setPitch(e.target.value)} />
            <span className="bn-create-count">{pitch.length} caractères</span>
          </label>
          <nav className="bn-create-options" aria-label="Options de publication">
            <CreateOption icon={AtSign} title="Mentionner une personne" />
            <CreateOption icon={Hash} title="Ajouter des hashtags" />
            <CreateOption icon={MapPin} title="Ajouter une localisation" />
            {useCombineState() === 'collaborateurs' ? (
              <CreateOption icon={Users} title={'Ama Mensah · Confirmé\nNora Legrand · En attente'} />
            ) : (
              <CreateOption icon={Users} title="Inviter des collaborateurs" />
            )}
            <CreateOption icon={Sparkles} title="Assistance IA" />
            <CreateOption icon={SlidersHorizontal} title="Paramètres avancés" />
          </nav>
          <p className="bn-create-note">Commentaires · Republication · Partage : autorisés</p>
        </aside>
      </div>
    </Shell>
  )
}

/** W-084 — Aperçu final du Combiné. */
function FinalPreview() {
  const navigate = useNavigate()
  const st = useCombineState()
  const [active, setActive] = useState(1)
  return (
    <Shell title="Aperçu final du Combiné" action="Publier" onAction={() => navigate('/combine/publication')}>
      <div className="bn-create-editor">
        <div className="bn-combine-rail">
          <p className="bn-create-note">SOMMAIRE · {coastParts.length} PARTIES</p>
          <ol className="bn-combine-parts">
            {coastParts.map((p, i) => (
              <CompactPart key={p.title} index={i} part={p} selected={i === active}>
                <button type="button" className="bn-combine-part__hit" aria-label={`Partie ${i + 1} · ${p.title}`} onClick={() => setActive(i)} />
              </CompactPart>
            ))}
          </ol>
          <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate('/combine/organiser')}>
            Modifier les parties
          </button>
        </div>
        <article className="bn-create-editor__media bn-combine-preview">
          <div className="bn-create-media bn-combine-preview__cover">
            <img src={coastImage} alt="Couverture du Combiné" />
          </div>
          <CombineSymbol size={24} />
          <h2 className="bn-combine-preview__title">{st === 'information-manquante' ? 'Titre à compléter' : coastTitle}</h2>
          <p className="bn-combine-preview__pitch">{coastPitch}</p>
          <Author />
          <p className="bn-create-note">Avec Ama Mensah · Coauteur confirmé</p>
          <p className="bn-create-note">5 parties · Public</p>
          <p className="bn-create-note">01 · POST</p>
          <div className="bn-create-media bn-combine-preview__part">
            <img src={coastImage} alt="Partie 1 · Arriver avant le bruit" />
          </div>
          <p className="bn-combine-confirm__text">La lumière se pose sur les pirogues.</p>
        </article>
        <aside className="bn-create-editor__side bn-combine-summary">
          <p className="bn-combine-summary__title">Prêt à partager ?</p>
          <CreateOption icon={Globe} title="Visibilité" detail="Public" />
          <CreateOption icon={MessageCircle} title="Commentaires" detail="Autorisés" />
          <CreateOption icon={Share2} title="Partage et republication" detail="Autorisés" />
          <CreateOption icon={MapPin} title="Localisation" detail="Lomé · Région maritime" />
          {st === 'collaborateur-en-attente' ? (
            <CreateOption icon={Users} title={'Collaborateur confirmé\nAma Mensah · @amam\nInvitation en attente\nNora Legrand · @nora.ocean'} />
          ) : (
            <CreateOption icon={Users} title="Collaborateurs confirmés" detail="Ama Mensah · @amam" />
          )}
          <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate('/combine/couverture')}>
            Modifier la couverture
          </button>
          <p className="bn-create-note">Toutes les parties seront publiées ensemble. Aucune publication partielle.</p>
        </aside>
      </div>
    </Shell>
  )
}

type Step = { title: string; status: string; icon: typeof Check; current?: boolean }
const publishSteps: Step[] = [
  { title: 'Vérification des parties', status: 'Terminée', icon: Check },
  { title: 'Préparation des médias', status: 'En cours', icon: Loader, current: true },
  { title: 'Création de la couverture', status: 'À venir', icon: Circle },
  { title: 'Assemblage', status: 'À venir', icon: Circle },
  { title: 'Publication', status: 'À venir', icon: Circle },
]

/** W-085 — Publication du Combiné. */
function Publish() {
  const navigate = useNavigate()
  useEffect(() => {
    if (window.location.pathname.startsWith('/screen')) return
    setPending({ kind: 'combine', text: 'Ce que la côte nous raconte', media: coastImage })
    const t = window.setTimeout(() => {
      finalizePending()
      toast('Votre Combiné est publié')
      navigate('/combine/lecture')
    }, 2500)
    return () => window.clearTimeout(t)
  }, [navigate])
  return (
    <Shell title="Publication du Combiné" bodyClassName="bn-combine-body--centered">
      <CombineCentered width={640} title="Préparation du Combiné…" titleSize={32}>
        <p className="bn-combine-side-title">Partie 3 sur 6</p>
        <div className="bn-combine-progress" role="progressbar" aria-valuemin={0} aria-valuemax={6} aria-valuenow={3} aria-label="Progression de la publication">
          <span style={{ width: 260 }} />
        </div>
        {publishSteps.map((st) => (
          <CreateOption key={st.title} icon={st.icon} title={st.title} detail={st.status} selected={st.current} />
        ))}
        <p className="bn-create-note">Le Combiné sera publié uniquement lorsque toutes les étapes auront réussi.</p>
        <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate('/combine/apercu')}>
          Annuler et conserver le brouillon
        </button>
      </CombineCentered>
    </Shell>
  )
}

/** « Partie du récit continu » : rail 1 px, ancrage 7 px, p 24 0 24 28, gap 20. */
function StoryPart({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="bn-combine-story">
      <span className="bn-combine-story__anchor" aria-hidden="true" />
      <p className="bn-create-count">{label}</p>
      {children}
      <a className="bn-create-count bn-combine-story__link" href="#partie">
        Voir cette partie →
      </a>
    </section>
  )
}

/** W-086 — Lecture du Combiné. */
function Read() {
  const navigate = useNavigate()
  const [tool, setTool] = useState<string>()
  const long = useCombineState() === 'long-combine'
  return (
    <Shell title="Combiné" saved="5 octobre 2026">
      <div className="bn-combine-read">
        <nav className="bn-combine-read__toc" aria-label="Sommaire du Combiné">
          <CombineSymbol size={28} />
          <p className="bn-create-note">CE QUE LA CÔTE NOUS RACONTE</p>
          <ol className="bn-combine-parts">
            {coastParts.slice(0, 3).map((p, i) => (
              <CompactPart key={p.title} index={i} part={p} selected={i === (long ? 1 : 0)} />
            ))}
          </ol>
          <p className="bn-create-count">Partie {long ? 2 : 1} sur 3</p>
          <div className="bn-combine-progress bn-combine-progress--read" aria-hidden="true">
            <span style={{ width: 50 }} />
          </div>
          <p className="bn-create-note">Favoris · Menu</p>
        </nav>
        <article className="bn-combine-read__story">
          {long ? null : (
            <>
              <p className="bn-combine-read__format">
                <CombineSymbol size={24} />
                <span>COMBINÉ · 3 PARTIES</span>
              </p>
              <div className="bn-create-media bn-combine-read__cover">
                <img src={coastImage} alt="Couverture : pirogues sur le rivage" />
              </div>
            </>
          )}
          <h2 className="bn-combine-intro__title">{coastTitle}</h2>
          <p className="bn-combine-read__pitch">Un lieu, une rencontre, une idée. Un récit en trois temps pour regarder le rivage autrement.</p>
          <Author />
          <p className="bn-create-count">Avec Ama Mensah · @amam · 5 octobre 2026</p>
          <CreateToolbar items={['J’aime', 'Commenter', 'Republier', 'Partager', 'Favoris']} active={tool} onChange={setTool} />
          <StoryPart label="01 / POST">
            <div className="bn-create-media bn-combine-story__media">
              <img src={coastImage} alt="Pirogues sur le rivage" />
            </div>
            <p className="bn-combine-story__text">La lumière se pose sur les pirogues. Un premier regard, avant que la ville ne s’éveille.</p>
            <p className="bn-create-note">@nora.ocean · #photographie #lomé · Lomé</p>
          </StoryPart>
          <StoryPart label="02 / MÉMO">
            <h3 className="bn-combine-story__title">Prendre le temps de regarder</h3>
            <p className="bn-combine-story__memo">{memoText}</p>
          </StoryPart>
        </article>
        <aside className="bn-combine-read__side">
          <Author />
          <FollowAuthor />
          <p className="bn-create-note">Auteur du Combiné · Lomé</p>
          <p className="bn-combine-read__with">Avec Ama Mensah</p>
          <CreateOption icon={Heart} title="J’aime" />
          <CreateOption icon={MessageCircle} title="Commenter" />
          <CreateOption icon={Repeat2} title="Republier" />
          <CreateOption icon={Share2} title="Partager" />
          <CreateOption icon={Bookmark} title="Favoris" />
          <p className="bn-combine-side-title">Conversation</p>
          <p className="bn-create-note">Les commentaires portent sur l’ensemble du Combiné.</p>
          <CreateOption icon={MessageCircle} title="Écrire un commentaire…" onClick={() => navigate('/combine/partie')} />
        </aside>
      </div>
    </Shell>
  )
}

function FollowAuthor() {
  const [following, toggle] = useFollow(people.camille.id)
  return (
    <button type="button" className="bn-create-btn bn-create-btn--secondary" aria-pressed={following} onClick={() => (toggle(), toast(following ? 'Vous ne suivez plus Camille Laurent' : 'Vous suivez Camille Laurent'))}>
      {following ? 'Suivi' : 'Suivre'}
    </button>
  )
}

/** W-087 — Partie consultée seule. */
function ReadPart() {
  const navigate = useNavigate()
  const [tool, setTool] = useState<string>()
  const [partMenu, setPartMenu] = useState(false)
  const st = useCombineState()
  return (
    <Shell title="Partie 3 sur 7" leadingLabel="Retour au Combiné" saved="5 octobre 2026">
      <div className="bn-create-editor">
        <article className="bn-create-editor__media">
          <header className="bn-combine-part-head">
            <p className="bn-create-count">{st === 'memo' ? 'MÉMO' : 'POST'} · PARTIE 3 SUR 7</p>
            <span style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
              <button type="button" className="bn-combine-part-head__menu" aria-haspopup="menu" aria-expanded={partMenu} onClick={() => setPartMenu((m) => !m)}>
                Menu ···
              </button>
              {partMenu ? (
                <Menu
                  compact
                  label="Menu de la partie"
                  className="bn-combine-part-head__options"
                  onClose={() => setPartMenu(false)}
                  entries={[
                    { label: 'Copier le lien de la partie', icon: LinkIcon, onSelect: () => (setPartMenu(false), void copyText(appUrl('/combine/partie'))) },
                    { label: 'Signaler', icon: Flag, danger: true, onSelect: () => (setPartMenu(false), toast('Partie signalée. Merci.')) },
                  ]}
                />
              ) : null}
            </span>
          </header>
          <Author />
          <p className="bn-create-count">5 octobre 2026 · Lomé</p>
          <div className="bn-create-media bn-combine-single__media">
            <img src={coastImage} alt="Pirogues et pêcheurs sur le rivage" />
            {st === 'memo' ? (
              <div className="bn-combine-memo-overlay">
                <p className="bn-combine-memo-overlay__title">Prendre le temps de regarder</p>
                <p className="bn-combine-memo-overlay__text">{'Prendre le temps de regarder, c’est déjà changer ce que l’on voit.\n\nSur le rivage, les gestes se répondent. Un Mémo relie les idées aux images du récit.'}</p>
                <ul className="bn-combine-memo-overlay__list">
                  <li>Préparer les filets</li>
                  <li>Attendre la lumière</li>
                  <li>Garder une trace des rencontres</li>
                </ul>
              </div>
            ) : null}
          </div>
          {st === 'carrousel' ? (
            <div className="bn-create-thumbs bn-combine-thumbs bn-combine-thumbs--sm">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={'bn-create-media'}>
                  <img src={coastImage} alt={`Média ${i} sur 5`} />
                </div>
              ))}
            </div>
          ) : null}
          <p className="bn-combine-confirm__text">Les voix du rivage. Je garde de cette rencontre la simplicité des gestes et le temps partagé.</p>
          <p className="bn-create-note">@nora.ocean · #photographie #lomé · Plage de Lomé</p>
          <button type="button" className="bn-create-btn bn-create-btn--secondary" style={{ width: 216 }} onClick={() => navigate('/combine/lecture')}>
            Voir le Combiné complet
          </button>
          <CreateToolbar items={['← Précédente', 'Sommaire', 'Suivante →']} onChange={(t) => (t === 'Sommaire' ? navigate('/combine/lecture') : toast(t === '← Précédente' ? 'Partie 2 sur 7' : 'Partie 4 sur 7'))} />
        </article>
        <aside className="bn-create-editor__side">
          <CombineSymbol size={24} />
          <p className="bn-combine-side-title">{coastTitle}</p>
          <p className="bn-create-note">7 parties · Camille Laurent</p>
          <div className="bn-combine-info" role="note">
            <p className="bn-combine-info__title">Interactions sur cette partie</p>
            <p className="bn-combine-info__text">Disponibilité à confirmer. Si non disponible, utiliser les interactions du Combiné.</p>
          </div>
          <CreateToolbar items={['J’aime', 'Commenter', 'Partager', 'Copier le lien', 'Favoris']} active={tool} onChange={setTool} />
          <p className="bn-combine-side-title">Commentaires de cette partie</p>
          <p className="bn-create-note">Soyez la première personne à réagir.</p>
          <a className="bn-combine-read__with bn-combine-link" href="#commentaires">
            Voir les commentaires généraux →
          </a>
        </aside>
      </div>
    </Shell>
  )
}

const editMemoText = 'Prendre le temps de regarder, c’est déjà changer ce que l’on voit.\n\nSur le rivage, les gestes se répondent.'

/** W-080 — Modifier une partie Mémo. */
function EditMemo() {
  const navigate = useNavigate()
  const [text, setText] = useState(editMemoText)
  return (
    <Shell title="Modifier la partie 2 · Mémo" action="Enregistrer" onAction={() => navigate('/combine/organiser')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media bn-combine-organize">
          <p className="bn-create-note">PARTIE 2 · MÉMO</p>
          <h2 className="bn-combine-organize__title">Prendre le temps de regarder</h2>
          <p className="bn-combine-organize__text">{'Prendre le temps de regarder, c’est déjà changer ce que l’on voit.\n\nSur le rivage, les gestes se répondent. Un Mémo permet de relier les idées aux images du récit.'}</p>
        </div>
        <aside className="bn-create-editor__side">
          <p className="bn-create-note">PARTIE 2 · POSITION CONSERVÉE</p>
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Texte du Mémo</span>
            <textarea className="bn-create-text bn-combine-caption" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">130 caractères</span>
          </label>
          <CreateOption icon={AtSign} title="Mentions" />
          <CreateOption icon={Hash} title="Hashtags" />
          <CreateOption icon={MapPin} title="Localisation" />
        </aside>
      </div>
    </Shell>
  )
}
