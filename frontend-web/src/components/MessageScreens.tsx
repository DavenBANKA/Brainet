import { useState } from 'react'
import { ArrowLeft, BadgeCheck, Check, ChevronRight, FileText, Image, Lock, MessageCircle, Mic, MoreHorizontal, Paperclip, Plus, Search, Send, Shield, Sparkles, Square, Trash2, Upload, UserPlus, Users, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

const demoConversations = [
  { id: 'cv1', name: 'Léa Martin', handle: 'leamartin', lastMsg: 'Tu as pu jeter un œil aux photos de la côte ?', time: '14:28', unread: 2 },
  { id: 'cv2', name: 'Koffi Amah', handle: 'koffi.amah', lastMsg: 'On se retrouve sur le groupe d’architecture tout à l’heure.', time: '11:05', unread: 0 },
  { id: 'cv3', name: 'Ama Mensah', handle: 'amam', lastMsg: 'Merci pour ton retour sur le dernier Combiné !', time: 'Hier', unread: 0 },
]

const demoGroups = [
  { id: 'g1', name: 'Projet Documentaire 2026', desc: 'Coordination du tournage et partage des rushes préliminaires.', members: 6, isPrivate: true },
  { id: 'g2', name: 'Design Graphique Francophone', desc: 'Retours créatifs, typographies et inspirations collectives.', members: 18, isPrivate: true },
]

const demoCommunities = [
  { id: 'cm1', name: 'Photographes d’Afrique de l’Ouest', desc: 'Le lieu de rencontre de la photographie contemporaine ouest-africaine.', members: 4820, joined: true },
  { id: 'cm2', name: 'Jeunes Créateurs & Innovateurs', desc: 'Partage de projets, opportunités et mentorat entre pairs.', members: 12400, joined: false },
]

export function MessageScreen({ id }: { id: number }) {
  const navigate = useNavigate()
  const [messages, setMessages] = useState([
    { id: 'm1', fromMe: false, text: 'Bonjour ! Tu as pu voir la dernière série de photos sur le Ghana ?', time: '14:15' },
    { id: 'm2', fromMe: true, text: 'Oui absolument, les contrastes au lever du soleil sont incroyables !', time: '14:18' },
    { id: 'm3', fromMe: false, text: 'Merci beaucoup ! Je pense publier le format Combiné complet demain.', time: '14:28' },
  ])
  const [draft, setDraft] = useState('')
  const [recording, setRecording] = useState(false)
  const [voiceSeconds, setVoiceSeconds] = useState(0)
  const [showAttach, setShowAttach] = useState(id === 42)
  const [showOptions, setShowOptions] = useState(id === 41 || id === 51)
  const [query, setQuery] = useState('')

  function sendText() {
    if (!draft.trim()) return
    setMessages([...messages, { id: String(Date.now()), fromMe: true, text: draft.trim(), time: 'À l’instant' }])
    setDraft('')
  }

  // W-037 : Hub Messagerie & Espaces
  if (id === 37) {
    return (
      <div className="msg-hub" data-screen="W-037">
        <header className="msg-hub-header">
          <h2>Messagerie & Espaces</h2>
          <p>Choisissez l'espace dans lequel vous souhaitez échanger.</p>
        </header>
        <div className="msg-hub-grid">
          <div className="msg-hub-card" onClick={() => navigate('/screen/38')}>
            <div className="hub-card-icon"><MessageCircle /></div>
            <h3>Conversations privées</h3>
            <p>Discussions en tête-à-tête avec vos contacts et créateurs.</p>
            <span className="hub-card-action">Ouvrir <ChevronRight /></span>
          </div>
          <div className="msg-hub-card" onClick={() => navigate('/screen/45')}>
            <div className="hub-card-icon"><Lock /></div>
            <h3>Groupes privés</h3>
            <p>Espaces collaboratifs fermés sur invitation uniquement.</p>
            <span className="hub-card-action">Ouvrir <ChevronRight /></span>
          </div>
          <div className="msg-hub-card" onClick={() => navigate('/screen/53')}>
            <div className="hub-card-icon"><Users /></div>
            <h3>Communautés publiques</h3>
            <p>Grands espaces d'échange ouverts autour de passions communes.</p>
            <span className="hub-card-action">Ouvrir <ChevronRight /></span>
          </div>
        </div>
      </div>
    )
  }

  // W-038 : Liste des conversations privées
  if (id === 38) {
    return (
      <div className="msg-list-view" data-screen="W-038">
        <div className="msg-top-bar">
          <button className="back-link" onClick={() => navigate('/screen/37')}><ArrowLeft /> Retour</button>
          <h2>Discussions privées</h2>
          <button className="action-pill-btn" onClick={() => navigate('/screen/39')}><Plus /> Nouvelle</button>
        </div>
        <div className="msg-search-box">
          <Search />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une discussion…" />
        </div>
        <div className="conversations-flow">
          {demoConversations.map(c => (
            <div key={c.id} className="conversation-row" onClick={() => navigate('/screen/40')}>
              <div className="conv-avatar">{c.name.slice(0, 2).toUpperCase()}</div>
              <div className="conv-details">
                <div className="conv-title-row">
                  <strong>{c.name}</strong>
                  <time>{c.time}</time>
                </div>
                <p>{c.lastMsg}</p>
              </div>
              {c.unread > 0 && <span className="unread-bubble">{c.unread}</span>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // W-039 : Nouvelle conversation
  if (id === 39) {
    return (
      <div className="msg-new-view" data-screen="W-039">
        <header className="msg-top-bar">
          <button className="back-link" onClick={() => navigate('/screen/38')}><ArrowLeft /> Annuler</button>
          <h2>Nouveau message</h2>
        </header>
        <div className="msg-search-box">
          <Search />
          <input autoFocus placeholder="Tapez le nom ou pseudo d'un membre…" />
        </div>
        <div className="suggestions-list">
          <span className="section-title">Abonnements récents</span>
          {['Léa Martin', 'Koffi Amah', 'Ama Mensah', 'Ali Diallo'].map(name => (
            <div key={name} className="contact-select-row" onClick={() => navigate('/screen/40')}>
              <div className="conv-avatar">{name.slice(0, 2).toUpperCase()}</div>
              <div>
                <strong>{name} <BadgeCheck className="verified-badge" /></strong>
                <small>@{name.toLowerCase().replace(' ', '.')}</small>
              </div>
              <ChevronRight className="arrow-icon" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  // W-040 à W-044 : Fil de discussion direct, options, pièces jointes, vocal, galerie
  if (id >= 40 && id <= 44) {
    return (
      <div className="chat-fullscreen-frame" data-screen={`W-${String(id).padStart(3, '0')}`}>
        {/* En-tête de la discussion */}
        <header className="chat-header">
          <button className="chat-back-btn" onClick={() => navigate('/screen/38')}><ArrowLeft /></button>
          <div className="chat-user-info">
            <span className="conv-avatar">LM</span>
            <div>
              <strong>Léa Martin <BadgeCheck className="verified-badge" /></strong>
              <small>En ligne il y a 10 min</small>
            </div>
          </div>
          <div className="chat-header-actions">
            <button onClick={() => navigate('/screen/44')} title="Médias partagés"><Image /></button>
            <button onClick={() => setShowOptions(!showOptions)} title="Options"><MoreHorizontal /></button>
          </div>
        </header>

        {/* W-041 : Menu d'options déroulant */}
        {(id === 41 || showOptions) && (
          <div className="chat-options-dropdown">
            <button className="opt-item"><Shield /> Afficher le profil</button>
            <button className="opt-item"><Lock /> Verrouiller la conversation</button>
            <button className="opt-item danger"><Trash2 /> Supprimer la conversation</button>
          </div>
        )}

        {/* W-044 : Galerie des médias partagés */}
        {id === 44 ? (
          <div className="chat-media-gallery">
            <h3>Médias partagés avec Léa</h3>
            <div className="gallery-grid">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <img key={i} src={`https://picsum.photos/seed/chat-med-${i}/400/400`} alt="Média partagé" />
              ))}
            </div>
          </div>
        ) : (
          /* Fil des messages */
          <div className="chat-messages-container">
            {messages.map(m => (
              <div key={m.id} className={`chat-bubble-row ${m.fromMe ? 'outgoing' : 'incoming'}`}>
                <div className="bubble-content">
                  <p>{m.text}</p>
                  <time>{m.time}</time>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* W-042 : Sélecteur de pièces jointes */}
        {(id === 42 || showAttach) && (
          <div className="attachment-tray">
            <button className="attach-type-btn"><Image /><span>Photos & Vidéos</span></button>
            <button className="attach-type-btn"><FileText /><span>Document PDF</span></button>
            <button className="attach-type-btn"><Users /><span>Partager contact</span></button>
          </div>
        )}

        {/* W-043 : Zone d'enregistrement vocal ou composeur normal */}
        {id === 43 || recording ? (
          <div className="voice-recorder-bar">
            <div className="voice-waveform"><span className="pulse-dot" /> Enregistrement audio en cours…</div>
            <button className="cancel-record-btn" onClick={() => setRecording(false)}><X /></button>
            <button className="send-record-btn" onClick={() => {
              setMessages([...messages, { id: String(Date.now()), fromMe: true, text: '🎵 Message vocal (0:14)', time: 'À l’instant' }])
              setRecording(false)
            }}><Send /></button>
          </div>
        ) : (
          <footer className="chat-composer-bar">
            <button className="composer-tool-btn" onClick={() => setShowAttach(!showAttach)}><Paperclip /></button>
            <input
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendText()}
              placeholder="Écrire un message privé…"
            />
            <button className="composer-tool-btn" onClick={() => setRecording(true)}><Mic /></button>
            <button className="composer-send-btn" disabled={!draft.trim()} onClick={sendText}><Send /></button>
          </footer>
        )}
      </div>
    )
  }

  // W-045 à W-052 : Groupes Privés
  if (id >= 45 && id <= 52) {
    const group = demoGroups[0]
    return (
      <div className="spaces-container" data-screen={`W-${String(id).padStart(3, '0')}`}>
        <div className="msg-top-bar">
          <button className="back-link" onClick={() => navigate('/screen/37')}><ArrowLeft /> Espaces</button>
          <h2>{id === 46 ? 'Créer un groupe' : group.name}</h2>
          {id === 45 && <button className="action-pill-btn" onClick={() => navigate('/screen/46')}><Plus /> Nouveau</button>}
        </div>

        {id === 46 ? (
          /* W-046 : Création de groupe */
          <div className="space-create-form">
            <div className="space-cover-upload"><Upload /><p>Ajouter une photo de groupe</p></div>
            <label>Nom du groupe<input placeholder="Ex : Collectif Photo Ouest" /></label>
            <label>Description (facultative)<textarea placeholder="Décrivez l'objectif de ce groupe fermé…" /></label>
            <button className="primary-space-btn" onClick={() => navigate('/screen/47')}>Créer le groupe privé</button>
          </div>
        ) : id === 48 ? (
          /* W-048 : Infos du groupe */
          <div className="space-info-card">
            <div className="space-badge-icon"><Lock /></div>
            <h3>{group.name}</h3>
            <p>{group.desc}</p>
            <div className="space-stats-row"><span>{group.members} membres</span> · <span>Groupe fermé</span></div>
            <div className="space-actions-list">
              <button onClick={() => navigate('/screen/49')}><Users /> Voir la liste des membres</button>
              <button onClick={() => navigate('/screen/50')}><UserPlus /> Inviter de nouveaux membres</button>
              <button onClick={() => navigate('/screen/51')}><Shield /> Paramètres d'administration</button>
              <button className="danger" onClick={() => navigate('/screen/52')}><Trash2 /> Quitter le groupe</button>
            </div>
          </div>
        ) : id === 52 ? (
          /* W-052 : Quitter le groupe */
          <div className="confirm-quit-card">
            <h3>Quitter « {group.name} » ?</h3>
            <p>Vous ne pourrez plus voir les messages de ce groupe ni y participer à moins d'y être réinvité.</p>
            <button className="danger-btn" onClick={() => navigate('/screen/45')}>Quitter définitivement</button>
            <button className="cancel-btn" onClick={() => navigate(-1)}>Annuler</button>
          </div>
        ) : (
          /* W-047 : Fil du groupe */
          <div className="group-feed-view">
            <div className="group-banner-header" onClick={() => navigate('/screen/48')}>
              <div className="group-icon-circle"><Lock /></div>
              <div>
                <strong>{group.name}</strong>
                <small>{group.members} membres · Cliquez pour voir les infos</small>
              </div>
            </div>
            <div className="chat-messages-container">
              <div className="chat-bubble-row incoming">
                <div className="bubble-content">
                  <small>Koffi Amah</small>
                  <p>Bienvenue à tous dans cet espace de travail partagé !</p>
                  <time>10:14</time>
                </div>
              </div>
            </div>
            <footer className="chat-composer-bar">
              <input placeholder="Partager une mise à jour avec le groupe…" />
              <button className="composer-send-btn"><Send /></button>
            </footer>
          </div>
        )}
      </div>
    )
  }

  // W-053 à W-059 : Communautés Publiques
  const community = demoCommunities[0]
  return (
    <div className="spaces-container" data-screen={`W-${String(id).padStart(3, '0')}`}>
      <div className="msg-top-bar">
        <button className="back-link" onClick={() => navigate('/screen/37')}><ArrowLeft /> Espaces</button>
        <h2>{id === 54 ? 'Nouvelle communauté' : community.name}</h2>
        {id === 53 && <button className="action-pill-btn" onClick={() => navigate('/screen/54')}><Plus /> Créer</button>}
      </div>

      {id === 54 ? (
        /* W-054 : Création d'une communauté publique */
        <div className="space-create-form">
          <div className="space-cover-upload"><Sparkles /><p>Ajouter une bannière de communauté</p></div>
          <label>Nom de la communauté<input placeholder="Ex : Cinéma Indépendant Africain" /></label>
          <label>Description publique<textarea placeholder="Présentez les thèmes abordés et les règles de bienveillance…" /></label>
          <button className="primary-space-btn" onClick={() => navigate('/screen/55')}>Lancer la communauté</button>
        </div>
      ) : id === 55 ? (
        /* W-055 : Fiche de présentation communauté */
        <div className="community-presentation-view">
          <div className="community-hero-banner">
            <Users className="hero-icon" />
            <h2>{community.name}</h2>
            <span>{community.members.toLocaleString('fr-FR')} membres actifs</span>
          </div>
          <p className="community-manifesto">{community.desc}</p>
          <div className="community-primary-actions">
            <button className="join-active-btn" onClick={() => navigate('/screen/56')}>Entrer dans le fil</button>
            <button className="rules-btn" onClick={() => navigate('/screen/57')}>Règles & Charte</button>
          </div>
        </div>
      ) : id === 59 ? (
        /* W-059 : Quitter la communauté */
        <div className="confirm-quit-card">
          <h3>Se désabonner de « {community.name} » ?</h3>
          <p>Vous ne recevrez plus les notifications de cette communauté dans votre fil.</p>
          <button className="danger-btn" onClick={() => navigate('/screen/53')}>Confirmer le départ</button>
          <button className="cancel-btn" onClick={() => navigate(-1)}>Annuler</button>
        </div>
      ) : (
        /* W-056 : Fil de discussion de la communauté */
        <div className="group-feed-view">
          <div className="group-banner-header" onClick={() => navigate('/screen/55')}>
            <div className="group-icon-circle"><Users /></div>
            <div>
              <strong>{community.name}</strong>
              <small>{community.members} membres · Communauté publique</small>
            </div>
          </div>
          <div className="chat-messages-container">
            <div className="chat-bubble-row incoming">
              <div className="bubble-content">
                <small>Ama Mensah</small>
                <p>Nouveau sujet ouvert : Quel est votre matériel préféré pour les portraits en extérieur ?</p>
                <time>11:20</time>
              </div>
            </div>
          </div>
          <footer className="chat-composer-bar">
            <input placeholder="Écrire à la communauté…" />
            <button className="composer-send-btn"><Send /></button>
          </footer>
        </div>
      )}
    </div>
  )
}
