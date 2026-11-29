import { AiWriter } from '../../features/ai/AiWriter'
import { saveCurrentDraft } from '../../lib/drafts'
import { MomentCaption } from '../../features/feed/MomentCaption'
import { useEffect, useRef, useState } from 'react'
import { finalizePending, setPending } from '../../lib/publish'
import { addFiles, appendToDraftText, clearPicked, isLive, patchLiveDraft, publishLiveDraft, removePicked, setLiveDraft, usePicked, getLiveDraft, type LiveDraft, type Picked } from '../../lib/creation'
import { searchUsers } from '../../lib/yann'
import { useApi } from '../../lib/useApi'
import { currentUser, avatarSrc } from '../../data/people'
import { toast } from '../../lib/store'
import { ChevronLeft, ChevronRight, AtSign, BadgeCheck, Heart, MessageCircle, Share2, Upload, UserMinus, Blocks, CircleDashed, FileClock, Clapperboard, GripVertical, Hash, Image, ImagePlus, Locate, MapPin, Move, Play, SlidersHorizontal, Sparkles, Users, X, ZoomIn } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { CreateField, CreateOption, CreateShell, CreateStatePanel, CreateToolbar, Glyph, type CreateStatus } from '../../features/create/CreateShell'
import { statusOf } from '../../features/create/createStatus'
import { hashtagSuggestions, people, places, recentMedia } from '../../data/creation'

export type CreateView = 'format' | 'gallery' | 'crop' | 'compose' | 'mentions' | 'hashtags' | 'location' | 'collaborators' | 'assist' | 'memo' | 'reel' | 'moment' | 'sending' | 'abandon'


/** Module Création (W-060 → W-073). */
export function Create({ view = 'format', state }: { view?: CreateView; state?: string }) {
  if (view === 'gallery') return <Gallery state={state} />
  if (view === 'crop') return <Crop state={state} />
  if (view === 'compose') return <Compose state={state} />
  if (view === 'mentions') return <Mentions state={state} />
  if (view === 'hashtags') return <Hashtags state={state} />
  if (view === 'location') return <Location state={state} />
  if (view === 'collaborators') return <Collaborators state={state} />
  if (view === 'assist') return <Assist state={state} />
  if (view === 'memo') return <Memo state={state} />
  if (view === 'reel') return <ReelEditor state={state} />
  if (view === 'moment') return <MomentEditor state={state} />
  if (view === 'sending') return <Sending state={state} />
  if (view === 'abandon') return <Abandon state={state} />
  return <FormatPicker state={state} />
}

/** W-060 — Sélecteur de format. */
function FormatPicker({ state }: { state?: string }) {
  return (
    <CreateShell status={statusOf.format[state ?? '']} title="Créer" bodyClassName="bn-create-start">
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
          <CreateOption icon={Blocks} title="COMBINÉ" detail="Assemblez plusieurs Posts et Mémos dans un seul contenu." to="/combine" />
        </nav>
        <p className="bn-create-note">Retrouvez vos créations inachevées dans <Link to="/brouillons" className="bn-create-drafts"><FileClock size={14} aria-hidden="true" />Brouillons</Link>.</p>
      </div>
    </CreateShell>
  )
}

/** W-061 — Galerie (dépôt + médias récents, sélection multiple ordonnée). */
function Gallery({ state }: { state?: string }) {
  if (isLive() && !state) return <LiveGallery />
  return <DemoGallery state={state} />
}

