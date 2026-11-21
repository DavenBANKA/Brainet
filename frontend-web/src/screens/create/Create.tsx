import { useState } from 'react'
import { AtSign, BadgeCheck, Heart, MessageCircle, Share2, Upload, UserMinus, Blocks, CircleDashed, Clapperboard, GripVertical, Hash, Image, ImagePlus, Locate, MapPin, Move, Play, SlidersHorizontal, Sparkles, Users, X, ZoomIn } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { CreateField, CreateOption, CreateShell, CreateToolbar, Glyph } from '../../features/create/CreateShell'
import { hashtagSuggestions, people, places, recentMedia } from '../../data/creation'

export type CreateView = 'format' | 'gallery' | 'crop' | 'compose' | 'mentions' | 'hashtags' | 'location' | 'collaborators' | 'assist' | 'memo' | 'reel' | 'moment' | 'sending' | 'abandon'

/** Module Création (W-060 → W-073). */
export function Create({ view = 'format' }: { view?: CreateView }) {
  if (view === 'gallery') return <Gallery />
  if (view === 'crop') return <Crop />
  if (view === 'compose') return <Compose />
  if (view === 'mentions') return <Mentions />
  if (view === 'hashtags') return <Hashtags />
  if (view === 'location') return <Location />
  if (view === 'collaborators') return <Collaborators />
  if (view === 'assist') return <Assist />
  if (view === 'memo') return <Memo />
  if (view === 'reel') return <ReelEditor />
  if (view === 'moment') return <MomentEditor />
  if (view === 'sending') return <Sending />
  if (view === 'abandon') return <Abandon />
  return <FormatPicker />
}

/** W-060 — Sélecteur de format. */
function FormatPicker() {
  return (
    <CreateShell title="Créer" bodyClassName="bn-create-start">
      <div className="bn-create-start__main">
        <h2>Qu’avez-vous envie de partager ?</h2>
        <p className="bn-create-lead">Une image, une idée, un récit. Choisissez le format qui lui ressemble.</p>
        <nav className="bn-create-list" aria-label="Formats">
          <CreateOption icon={Image} title="PUBLICATION" detail="Partagez du texte, des photos ou des vidéos." to="/creer/publication" />
          <div className="bn-create-start__choices">
            <Link to="/creer/publication">Ajouter un média →</Link>
            <Link to="/creer/memo">Écrire un texte ou Mémo →</Link>
          </div>
          <CreateOption icon={Clapperboard} title="REEL" detail="Créez une vidéo courte et immersive." to="/creer/reel" />
          <CreateOption icon={CircleDashed} title="MOMENT" detail="Partagez un contenu temporaire avec vos abonnés." to="/creer/moment" />
          <CreateOption icon={Blocks} title="COMBINÉ" detail="Assemblez plusieurs Posts et Mémos dans un seul contenu." to="/creer/combine" />
        </nav>
        <p className="bn-create-note">Retrouvez vos créations inachevées dans Brouillons.</p>
      </div>
    </CreateShell>
  )
}

