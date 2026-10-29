import { useState } from 'react'
import { BadgeCheck, Bookmark, EyeOff, Flag, Heart, MessageCircle, MoreHorizontal, Music, Pause, Play, Send, Share2, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const demoReels = [
  {
    id: 'r1',
    video: 'https://assets.mixkit.co/videos/preview/mixkit-tree-branches-in-the-breeze-1188-large.mp4',
    poster: 'https://picsum.photos/seed/reel-nature/720/1280',
    author: 'Ama Mensah',
    handle: 'amam',
    caption: 'La tranquillité au petit matin sur les collines d’Aburi. Prenez une grande inspiration.',
    music: 'Son original · Ama Mensah — Matin calme',
    likes: '14,8 k',
    comments: '482',
    shares: '1,2 k',
  },
  {
    id: 'r2',
    video: 'https://assets.mixkit.co/videos/preview/mixkit-set-of-plateaus-seen-from-the-sky-in-a-sunset-26070-large.mp4',
    poster: 'https://picsum.photos/seed/reel-sunset/720/1280',
    author: 'Léa Martin',
    handle: 'leamartin',
    caption: 'Vue aérienne sur les plateaux de l’Est. Les lumières chaudes de fin de journée.',
    music: 'Son original · Léa Martin — Horizon doré',
    likes: '28,3 k',
    comments: '915',
    shares: '3,4 k',
  },
]

export function ReelScreen({ id }: { id: number }) {
  const navigate = useNavigate()
  const [playing, setPlaying] = useState(true)
  const [muted, setMuted] = useState(false)
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const [overlay, setOverlay] = useState<'comments' | 'share' | 'menu' | null>(
    id === 33 ? 'comments' : id === 34 ? 'share' : id === 35 ? 'menu' : null
  )
  const [commentsList, setCommentsList] = useState([
    { name: 'Koffi Amah', text: 'Ces couleurs sont absolument saisissantes.', time: '14 min' },
    { name: 'Ali Diallo', text: 'Quel cadrage ! Tu as utilisé un filtre particulier ?', time: '8 min' },
    { name: 'Camille Laurent', text: 'Une vraie sensation d’évasion en quelques secondes 🤍', time: '3 min' },
  ])
  const [draft, setDraft] = useState('')

  const reel = demoReels[0]

  function addComment() {
    if (!draft.trim()) return
    setCommentsList([...commentsList, { name: 'Vous', text: draft.trim(), time: 'À l’instant' }])
    setDraft('')
  }

  return (
    <div className="reel-fullscreen-view" data-screen={`W-${String(id).padStart(3, '0')}`}>
      {/* Conteneur principal du Reel */}
      <div className="reel-viewport">
        {/* Vidéo ou média de fond */}
        <img src={reel.poster} alt={reel.caption} className="reel-media-bg" />

        {/* Contrôle de pause au centre */}
        <button
          className="reel-center-play"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? 'Mettre en pause' : 'Lire'}
        >
          {playing ? <Pause /> : <Play />}
        </button>

        {/* Bouton de son en haut à droite */}
        <button
          className="reel-sound-toggle"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? 'Activer le son' : 'Couper le son'}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>

        {/* Informations auteur et son en bas à gauche */}
        <div className="reel-meta-overlay">
          <div className="reel-author-tag">
            <span className="reel-avatar">{reel.author.slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>{reel.author} <BadgeCheck className="verified-badge" /></strong>
              <span>@{reel.handle}</span>
            </div>
            <button className="reel-follow-btn">Suivre</button>
          </div>
          <p className="reel-caption-text">{reel.caption}</p>
          <div className="reel-music-row">
            <Music className="music-icon" />
            <span className="music-marquee">{reel.music}</span>
          </div>
        </div>

        {/* Barre d'actions latérale droite */}
        <div className="reel-actions-column">
          <button
            className={`reel-action-btn ${liked ? 'active' : ''}`}
            onClick={() => setLiked(!liked)}
            aria-label="J'aime"
          >
            <Heart />
            <small>{liked ? '14,9 k' : reel.likes}</small>
          </button>
          <button
            className="reel-action-btn"
            onClick={() => setOverlay('comments')}
            aria-label="Commentaires"
          >
            <MessageCircle />
            <small>{reel.comments}</small>
          </button>
          <button
            className="reel-action-btn"
            onClick={() => setOverlay('share')}
            aria-label="Partager"
          >
            <Share2 />
            <small>{reel.shares}</small>
          </button>
          <button
            className={`reel-action-btn ${saved ? 'active' : ''}`}
            onClick={() => setSaved(!saved)}
            aria-label="Enregistrer"
          >
            <Bookmark />
            <small>Enreg.</small>
          </button>
          <button
            className="reel-action-btn"
            onClick={() => setOverlay('menu')}
            aria-label="Plus d'options"
          >
            <MoreHorizontal />
          </button>
        </div>

        {/* W-036 : Écran de transition / suggestion de suivant */}
        {id === 36 && (
          <div className="reel-transition-overlay">
            <div className="transition-card">
              <Sparkles className="sparkle-icon" />
              <h3>Reel suivant prêt</h3>
              <p>« Vue aérienne sur les plateaux de l’Est » par Léa Martin</p>
              <button className="next-reel-btn" onClick={() => navigate('/screen/32')}>
                Regarder le Reel suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* W-033 : Volet des commentaires */}
      {(id === 33 || overlay === 'comments') && (
        <div className="reel-sheet-scrim" onClick={() => (id === 33 ? navigate(-1) : setOverlay(null))}>
          <div className="reel-sheet-content" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <header className="sheet-header">
              <h3>Commentaires ({commentsList.length})</h3>
              <button onClick={() => (id === 33 ? navigate(-1) : setOverlay(null))} aria-label="Fermer">
                <X />
              </button>
            </header>
            <div className="sheet-body comments-scroll">
              {commentsList.map((c, i) => (
                <div key={i} className="comment-item">
                  <span className="comment-avatar">{c.name.slice(0, 2).toUpperCase()}</span>
                  <div className="comment-bubble">
                    <strong>{c.name}</strong>
                    <p>{c.text}</p>
                    <small>{c.time} · Répondre</small>
                  </div>
                  <button className="comment-heart"><Heart /></button>
                </div>
              ))}
            </div>
            <div className="sheet-composer">
              <input
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addComment()}
                placeholder="Ajouter un commentaire…"
              />
              <button disabled={!draft.trim()} onClick={addComment}>
                <Send />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* W-034 : Volet de partage */}
      {(id === 34 || overlay === 'share') && (
        <div className="reel-sheet-scrim" onClick={() => (id === 34 ? navigate(-1) : setOverlay(null))}>
          <div className="reel-sheet-content" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <header className="sheet-header">
              <h3>Partager ce Reel</h3>
              <button onClick={() => (id === 34 ? navigate(-1) : setOverlay(null))} aria-label="Fermer">
                <X />
              </button>
            </header>
            <div className="share-recipients-row">
              {['Léa Martin', 'Koffi Amah', 'Ali Diallo', 'Camille Laurent'].map(name => (
                <button key={name} className="share-recipient-chip">
                  <span className="share-avatar">{name.slice(0, 2).toUpperCase()}</span>
                  <small>{name.split(' ')[0]}</small>
                </button>
              ))}
            </div>
            <div className="share-action-list">
              <button className="share-action-item">
                <Share2 /> Partager via les applications
              </button>
              <button className="share-action-item">
                <Bookmark /> Enregistrer dans une collection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* W-035 : Menu contextuel */}
      {(id === 35 || overlay === 'menu') && (
        <div className="reel-sheet-scrim" onClick={() => (id === 35 ? navigate(-1) : setOverlay(null))}>
          <div className="reel-sheet-content reel-menu-content" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="menu-list">
              <button className="menu-item"><Bookmark /> Ajouter à mes favoris</button>
              <button className="menu-item"><EyeOff /> Pas intéressé par ce contenu</button>
              <button className="menu-item danger"><Flag /> Signaler ce Reel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