/** Galerie réelle : fichiers de l'appareil (dépôt ou sélecteur). */
function LiveGallery() {
  const navigate = useNavigate()
  const picked = usePicked()
  const [over, setOver] = useState(false)
  const pour = new URLSearchParams(window.location.search).get('pour')
  const next = pour === 'reel' ? '/creer/reel' : pour === 'moment' ? '/creer/moment' : '/creer/redaction'
  return (
    <CreateShell title={pour === 'reel' ? 'Nouveau Reel' : pour === 'moment' ? 'Nouveau Moment' : 'Nouvelle publication'} leading="close" action="Suivant" actionDisabled={!picked.length} onAction={() => navigate(next)}>
      <div className={'bn-create-drop' + (over ? ' is-over' : '')} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files) }}>
        <svg className="bn-create-drop__frame" aria-hidden="true"><rect /></svg>
        <Glyph icon={ImagePlus} size={36} />
        <p className="bn-create-drop__title">{pour === 'reel' ? 'Déposez votre vidéo ici' : 'Déposez vos photos ou vidéos ici'}</p>
        <label className="bn-create-btn bn-create-btn--secondary">
          Parcourir les fichiers
          <input type="file" accept={pour === 'reel' ? 'video/*' : 'image/*,video/*'} multiple={pour !== 'reel' && pour !== 'moment'} hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = '' }} />
        </label>
        <p className="bn-create-drop__hint">Photos JPG, PNG, WebP · vidéos MP4, MOV · 10 fichiers au plus</p>
      </div>
      {picked.length ? (
        <section className="bn-create-gallery" aria-label="Médias sélectionnés">
          <div className="bn-create-strip">
            <p className="bn-create-strip__count">{picked.length} média{picked.length > 1 ? 's' : ''} sélectionné{picked.length > 1 ? 's' : ''}</p>
            {picked.map((m, i) => (
              <div className="bn-create-strip__item" key={m.id}>
                <span className="bn-create-media">{m.kind === 'video' ? <video src={m.url} muted /> : <img src={m.url} alt="" />}<span className="bn-create-order">{i + 1}</span></span>
                <button type="button" className="bn-create-caption" onClick={() => removePicked(m.id)}>Retirer</button>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </CreateShell>
  )
}

function PickedPreview({ item, alt, className }: { item?: Picked; alt: string; className?: string }) {
  if (!item) return <img src="/media/creation/rivage.webp" alt={alt} className={className} />
  return item.kind === 'video' ? <video src={item.url} controls playsInline className={className} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={item.url} alt={alt} className={className} />
}

function DemoGallery({ state }: { state?: string }) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('Sélection multiple')
  const empty = state === 'aucun-media' || state === 'galerie-vide'
  const [selected, setSelected] = useState<string[]>(empty ? [] : recentMedia.slice(0, 3).map((m) => m.id))
  const [over, setOver] = useState(false)
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const visible = recentMedia.filter((m) => filter === 'Photos' ? m.kind === 'image' : filter === 'Vidéos' ? m.kind === 'video' : true)
  return (
    <CreateShell status={statusOf.gallery[state ?? '']} title="Nouvelle publication" leading="close" action="Suivant" actionDisabled={!selected.length} onAction={() => navigate('/creer/cadrage')}>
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
        {empty ? null : <div className="bn-create-grid">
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
        </div>}
        {empty ? null : <div className="bn-create-strip">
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
        </div>}
      </section>
    </CreateShell>
  )
}

/** W-062 — Aperçu et cadrage. */
function Crop({ state }: { state?: string }) {
  const navigate = useNavigate()
  const [ratio, setRatio] = useState('Original')
  const [active, setActive] = useState(1)
  const fits: Record<string, string> = { Original: 'cover', '1:1': 'contain', '4:5': 'contain', '16:9': 'cover' }
  const [zoom, setZoom] = useState(100)
  const [rotate, setRotate] = useState(0)
  const [count, setCount] = useState(5)
  return (
    <CreateShell status={statusOf.crop[state ?? '']} title="Aperçu et cadrage" action="Suivant" onAction={() => navigate('/creer/redaction')}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-media"><img src="/media/creation/rivage.webp" alt="Média actif" style={{ objectFit: fits[ratio] as 'cover', transform: zoom !== 100 || rotate ? `scale(${zoom / 100}) rotate(${rotate}deg)` : undefined }} /></div>
          <CreateToolbar items={['Original', '1:1', '4:5', '16:9']} active={ratio} onChange={setRatio} />
          <div className="bn-create-thumbs">
            {Array.from({ length: count }, (_, i) => i).map((i) => (
              <button key={i} type="button" className={'bn-create-media' + (i === active ? ' is-selected' : '')} aria-pressed={i === active} aria-label={`Média ${i + 1}`} onClick={() => setActive(i)}>
                <img src="/media/creation/rivage.webp" alt="" />
                <span className="bn-create-order">{i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <aside className="bn-create-editor__side">
          <h2>Trouver le bon cadre</h2>
          <p className="bn-create-lead">Média actif · {active + 1} sur {count}</p>
          <CreateOption icon={ZoomIn} title="Zoom" detail={`${zoom} %   − ━━━━━━━ +`} onClick={() => setZoom((z) => (z >= 200 ? 100 : z + 25))} />
          <CreateOption icon={Move} title="Déplacement" detail="Glissez la photo dans le cadre" onClick={() => toast('Faites glisser la photo dans le cadre pour la repositionner')} />
          <CreateToolbar items={['Rotation 90°', 'Réinitialiser']} onChange={(t) => (t === 'Réinitialiser' ? (setRotate(0), setZoom(100), setRatio('Original')) : setRotate((r) => (r + 90) % 360))} />
          <CreateOption icon={GripVertical} title="Réordonner les médias" onClick={() => navigate('/creer/publication')} />
          <CreateOption
            icon={X}
            title="Retirer ce média"
            onClick={() => {
              if (count <= 1) return toast('Une publication doit contenir au moins un média')
              setCount((c) => c - 1)
              setActive((a) => Math.max(0, Math.min(a, count - 2)))
              toast('Média retiré')
            }}
          />
          <p className="bn-create-note">Le cadrage s’applique uniquement au média actif. Vérifiez l’aperçu avant de continuer.</p>
        </aside>
      </div>
    </CreateShell>
  )
}

/** Auteur (avatar 42, nom + badge, pseudo). */
export function Author() {
  const live = isLive()
  return (
    <div className="bn-create-author">
      <img src={live ? avatarSrc(currentUser, 48) : '/media/creation/camille.webp'} alt="" />
      <div className="bn-create-author__id">
        <span className="bn-create-author__name">{live ? currentUser.name : 'Camille Laurent'}{!live || currentUser.verified ? <span className="bn-create-author__badge" aria-label="Badge Yann"><Glyph icon={BadgeCheck} size={17} /></span> : null}</span>
        <span className="bn-create-author__handle">@{live ? currentUser.handle : 'camille.l'}</span>
      </div>
    </div>
  )
}

/** Texte de légende conservé dans le brouillon (survit aux pages Mentions, Hashtags, Lieu…). */
function useDraftText(kind: LiveDraft['kind'], live: boolean, demo: string) {
  const [text, setTextState] = useState(() => {
    if (!live) return demo
    const d = getLiveDraft()
    return d && d.kind === kind ? d.text : ''
  })
  useEffect(() => {
    if (!live) return
    const d = getLiveDraft()
    if (!d || d.kind !== kind) setLiveDraft({ kind, text: '' })
  }, [live, kind])
  const setText = (v: string) => {
    setTextState(v)
    if (live) patchLiveDraft({ kind, text: v })
  }
  return [text, setText] as const
}

/** W-063 — Rédaction. */
function Compose({ state }: { state?: string }) {
  const navigate = useNavigate()
  const live = isLive() && !state
  const picked = usePicked()
  const [text, setText] = useDraftText('publication', live, state === 'legende-vide' ? '' : 'La lumière se pose sur les pirogues. Ce matin, j’ai pris le temps de regarder le rivage autrement. @nora.ocean #photographie #lomé')
  const [index, setIndex] = useState(live ? 0 : 1)
  const total = live ? picked.length : 5
  const publish = () => {
    if (!live) return (setPending({ kind: 'publication', text, media: '/media/creation/rivage.webp' }), navigate('/creer/envoi'))
    if (!text.trim() && !picked.length) return toast('Ajoutez un texte ou un média')
    patchLiveDraft({ kind: 'publication', text: text.trim() })
    navigate('/creer/envoi')
  }
  return (
    <CreateShell status={statusOf.compose[state ?? '']} saved={state === 'chargement-enregistrement' ? 'Enregistrement du brouillon…' : undefined} title="Nouvelle publication" action="Publier" onAction={publish}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          {live && !picked.length ? (
            <Link to="/creer/publication" className="bn-create-btn bn-create-btn--secondary">Ajouter des photos ou vidéos</Link>
          ) : (
            <div className="bn-create-media bn-create-media--tall">{live ? <PickedPreview item={picked[index]} alt={`Média ${index + 1} sur ${total}`} /> : <img src="/media/creation/rivage.webp" alt={`Média ${index + 1} sur 5`} />}</div>
          )}
          {total > 1 || !live ? (
            <div className="bn-create-pager">
              <button type="button" className="bn-create-pager__nav" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} aria-label="Média précédent" title="Média précédent"><ChevronLeft size={20} aria-hidden="true" /></button>
              <span aria-live="polite">{index + 1} sur {total}</span>
              <button type="button" className="bn-create-pager__nav" onClick={() => setIndex((i) => Math.min(total - 1, i + 1))} disabled={index >= total - 1} aria-label="Média suivant" title="Média suivant"><ChevronRight size={20} aria-hidden="true" /></button>
            </div>
          ) : null}
        </div>
        <aside className="bn-create-editor__side">
          <Author />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Légende</span>
            <textarea className="bn-create-text bn-create-text--memo" placeholder="Écrivez une légende…" value={text} maxLength={2200} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} {text.length > 1 ? 'caractères' : 'caractère'}</span>
          </label>
          {live ? <AiWriter value={text} onChange={(t) => setText(t.slice(0, 2200))} /> : null}
          <nav className="bn-create-options" aria-label="Options de publication">
            <CreateOption icon={AtSign} title="Mentionner une personne" to="/creer/mentions" />
            <CreateOption icon={Hash} title="Ajouter des hashtags" to="/creer/hashtags" />
            <CreateOption icon={MapPin} title="Ajouter une localisation" to="/creer/localisation" />
            <CreateOption icon={Users} title="Inviter des collaborateurs" to="/creer/collaborateurs" />
            {live ? null : <CreateOption icon={Sparkles} title="Assistance IA" to="/creer/aide" />}
            {live ? null : <CreateOption icon={SlidersHorizontal} title="Paramètres avancés" />}
          </nav>
        </aside>
      </div>
    </CreateShell>
  )
}

function Centered({ title, children, status }: { title: string; children: React.ReactNode; status?: CreateStatus }) {
  const navigate = useNavigate()
  return (
    <CreateShell title={title} action="Terminer" onAction={() => navigate(-1)} bodyClassName="bn-create-centered" status={status}>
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


/* ───────── Options réelles (mentions, hashtags, lieu, collaborateurs) : écrivent dans le brouillon ───────── */

function usePeopleSearch(query: string) {
  const [term, setTerm] = useState('')
  useEffect(() => { const t = window.setTimeout(() => setTerm(query.trim().replace(/^@/, '')), 300); return () => window.clearTimeout(t) }, [query])
  return useApi(term.length >= 2 ? `create-people:${term}` : null, () => searchUsers(term))
}

function LiveDone({ title, children, onDone }: { title: string; children: React.ReactNode; onDone: () => void }) {
  const navigate = useNavigate()
  return (
    <CreateShell title={title} action="Terminer" onAction={() => { onDone(); navigate(-1) }} bodyClassName="bn-create-centered">
      <div className="bn-create-centered__main">
        <h2>{title}</h2>
        {children}
      </div>
    </CreateShell>
  )
}

function LiveMentions() {
  const [query, setQuery] = useState('')
  const people = usePeopleSearch(query)
  const [picked, setPicked] = useState<{ id: string; handle: string; name: string }[]>([])
  const toggle = (p: { id: string; handle: string; name: string }) => setPicked((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, p]))
  return (
    <LiveDone title="Mentionner des personnes" onDone={() => appendToDraftText(picked.map((p) => `@${p.handle}`))}>
      <CreateField label="Rechercher une personne" placeholder="Nom ou @pseudo" value={query} onChange={setQuery} />
      {query.trim().length < 2 ? <p className="bn-create-note">Saisissez au moins 2 lettres.</p> : people.loading ? <p className="bn-create-note">Recherche…</p> : !people.data?.length ? <p className="bn-create-note">Aucune personne trouvée.</p> : null}
      {(people.data || []).map((p) => <CreateOption key={p.id} avatar={avatarSrc(p, 36)} title={p.name} detail={`@${p.handle}`} selected={picked.some((x) => x.id === p.id)} onClick={() => toggle(p)} />)}
      {picked.length ? <p className="bn-create-note">Sera ajouté à la légende : {picked.map((p) => `@${p.handle}`).join(' ')}</p> : null}
    </LiveDone>
  )
}

function LiveHashtags() {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const tag = '#' + query.trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '')
  const add = () => { if (tag.length > 1 && !picked.includes(tag)) setPicked((l) => [...l, tag]); setQuery('') }
  return (
    <LiveDone title="Ajouter des hashtags" onDone={() => appendToDraftText(picked)}>
      <form onSubmit={(e) => { e.preventDefault(); add() }}>
        <CreateField label="Créer un hashtag" placeholder="#photographie" value={query} onChange={setQuery} />
      </form>
      {tag.length > 1 ? <CreateOption icon={Hash} title={tag} detail="Ajouter" onClick={add} /> : null}
      <div className="bn-create-tools" aria-label="Hashtags sélectionnés">
        {picked.map((h) => <button key={h} type="button" className="bn-create-tool is-active" onClick={() => setPicked((l) => l.filter((x) => x !== h))} aria-label={`Retirer ${h}`}>{h} <X size={14} aria-hidden="true" /></button>)}
      </div>
      <p className="bn-create-note">Les hashtags sélectionnés seront ajoutés à la fin de votre légende.</p>
    </LiveDone>
  )
}

function LiveLocation() {
  const [place, setPlace] = useState(getLiveDraft()?.location || '')
  return (
    <LiveDone title="Ajouter une localisation" onDone={() => patchLiveDraft({ location: place.trim() || undefined })}>
      <CreateField label="Lieu" placeholder="Ville, lieu ou région" value={place} onChange={setPlace} />
      {place ? <CreateOption icon={X} title="Retirer la localisation" onClick={() => setPlace('')} /> : null}
      <p className="bn-create-note">Le lieu s’affichera au-dessus de votre publication.</p>
    </LiveDone>
  )
}

function LiveCollaborators() {
  const [query, setQuery] = useState('')
  const people = usePeopleSearch(query)
  const [picked, setPicked] = useState(getLiveDraft()?.collaborators || [])
  const toggle = (p: { id: string; handle: string; name: string }) => setPicked((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, { id: p.id, handle: p.handle, name: p.name }]))
  return (
    <LiveDone title="Inviter des collaborateurs" onDone={() => patchLiveDraft({ collaborators: picked })}>
      <p className="bn-create-lead">Les collaborateurs apparaîtront comme coauteurs après avoir accepté l’invitation.</p>
      <CreateField label="Rechercher un collaborateur" placeholder="Nom ou @pseudo" value={query} onChange={setQuery} />
      {(people.data || []).map((p) => <CreateOption key={p.id} avatar={avatarSrc(p, 36)} title={p.name} detail={`@${p.handle}`} note={picked.some((x) => x.id === p.id) ? 'Sera invité' : undefined} selected={picked.some((x) => x.id === p.id)} onClick={() => toggle(p)} />)}
      {picked.length ? <p className="bn-create-note">Invités : {picked.map((p) => p.name).join(', ')}</p> : null}
    </LiveDone>
  )
}

/** W-064 — Mentionner des personnes. */
function Mentions({ state }: { state?: string }) {
  return isLive() && !state ? <LiveMentions /> : <DemoMentions state={state} />
}

function DemoMentions({ state }: { state?: string }) {
  const [query, setQuery] = useState('')
  const [picked, toggle, setPicked] = useToggle(state === 'aucun-resultat' ? [] : ['nora'])
  const hideList = state === 'aucun-resultat' || state === 'chargement'
  const list = hideList ? [] : people.filter((p) => !query || (p.name + p.handle).toLowerCase().includes(query.toLowerCase()))
  const names = people.filter((p) => picked.includes(p.id)).map((p) => `${p.name} · ${p.handle}`).join(', ')
  return (
    <Centered title="Mentionner des personnes" status={statusOf.mentions[state ?? '']}>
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
function Hashtags({ state }: { state?: string }) {
  return isLive() && !state ? <LiveHashtags /> : <DemoHashtags state={state} />
}

function DemoHashtags({ state }: { state?: string }) {
  const [query, setQuery] = useState('')
  const [picked, toggle] = useToggle(['#photographie', '#lomé'])
  return (
    <Centered title="Ajouter des hashtags" status={statusOf.hashtags[state ?? '']}>
      <CreateField label="Rechercher ou créer un hashtag" placeholder="Rechercher ou créer un hashtag" value={query} onChange={setQuery} />
      <p className="bn-create-note">Récents et suggestions</p>
      {(state === 'aucun-resultat' || state === 'chargement' ? [] : hashtagSuggestions).filter((h) => !query || h.includes(query.replace(/^#?/, '#').toLowerCase())).map((h) => <CreateOption key={h} icon={Hash} title={h} selected={picked.includes(h)} onClick={() => toggle(h)} />)}
      <div className="bn-create-tools" aria-label="Hashtags sélectionnés">
        {picked.map((h, i) => <button key={h} type="button" className={'bn-create-tool' + (i === 0 ? ' is-active' : '')} onClick={() => toggle(h)} aria-label={`Retirer ${h}`}>{h} <X size={14} aria-hidden="true" /></button>)}
      </div>
      <p className="bn-create-note">Les hashtags sélectionnés seront ajoutés à votre texte.</p>
    </Centered>
  )
}

/** W-066 — Localisation. */
function Location({ state }: { state?: string }) {
  return isLive() && !state ? <LiveLocation /> : <DemoLocation state={state} />
}

function DemoLocation({ state }: { state?: string }) {
  const [query, setQuery] = useState('')
  const [place, setPlace] = useState<string | null>('plage')
  const searching = state === 'aucun-resultat' || state === 'chargement'
  return (
    <Centered title="Ajouter une localisation" status={statusOf.location[state ?? '']}>
      <CreateField label="Rechercher un lieu" placeholder="Ville, lieu ou région" value={query} onChange={setQuery} />
      {searching ? null : <CreateOption icon={Locate} title="Utiliser ma position actuelle" detail="Votre autorisation sera demandée avant toute recherche." onClick={() => navigator.geolocation?.getCurrentPosition(() => undefined)} />}
      <p className="bn-create-note">Lieux récents</p>
      {(searching ? [] : places).map((p) => <CreateOption key={p.id} icon={MapPin} title={p.name} detail={p.region} selected={place === p.id} onClick={() => setPlace(p.id)} />)}
      <button type="button" className="bn-create-btn bn-create-btn--secondary bn-create-btn--216" onClick={() => setPlace(null)}>Retirer la localisation</button>
      <Link className="bn-create-link" to="/creer/redaction">Continuer sans localisation →</Link>
    </Centered>
  )
}

/** W-067 — Collaborateurs. */
function Collaborators({ state }: { state?: string }) {
  return isLive() && !state ? <LiveCollaborators /> : <DemoCollaborators state={state} />
}

function DemoCollaborators({ state }: { state?: string }) {
  const [query, setQuery] = useState('')
  const none = state === 'aucun-collaborateur'
  const [picked, toggle, setPicked] = useToggle(none ? [] : ['nora'])
  const first = people.find((p) => p.id === picked[0])
  return (
    <Centered title="Inviter des collaborateurs" status={statusOf.collaborators[state ?? '']}>
      <p className="bn-create-lead">Les collaborateurs apparaîtront comme coauteurs après avoir accepté l’invitation.</p>
      <CreateField label="Rechercher un collaborateur" placeholder="Nom ou @pseudo" value={query} onChange={setQuery} />
      {(none ? [] : people).map((p) => <CreateOption key={p.id} avatar={p.avatar} title={p.name} detail={p.handle} note={picked.includes(p.id) ? 'Sera invité' : undefined} selected={picked.includes(p.id)} onClick={() => toggle(p.id)} />)}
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
    {isLive() ? null : <CreateOption icon={Sparkles} title="Assistance IA" to="/creer/aide" />}
    {isLive() ? null : <CreateOption icon={SlidersHorizontal} title="Paramètres avancés" />}
  </>
)

/** W-068 — Aide à la rédaction (IA). */
function Assist({ state }: { state?: string }) {
  const [goal, setGoal] = useState('Rendre plus clair')
  const [tone, setTone] = useState('Naturel')
  const [text, setText] = useState(state === 'aucun-texte' ? '' : 'Je veux raconter ce matin sur la côte, les pirogues et cette lumière qui change notre regard.')
  const proposal = state ? 'Aucune proposition disponible' : 'Ce matin sur la côte, les pirogues prennent la lumière. Un instant simple qui invite à regarder autrement.'
  const navigate = useNavigate()
  return (
    <CreateShell status={statusOf.assist[state ?? '']} title="Aide à la rédaction">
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
            <textarea className="bn-create-text bn-create-text--memo" style={{ height: 240 }} placeholder="Écrivez votre texte pour commencer…" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} {text.length > 1 ? 'caractères' : 'caractère'}</span>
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
          <button type="button" className="bn-create-btn bn-create-btn--secondary" onClick={() => toast(`Nouvelle proposition (${goal.toLowerCase()}, ton ${tone.toLowerCase()})`)}>Réessayer</button>
          <p className="bn-create-note">Vérifiez la proposition avant de l’utiliser.</p>
          <button type="button" className="bn-create-link" onClick={() => navigate(-1)}>Annuler</button>
        </aside>
      </div>
    </CreateShell>
  )
}

/** W-069 — Mémo sans média. */
function Memo({ state }: { state?: string }) {
  const [text, setText] = useDraftText('memo', isLive() && !state, state ? 'Prendre le temps de regarder, c’est déjà changer ce que l’on voit.' : '')
  const navigate = useNavigate()
  const area = useRef<HTMLTextAreaElement>(null)
  /** Mise en forme de la sélection : **gras**, _italique_, « citation », • liste. */
  const format = (tool: string) => {
    const el = area.current
    if (!el) return
    const a = el.selectionStart
    const b = el.selectionEnd
    const sel = text.slice(a, b) || (tool === 'Liste' ? 'élément' : 'texte')
    const wrapped = tool === 'Gras' ? `**${sel}**` : tool === 'Italique' ? `_${sel}_` : tool === 'Citation' ? `« ${sel} »` : sel.split('\n').map((l) => `• ${l}`).join('\n')
    setText(text.slice(0, a) + wrapped + text.slice(b))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a, a + wrapped.length)
    })
  }
  const publish = () => {
    if (!text.trim()) return toast('Écrivez votre Mémo avant de publier')
    if (isLive() && !state) patchLiveDraft({ kind: 'memo', text: text.trim() })
    else setPending({ kind: 'memo', text: text.trim() })
    navigate('/creer/envoi')
  }
  return (
    <CreateShell status={statusOf.memo[state ?? '']} title="Nouveau Mémo" leading="close" action="Publier" actionDisabled={false} onAction={publish}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <Author />
          <CreateToolbar items={['Gras', 'Italique', 'Citation', 'Liste']} onChange={format} />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Votre Mémo</span>
            <textarea ref={area} className="bn-create-text bn-create-text--memo" style={{ height: 400 }} placeholder="Partagez une idée…" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} caractère{text.length > 1 ? 's' : ''}</span>
          </label>
          {isLive() && !state ? <AiWriter value={text} onChange={setText} /> : null}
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
function ReelEditor({ state }: { state?: string }) {
  const [tool, setTool] = useState('Couverture')
  const live = isLive() && !state
  const picked = usePicked()
  const video = picked.find((p) => p.kind === 'video')
  const [text, setText] = useDraftText('reel', live, 'La lumière se pose sur les pirogues. Ce matin, j’ai pris le temps de regarder le rivage autrement. @nora.ocean #photographie #lomé')
  const [playing, setPlaying] = useState(false)
  const navigate = useNavigate()
  useEffect(() => { if (live && !video) navigate('/creer/publication?pour=reel', { replace: true }) }, [live, video, navigate])
  const next = () => {
    if (!live) return (setPending({ kind: 'reel', text, media: '/media/creation/rivage.webp' }), navigate('/creer/envoi'))
    patchLiveDraft({ kind: 'reel', text: text.trim() })
    navigate('/creer/envoi')
  }
  return (
    <CreateShell status={statusOf.reel[state ?? '']} title="Nouveau Reel" leading="close" action="Publier" onAction={next}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <div className="bn-create-reel">
            <div className="bn-create-media bn-create-reel__video">
              {live ? <PickedPreview item={video} alt="Aperçu du Reel" /> : <img src="/media/creation/rivage.webp" alt="Aperçu du Reel" />}
              <button type="button" className="bn-create-play" aria-label={playing ? 'Mettre en pause' : 'Lire la vidéo'} aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? <span aria-hidden="true">Ⅱ</span> : <Glyph icon={Play} size={24} />}</button>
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
          {isLive() ? <AiWriter value={text} onChange={setText} kind="reel" /> : null}
          <nav className="bn-create-options" aria-label="Options du Reel">{publishOptions}</nav>
          <CreateOption icon={Share2} title="Partage" detail="Autorisé" />
          <CreateOption avatar="/media/creation/camille-36.webp" title="Afficher sur le profil" detail="Activé" />
        </aside>
      </div>
    </CreateShell>
  )
}

/** W-071 — Moment. */
function MomentEditor({ state }: { state?: string }) {
  return isLive() && !state ? <LiveMomentEditor /> : <DemoMomentEditor state={state} />
}

/** Moment réel : une photo ou une vidéo (9:16), un texte posé dessus, partage pour 24 h. Tout tient sur un écran. */
function LiveMomentEditor() {
  const navigate = useNavigate()
  const picked = usePicked()
  const item = picked[0]
  const [text, setText] = useDraftText('moment', true, '')
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const choose = (files: FileList | null) => {
    if (!files?.length) return
    const f = files[0]
    if (!/^(image|video)\//.test(f.type)) return toast('Choisissez une photo ou une vidéo')
    if (f.type.startsWith('video') && f.size > 200 * 1024 * 1024) return toast('Vidéo trop lourde (200 Mo maximum)')
    picked.forEach((p) => removePicked(p.id))
    addFiles([f])
  }
  const share = () => {
    if (!item) return toast('Ajoutez d’abord une photo ou une vidéo')
    patchLiveDraft({ kind: 'moment', text: text.trim() })
    navigate('/creer/envoi')
  }
  return (
    <CreateShell title="Nouveau Moment" leading="close" action="Partager" actionDisabled={!item} onAction={share}>
      <div className="bn-moment-studio">
        <div
          className={'bn-moment-studio__stage' + (over ? ' is-over' : '') + (item ? ' has-media' : '')}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files) }}
        >
          {item ? (
            item.kind === 'video'
              ? <video key={item.id} src={item.url} autoPlay muted loop playsInline />
              : <img key={item.id} src={item.url} alt="Aperçu du Moment" />
          ) : (
            <button type="button" className="bn-moment-studio__pick" onClick={() => input.current?.click()}>
              <ImagePlus size={40} strokeWidth={1.4} aria-hidden="true" />
              <strong>Ajouter une photo ou une vidéo</strong>
              <span>Glissez un fichier ici ou cliquez pour parcourir</span>
            </button>
          )}
          {item && text.trim() ? <MomentCaption text={text} /> : null}
          {item ? (
            <div className="bn-moment-studio__tools">
              <button type="button" aria-label="Changer le média" title="Changer le média" onClick={() => input.current?.click()}><ImagePlus size={18} aria-hidden="true" /></button>
              <button type="button" aria-label="Retirer le média" title="Retirer le média" onClick={() => removePicked(item.id)}><X size={18} aria-hidden="true" /></button>
            </div>
          ) : null}
          <input ref={input} type="file" accept="image/*,video/*" hidden onChange={(e) => { choose(e.target.files); e.target.value = '' }} />
        </div>
        <aside className="bn-moment-studio__side">
          <Author />
          <label className="bn-create-compose">
            <span className="bn-create-compose__label">Texte sur le Moment</span>
            <textarea className="bn-create-text" style={{ height: 96 }} maxLength={140} placeholder="Écrivez quelque chose (facultatif)…" value={text} onChange={(e) => setText(e.target.value)} />
            <span className="bn-create-count">{text.length} / 140</span>
          </label>
          {isLive() ? <AiWriter value={text} onChange={(t) => setText(t.slice(0, 140))} kind="moment" /> : null}
          <ul className="bn-moment-studio__facts">
            <li><CircleDashed size={18} aria-hidden="true" /> Visible 24 heures, puis disparaît du fil</li>
            <li><Users size={18} aria-hidden="true" /> Vu par vos abonnés et les visiteurs de votre profil</li>
            <li><Clapperboard size={18} aria-hidden="true" /> Photo ou vidéo · format vertical conseillé</li>
          </ul>
          <button type="button" className="bn-create-btn bn-create-btn--primary bn-moment-studio__share" disabled={!item} onClick={share}>Partager le Moment</button>
        </aside>
      </div>
    </CreateShell>
  )
}

function DemoMomentEditor({ state }: { state?: string }) {
  const [audience, setAudience] = useState<'abonnes' | 'proches'>('abonnes')
  const navigate = useNavigate()
  const picked = usePicked()
  const [layers, setLayers] = useState<string[]>([])
  const [undone, setUndone] = useState<string[]>([])
  const tool = (t: string) => {
    if (t === 'Annuler') {
      if (!layers.length) return toast('Rien à annuler')
      setUndone((u) => [...u, layers[layers.length - 1]])
      return setLayers((l) => l.slice(0, -1))
    }
    if (t === 'Rétablir') {
      if (!undone.length) return toast('Rien à rétablir')
      setLayers((l) => [...l, undone[undone.length - 1]])
      return setUndone((u) => u.slice(0, -1))
    }
    const value = t === 'Texte' ? window.prompt('Texte du Moment') : t === 'Mention' ? window.prompt('Mentionner (@pseudo)', '@') : t === 'Localisation' ? 'Lomé, Togo' : t === 'Sticker' ? '☀️' : t === 'Son' ? '♪ Son original' : '✏️ Dessin'
    if (!value) return
    setLayers((l) => [...l, value])
    setUndone([])
  }
  return (
    <CreateShell status={statusOf.moment[state ?? '']} title="Nouveau Moment" leading="close" action="Partager" onAction={() => {
      if (!(isLive() && !state)) return (setPending({ kind: 'moment', text: layers.join(' · '), media: '/media/creation/rivage.webp' }), navigate('/creer/envoi'))
      if (!picked.length) return navigate('/creer/publication?pour=moment')
      setLiveDraft({ kind: 'moment', text: layers.join(' · ') })
      navigate('/creer/envoi')
    }}>
      <div className="bn-create-editor">
        <div className="bn-create-editor__media">
          <CreateToolbar items={['Texte', 'Dessiner', 'Sticker', 'Mention', 'Localisation', 'Son', 'Annuler', 'Rétablir']} onChange={tool} />
          <div className="bn-create-moment">
            <div className="bn-create-media bn-create-moment__media">
              {isLive() && !state ? (picked.length ? <PickedPreview item={picked[0]} alt="Composition du Moment" /> : <Link to="/creer/publication?pour=moment" className="bn-create-btn bn-create-btn--secondary">Choisir une photo ou une vidéo</Link>) : <img src="/media/creation/rivage.webp" alt="Composition du Moment" />}
              {layers.length ? (
                <div className="bn-create-moment__layers">
                  {layers.map((l, i) => (
                    <span key={i}>{l}</span>
                  ))}
                </div>
              ) : null}
            </div>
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

type Panel = Parameters<typeof CreateStatePanel>[0]
const thumb = '/media/creation/miniature.webp'
const sendingPanels: Record<string, Panel> = {
  '72d-echec': { kind: 'error', title: 'Votre contenu n’a pas pu être publié.', text: 'Connexion interrompue. Texte et tous les médias conservés.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Enregistrer comme brouillon' }, { label: 'Modifier' }] },
  '72e-echec-partiel-du-carrousel': { kind: 'error', title: 'Un média n’a pas pu être envoyé', thumb, text: 'Média 3 · rivage.mov · Format incompatible. Autres médias et texte conservés.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Retirer le média 3' }, { label: 'Modifier' }] },
  '72f-hors-connexion': { kind: 'error', title: 'Vous êtes hors connexion', text: 'Enregistrez votre création comme brouillon pour la reprendre plus tard.', actions: [{ label: 'Enregistrer comme brouillon', primary: true }, { label: 'Réessayer plus tard' }] },
  chargement: { kind: 'loading', title: 'Préparation de votre publication…', thumb, text: 'Optimisation des médias…', progress: true, actions: [{ label: 'Annuler si encore possible', primary: true }] },
}
const abandonPanels: Record<string, Panel> = {
  'echec-de-sauvegarde': { kind: 'error', title: 'Le brouillon n’a pas pu être enregistré', text: 'Restez dans l’éditeur pour conserver vos modifications.', actions: [{ label: 'Réessayer', primary: true }, { label: 'Enregistrer comme brouillon' }, { label: 'Modifier' }] },
  'aucun-changement': { kind: 'info', title: 'Aucune modification à enregistrer', text: 'La création peut être fermée directement.', actions: [{ label: 'Fermer', primary: true }] },
  chargement: { kind: 'loading', title: 'Enregistrement du brouillon…', text: 'Votre création reste dans l’éditeur.', progress: true, actions: [{ label: 'Annuler si encore possible', primary: true }] },
}

/** W-072 — Envoi et résultat commun. */
function Sending({ state }: { state?: string }) {
  const navigate = useNavigate()
  const panel = sendingPanels[state ?? '']
  const [progress, setProgress] = useState(28)
  const [step, setStep] = useState('Optimisation des médias · Création de la miniature')
  const [error, setError] = useState('')
  const live = isLive() && !state && Boolean(getLiveDraft())
  const picked = usePicked()
  const run = () => {
    setError('')
    setProgress(5)
    const d = getLiveDraft()
    publishLiveDraft((p, label) => { setProgress(p); setStep(label) })
      .then(() => {
        toast(d?.kind === 'memo' ? 'Votre Mémo est publié' : d?.kind === 'reel' ? 'Votre Reel est publié' : d?.kind === 'moment' ? 'Votre Moment est partagé' : 'Votre publication est en ligne')
        navigate(d?.kind === 'reel' ? '/reels' : '/home')
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Votre contenu n’a pas pu être publié.'))
  }
  useEffect(() => {
    if (live) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (live || state || window.location.pathname.startsWith('/screen')) return
    const tick = window.setInterval(() => setProgress((p) => Math.min(100, p + 12)), 250)
    const done = window.setTimeout(() => {
      const d = finalizePending()
      toast(d ? (d.kind === 'memo' ? 'Votre Mémo est publié' : d.kind === 'reel' ? 'Votre Reel est publié' : d.kind === 'moment' ? 'Votre Moment est partagé' : 'Votre publication est en ligne') : 'Publication terminée')
      navigate('/home')
    }, 2200)
    return () => {
      window.clearInterval(tick)
      window.clearTimeout(done)
    }
  }, [state, navigate, live])
  if (live && error) {
    return (
      <CreateShell title="Publication" saved="Création conservée · Action requise" bodyClassName="bn-create-paneled">
        <CreateStatePanel kind="error" title="Votre contenu n’a pas pu être publié." text={`${error} Texte et médias conservés.`} actions={[{ label: 'Réessayer', primary: true, onClick: run }, { label: 'Modifier', onClick: () => navigate(-1) }]} />
      </CreateShell>
    )
  }
  if (panel) {
    return (
      <CreateShell title="Publication" saved={panel.kind === 'loading' ? 'Traitement en cours…' : 'Création conservée · Action requise'} bodyClassName="bn-create-paneled">
        <CreateStatePanel {...panel} />
      </CreateShell>
    )
  }
  return (
    <CreateShell title="Publication" bodyClassName="bn-create-centered">
      <div className="bn-create-centered__main" aria-live="polite">
        <Glyph icon={Upload} size={44} />
        <h2 className="bn-create-sending__title">Préparation de votre publication…</h2>
        <div className="bn-create-media bn-create-sending__media">{live ? (picked[0] ? <PickedPreview item={picked[0]} alt="" /> : null) : <img src="/media/creation/rivage.webp" alt="" />}</div>
        <p className="bn-create-sending__step">{step}</p>
        <div className="bn-create-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Progression de l’envoi"><span style={{ width: Math.round((180 / 28) * progress) }} /></div>
        <p className="bn-create-note">Votre texte et vos médias restent conservés.</p>
        <button type="button" className="bn-create-btn bn-create-btn--secondary bn-create-btn--152" onClick={() => navigate(-1)}>Annuler l’envoi</button>
      </div>
    </CreateShell>
  )
}

/** W-073 — Abandon. */
function Abandon({ state }: { state?: string }) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const panel = abandonPanels[state ?? '']
  if (panel) {
    const saved = panel.kind === 'loading' ? 'Traitement en cours…' : panel.kind === 'error' ? 'Création conservée · Action requise' : undefined
    return (
      <CreateShell title="Création en cours" leading="close" saved={saved} bodyClassName="bn-create-paneled">
        <CreateStatePanel {...panel} />
      </CreateShell>
    )
  }
  const saveDraft = async () => {
    if (!isLive()) { toast('Brouillon enregistré'); navigate('/home'); return }
    setSaving(true)
    try { await saveCurrentDraft(); clearPicked(); toast('Brouillon enregistré'); navigate('/brouillons') }
    catch (e) { toast(e instanceof Error ? e.message : 'Le brouillon n’a pas pu être enregistré') }
    finally { setSaving(false) }
  }
  return (
    <CreateShell title="Création en cours" leading="close" bodyClassName="bn-create-centered">
      <div className="bn-create-abandon" role="alertdialog" aria-labelledby="bn-abandon-titre" aria-describedby="bn-abandon-texte">
        <h2 id="bn-abandon-titre">Abandonner cette création ?</h2>
        <p id="bn-abandon-texte" className="bn-create-lead">Vos modifications non enregistrées seront perdues.</p>
        <button type="button" className="bn-create-btn bn-create-btn--primary" autoFocus onClick={() => navigate(-1)}>Continuer à modifier</button>
        <button type="button" className="bn-create-btn bn-create-btn--secondary" disabled={saving} onClick={() => void saveDraft()}>{saving ? 'Enregistrement…' : 'Enregistrer comme brouillon'}</button>
        <button type="button" className="bn-create-abandon__danger" onClick={() => navigate('/home')}>Abandonner</button>
      </div>
    </CreateShell>
  )
}