/** W-061 — Galerie (dépôt + médias récents, sélection multiple ordonnée). */
function Gallery() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('Sélection multiple')
  const [selected, setSelected] = useState<string[]>(recentMedia.slice(0, 3).map((m) => m.id))
  const [over, setOver] = useState(false)
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const visible = recentMedia.filter((m) => filter === 'Photos' ? m.kind === 'image' : filter === 'Vidéos' ? m.kind === 'video' : true)
  return (
    <CreateShell title="Nouvelle publication" leading="close" action="Suivant" actionDisabled={!selected.length} onAction={() => navigate('/creer/cadrage')}>
      <div
        className={'bn-create-drop' + (over ? ' is-over' : '')}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false) }}
      >
        <svg className="bn-create-drop__frame" aria-hidden="true"><rect /></svg>
        <Glyph icon={ImagePlus} size={36} />
        <p className="bn-create-drop__title">Déposez vos photos ou vidéos ici</p>
        <label className="bn-create-btn bn-create-btn--secondary">
          Parcourir les fichiers
          <input type="file" accept="image/*,video/*" multiple hidden />
        </label>
        <p className="bn-create-drop__hint">Ou sélectionnez vos fichiers avec le clavier</p>
      </div>
      <section className="bn-create-gallery" aria-label="Médias récents">
        <div className="bn-create-gallery__nav">
          <h2>Médias récents</h2>
          <CreateToolbar items={['Tous les fichiers', 'Photos', 'Vidéos', 'Sélection multiple']} active={filter} onChange={setFilter} />
        </div>
        <div className="bn-create-grid">
          {visible.map((m) => {
            const order = selected.indexOf(m.id)
            return (
              <button key={m.id} type="button" className="bn-create-file" aria-pressed={order >= 0} onClick={() => toggle(m.id)}>
                <span className={'bn-create-media' + (order >= 0 ? ' is-selected' : '')}>
                  <img src={m.src} alt="" />
                  {m.kind === 'video' ? <span className="bn-create-play"><Glyph icon={Play} size={24} /></span> : null}
                  {m.duration ? <span className="bn-create-duration">{m.duration}</span> : null}
                  {order >= 0 ? <span className="bn-create-order">{order + 1}</span> : null}
                </span>
                <span className="bn-create-caption">{m.name}</span>
              </button>
            )
          })}
        </div>
        <div className="bn-create-strip">
          <p className="bn-create-strip__count">{selected.length} médias sélectionnés</p>
          {selected.map((id, i) => {
            const m = recentMedia.find((x) => x.id === id)!
            return (
              <div className="bn-create-strip__item" key={id}>
                <span className="bn-create-media"><img src={m.src} alt="" /><span className="bn-create-order">{i + 1}</span></span>
                <span className="bn-create-caption">Déplacer · Retirer</span>
              </div>
            )
          })}
          <p className="bn-create-strip__hint">Glissez pour réordonner. Au clavier : Monter / Descendre.</p>
        </div>
      </section>
    </CreateShell>
  )
}

/** W-062 — Aperçu et cadrage. */
function Crop() {
  const navigate = useNavigate()
  const [ratio, setRatio] = useState('Original')
  const [active, setActive] = useState(1)
  const fits: Record<string, string> = { Original: 'cover', '1:1': 'contain', '4:5': 'contain', '16:9': 'cover' }
  return (
    <CreateShell title="Aperçu et cadrage" action="Suivant" onAction={() => navigate('/creer/redaction')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-media"><img src="/media/creation/rivage.jpg" alt="Média actif" style={{ objectFit: fits[ratio] as 'cover' }} /></div>
          <CreateToolbar items={['Original', '1:1', '4:5', '16:9']} active={ratio} onChange={setRatio} />
          <div className="bn-create-thumbs">
            {[0, 1, 2, 3, 4].map((i) => (
              <button key={i} type="button" className={'bn-create-media' + (i === active ? ' is-selected' : '')} aria-pressed={i === active} aria-label={`Média ${i + 1}`} onClick={() => setActive(i)}>
                <img src="/media/creation/rivage.jpg" alt="" />
                <span className="bn-create-order">{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <aside className="bn-create-editor__side">
          <h2>Trouver le bon cadre</h2>
          <p className="bn-create-lead">Média actif · {active + 1} sur 5</p>
          <CreateOption icon={ZoomIn} title="Zoom" detail="100 %   − ━━━━━━━ +" />
          <CreateOption icon={Move} title="Déplacement" detail="Glissez la photo dans le cadre" />
          <CreateToolbar items={['Rotation 90°', 'Réinitialiser']} />
          <CreateOption icon={GripVertical} title="Réordonner les médias" />
          <CreateOption icon={X} title="Retirer ce média" />
          <p className="bn-create-note">Le cadrage s’applique uniquement au média actif. Vérifiez l’aperçu avant de continuer.</p>
        </aside>
      </div>
    </CreateShell>
  )
}

/** Auteur (avatar 42, nom + badge, pseudo). */
function Author() {
  return (
    <div className="bn-create-author">
      <img src="/media/creation/camille.png" alt="" />
      <div className="bn-create-author__id">
        <span className="bn-create-author__name">Camille Laurent<span className="bn-create-author__badge" aria-label="Badge Brainet"><Glyph icon={BadgeCheck} size={17} /></span></span>
        <span className="bn-create-author__handle">@camille.l</span>
      </div>
    </div>
  )
}

/** W-063 — Rédaction. */
function Compose() {
  const [text, setText] = useState('La lumière se pose sur les pirogues. Ce matin, j’ai pris le temps de regarder le rivage autrement. @nora.ocean #photographie #lomé')
  const [index, setIndex] = useState(1)
  return (
    <CreateShell title="Nouvelle publication" action="Publier" onAction={() => undefined}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-media bn-create-media--tall"><img src="/media/creation/rivage.jpg" alt={`Média ${index + 1} sur 5`} /></div>
          <div className="bn-create-pager">
            <button type="button" onClick={() => setIndex((i) => Math.max(0, i - 1))}>← Précédent</button>
            <span aria-live="polite">{index + 1} sur 5</span>
            <button type="button" onClick={() => setIndex((i) => Math.min(4, i + 1))}>Suivant →</button>
          </div>
        </div>
        <aside className="bn-create-editor__side">
          <Author />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Légende</span>
            <textarea className="bn-create-text" value={text} maxLength={2200} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractères</span>
          </label>
          <nav className="bn-create-options" aria-label="Options de publication">
            <CreateOption icon={AtSign} title="Mentionner une personne" to="/creer/mentions" />
            <CreateOption icon={Hash} title="Ajouter des hashtags" to="/creer/hashtags" />
            <CreateOption icon={MapPin} title="Ajouter une localisation" to="/creer/localisation" />
            <CreateOption icon={Users} title="Inviter des collaborateurs" to="/creer/collaborateurs" />
            <CreateOption icon={Sparkles} title="Assistance IA" to="/creer/aide" />
            <CreateOption icon={SlidersHorizontal} title="Paramètres avancés" />
          </nav>
        </aside>
      </div>
    </CreateShell>
  )
}

function Centered({ title, children }: { title: string; children: React.ReactNode }) {
  const navigate = useNavigate()
  return (
    <CreateShell title={title} action="Terminer" onAction={() => navigate(-1)} bodyClassName="bn-create-centered">
      <div className="bn-create-centered__main">
        <h2>{title}</h2>
        {children}
      </div>
    </CreateShell>
  )
}

function useToggle(initial: string[]) {
  const [picked, setPicked] = useState(initial)
  return [picked, (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])), setPicked] as const
}

/** W-064 — Mentionner des personnes. */
function Mentions() {
  const [query, setQuery] = useState('')
  const [picked, toggle, setPicked] = useToggle(['nora'])
  const list = people.filter((p) => !query || (p.name + p.handle).toLowerCase().includes(query.toLowerCase()))
  const names = people.filter((p) => picked.includes(p.id)).map((p) => `${p.name} · ${p.handle}`).join(', ')
  return (
    <Centered title="Mentionner des personnes">
      <CreateField label="Rechercher une personne" placeholder="Nom ou @pseudo" value={query} onChange={setQuery} />
      <p className="bn-create-note">Personnes récentes</p>
      {list.map((p) => <CreateOption key={p.id} avatar={p.avatar} title={p.name} detail={p.handle} selected={picked.includes(p.id)} onClick={() => toggle(p.id)} />)}
      {picked.length ? (
        <div className="bn-create-picked">
          <p>{names}</p>
          <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => setPicked([])}>Retirer</button>
        </div>
      ) : null}
    </Centered>
  )
}

/** W-065 — Hashtags. */
function Hashtags() {
  const [query, setQuery] = useState('')
  const [picked, toggle] = useToggle(['#photographie', '#lomé'])
  return (
    <Centered title="Ajouter des hashtags">
      <CreateField label="Rechercher ou créer un hashtag" placeholder="Rechercher ou créer un hashtag" value={query} onChange={setQuery} />
      <p className="bn-create-note">Récents et suggestions</p>
      {hashtagSuggestions.filter((h) => !query || h.includes(query.replace(/^#?/, '#').toLowerCase())).map((h) => <CreateOption key={h} icon={Hash} title={h} selected={picked.includes(h)} onClick={() => toggle(h)} />)}
      <div className="bn-create-tools" aria-label="Hashtags sélectionnés">
        {picked.map((h, i) => <button key={h} type="button" className={'bn-create-tool' + (i === 0 ? ' is-active' : '')} onClick={() => toggle(h)} aria-label={`Retirer ${h}`}>{h} ×</button>)}
      </div>
      <p className="bn-create-note">Les hashtags sélectionnés seront ajoutés à votre texte.</p>
    </Centered>
  )
}

/** W-066 — Localisation. */
function Location() {
  const [query, setQuery] = useState('')
  const [place, setPlace] = useState<string | null>('plage')
  return (
    <Centered title="Ajouter une localisation">
      <CreateField label="Rechercher un lieu" placeholder="Ville, lieu ou région" value={query} onChange={setQuery} />
      <CreateOption icon={Locate} title="Utiliser ma position actuelle" detail="Votre autorisation sera demandée avant toute recherche." onClick={() => navigator.geolocation?.getCurrentPosition(() => undefined)} />
      <p className="bn-create-note">Lieux récents</p>
      {places.map((p) => <CreateOption key={p.id} icon={MapPin} title={p.name} detail={p.region} selected={place === p.id} onClick={() => setPlace(p.id)} />)}
      <button type="button" className="bn-create-btn bn-create-btn--secondary bn-create-btn--216" onClick={() => setPlace(null)}>Retirer la localisation</button>
      <Link className="bn-create-link" to="/creer/redaction">Continuer sans localisation →</Link>
    </Centered>
  )
}

/** W-067 — Collaborateurs. */
function Collaborators() {
  const [query, setQuery] = useState('')
  const [picked, toggle, setPicked] = useToggle(['nora'])
  const first = people.find((p) => p.id === picked[0])
  return (
    <Centered title="Inviter des collaborateurs">
      <p className="bn-create-lead">Les collaborateurs apparaîtront comme coauteurs après avoir accepté l’invitation.</p>
      <CreateField label="Rechercher un collaborateur" placeholder="Nom ou @pseudo" value={query} onChange={setQuery} />
      {people.map((p) => <CreateOption key={p.id} avatar={p.avatar} title={p.name} detail={p.handle} note={picked.includes(p.id) ? 'Sera invité' : undefined} selected={picked.includes(p.id)} onClick={() => toggle(p.id)} />)}
      {first ? <CreateOption icon={X} title="Retirer la sélection" detail={`${first.name} · ${first.handle}`} onClick={() => setPicked([])} /> : null}
    </Centered>
  )
}

const publishOptions = (
  <>
    <CreateOption icon={AtSign} title="Mentionner une personne" to="/creer/mentions" />
    <CreateOption icon={Hash} title="Ajouter des hashtags" to="/creer/hashtags" />
    <CreateOption icon={MapPin} title="Ajouter une localisation" to="/creer/localisation" />
    <CreateOption icon={Users} title="Inviter des collaborateurs" to="/creer/collaborateurs" />
    <CreateOption icon={Sparkles} title="Assistance IA" to="/creer/aide" />
    <CreateOption icon={SlidersHorizontal} title="Paramètres avancés" />
  </>
)

/** W-068 — Aide à la rédaction (IA). */
function Assist() {
  const [goal, setGoal] = useState('Rendre plus clair')
  const [tone, setTone] = useState('Naturel')
  const [text, setText] = useState('Je veux raconter ce matin sur la côte, les pirogues et cette lumière qui change notre regard.')
  const proposal = 'Ce matin sur la côte, les pirogues prennent la lumière. Un instant simple qui invite à regarder autrement.'
  const navigate = useNavigate()
  return (
    <CreateShell title="Aide à la rédaction">
      <div className="bn-create-editor">
        <nav className="bn-create-assist__goals" aria-label="Amélioration">
          <p className="bn-create-assist__question">Que souhaitez-vous améliorer ?</p>
          {['Corriger l’orthographe', 'Rendre plus clair', 'Raccourcir', 'Développer', 'Changer le ton', 'Proposer des hashtags'].map((g) => (
            <CreateOption key={g} icon={Sparkles} title={g} selected={goal === g} onClick={() => setGoal(g)} />
          ))}
        </nav>
        <div className="bn-create-editor__media">
          <p className="bn-create-note">ORIGINAL</p>
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Votre texte</span>
            <textarea className="bn-create-text" style={{ height: 240 }} value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractères</span>
          </label>
          <p className="bn-create-note">TON DE LA PROPOSITION</p>
          <CreateToolbar items={['Naturel', 'Professionnel', 'Chaleureux', 'Inspirant', 'Humoristique']} active={tone} onChange={setTone} />
          <p className="bn-create-note">Votre texte d’origine est conservé.</p>
        </div>
        <aside className="bn-create-editor__side bn-create-assist__result" aria-live="polite">
          <p className="bn-create-note">PROPOSITION</p>
          <p className="bn-create-assist__proposal">{proposal}</p>
          <div className="bn-create-status">
            <p className="bn-create-status__title">Différences</p>
            <p className="bn-create-status__text">Phrase raccourcie et reformulée. Aucun fait ajouté.</p>
          </div>
          <button type="button" className="bn-create-btn bn-create-btn--primary" onClick={() => setText(proposal)}>Remplacer mon texte</button>
          <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => setText(`${text} ${proposal}`)}>Insérer à la suite</button>
          <button type="button" className="bn-create-btn bn-create-btn--secondary">Réessayer</button>
          <p className="bn-create-note">Vérifiez la proposition avant de l’utiliser.</p>
          <button type="button" className="bn-create-link" onClick={() => navigate(-1)}>Annuler</button>
        </aside>
      </div>
    </CreateShell>
  )
}

/** W-069 — Mémo sans média. */
function Memo() {
  const [text, setText] = useState('')
  return (
    <CreateShell title="Nouveau Mémo" leading="close" action="Publier" actionDisabled={false}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <Author />
          <CreateToolbar items={['Gras', 'Italique', 'Citation', 'Liste']} />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Votre Mémo</span>
            <textarea className="bn-create-text bn-create-text--memo" style={{ height: 400 }} placeholder="Partagez une idée…" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length || 18} caractères</span>
          </label>
        </div>
        <aside className="bn-create-editor__side">
          <p className="bn-create-side-title">Options du Mémo</p>
          <nav className="bn-create-options" aria-label="Options du Mémo">{publishOptions}</nav>
          <p className="bn-create-note">Aucun média n’est nécessaire pour partager votre idée.</p>
        </aside>
      </div>
    </CreateShell>
  )
}

/** W-070 — Reel. */
function ReelEditor() {
  const [tool, setTool] = useState('Couverture')
  const [text, setText] = useState('La lumière se pose sur les pirogues. Ce matin, j’ai pris le temps de regarder le rivage autrement. @nora.ocean #photographie #lomé')
  return (
    <CreateShell title="Nouveau Reel" leading="close" action="Suivant">
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-reel">
            <div className="bn-create-media bn-create-reel__video">
              <img src="/media/creation/rivage.jpg" alt="Aperçu du Reel" />
              <button type="button" className="bn-create-play" aria-label="Lire la vidéo"><Glyph icon={Play} size={24} /></button>
              <span className="bn-create-duration bn-create-duration--reel">00:18 · MP4</span>
            </div>
          </div>
          <p className="bn-create-note">00:06 ━━━━━━━━━━━━━ 00:18 · Lecture / Pause</p>
          <CreateToolbar items={['Couper', 'Couverture', 'Son activé', 'Volume', 'Texte', 'Sous-titres', 'Vitesse', 'Voix off']} active={tool} onChange={setTool} />
        </div>
        <aside className="bn-create-editor__side">
          <Author />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Légende</span>
            <textarea className="bn-create-text" style={{ height: 130 }} value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractères</span>
          </label>
          <nav className="bn-create-options" aria-label="Options du Reel">{publishOptions}</nav>
          <CreateOption icon={Share2} title="Partage" detail="Autorisé" />
          <CreateOption avatar="/media/creation/camille-36.png" title="Afficher sur le profil" detail="Activé" />
        </aside>
      </div>
    </CreateShell>
  )
}

/** W-071 — Moment. */
function MomentEditor() {
  const [audience, setAudience] = useState<'abonnes' | 'proches'>('abonnes')
  return (
    <CreateShell title="Nouveau Moment" leading="close" action="Partager">
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <CreateToolbar items={['Texte', 'Dessiner', 'Sticker', 'Mention', 'Localisation', 'Son', 'Annuler', 'Rétablir']} />
          <div className="bn-create-moment">
            <div className="bn-create-media bn-create-moment__media"><img src="/media/creation/rivage.jpg" alt="Composition du Moment" /></div>
          </div>
        </div>
        <aside className="bn-create-editor__side">
          <Author />
          <p className="bn-create-side-title">Audience</p>
          <CreateOption icon={Users} title="Abonnés autorisés" detail="Votre audience habituelle" selected={audience === 'abonnes'} onClick={() => setAudience('abonnes')} />
          <CreateOption icon={Heart} title="Amis proches" detail="Audience limitée" selected={audience === 'proches'} onClick={() => setAudience('proches')} />
          <CreateOption icon={UserMinus} title="Masquer à certaines personnes" />
          <CreateOption icon={MessageCircle} title="Réponses" detail="Autorisées" />
          <CreateOption icon={Share2} title="Autoriser le partage" detail="Activé" />
          <p className="bn-create-note">Ce contenu est temporaire. Vérifiez son aperçu et son audience avant de partager.</p>
        </aside>
      </div>
    </CreateShell>
  )
}

/** W-072 — Envoi et résultat commun. */
function Sending() {
  const navigate = useNavigate()
  return (
    <CreateShell title="Publication" bodyClassName="bn-create-centered">
      <div className="bn-create-centered__main" aria-live="polite">
        <Glyph icon={Upload} size={44} />
        <h2 className="bn-create-sending__title">Préparation de votre publication…</h2>
        <div className="bn-create-media bn-create-sending__media"><img src="/media/creation/rivage.jpg" alt="" /></div>
        <p className="bn-create-sending__step">Optimisation des médias · Création de la miniature</p>
        <div className="bn-create-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={28} aria-label="Progression de l’envoi"><span style={{ width: 180 }} /></div>
        <p className="bn-create-note">Votre texte et vos médias restent conservés.</p>
        <button type="button" className="bn-create-btn bn-create-btn--secondary bn-create-btn--152" onClick={() => navigate(-1)}>Annuler l’envoi</button>
      </div>
    </CreateShell>
  )
}

/** W-073 — Abandon. */
function Abandon() {
  const navigate = useNavigate()
  return (
    <CreateShell title="Création en cours" leading="close" bodyClassName="bn-create-centered">
      <div className="bn-create-abandon" role="alertdialog" aria-labelledby="bn-abandon-titre" aria-describedby="bn-abandon-texte">
        <h2 id="bn-abandon-titre">Abandonner cette création ?</h2>
        <p id="bn-abandon-texte" className="bn-create-lead">Vos modifications non enregistrées seront perdues.</p>
        <button type="button" className="bn-create-btn bn-create-btn--primary" autoFocus onClick={() => navigate(-1)}>Continuer à modifier</button>
        <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => navigate('/home')}>Enregistrer comme brouillon</button>
        <button type="button" className="bn-create-abandon__danger" onClick={() => navigate('/home')}>Abandonner</button>
      </div>
    </CreateShell>
  )
}
