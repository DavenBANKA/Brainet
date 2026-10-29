import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bell,
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Compass,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Flag,
  Globe,
  Grid,
  Heart,
  HelpCircle,
  Image,
  Key,
  Layers,
  Link as LinkIcon,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Mic,
  Moon,
  MoreHorizontal,
  Music,
  Paperclip,
  Pause,
  Phone,
  Play,
  Plus,
  QrCode,
  Repeat2,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldAlert,
  Smartphone,
  Smile,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
  Video,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import {
  mockFeedPosts,
  mockMoments,
  mockReels,
  mockSuggestions,
  mockTrending,
  type MockMoment,
  type MockPost
} from '../data/mockData'
import { api, authToken, clearSession, getSessionUser, persistSession } from '../lib/api'

/* ========================================================
   GLOBAL TOAST COMPONENT
   ======================================================== */
function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="prod-toast-bubble" role="status">
      <Sparkles size={16} color="#60a5fa" />
      <span>{message}</span>
    </div>
  )
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .map(x => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <span className="prod-avatar-circle" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>
      {initials}
    </span>
  )
}

function Verified() {
  return <BadgeCheck size={16} className="prod-verified-icon" />
}

function mediaUrls(post?: MockPost): string[] {
  if (!post?.media_url) return []
  if (Array.isArray(post.media_url)) return post.media_url
  try {
    const parsed = JSON.parse(post.media_url)
    if (Array.isArray(parsed)) return parsed
    if (Array.isArray(parsed?.urls)) return parsed.urls
    if (parsed?.mediaUrl) return [parsed.mediaUrl]
  } catch {
    // raw URL
  }
  return [post.media_url]
}

/* ========================================================
   POST CARD COMPONENT (W-013 à W-024)
   ======================================================== */
function PostCard({
  post,
  onOpenMedia,
  onOpenComments,
  onOpenShare,
  onEdit,
  onDelete,
  onReport,
  onToast
}: {
  post: MockPost
  onOpenMedia?: (url: string) => void
  onOpenComments?: (post: MockPost) => void
  onOpenShare?: (post: MockPost) => void
  onEdit?: (post: MockPost) => void
  onDelete?: (post: MockPost) => void
  onReport?: (post: MockPost) => void
  onToast?: (msg: string) => void
}) {
  const navigate = useNavigate()
  const [liked, setLiked] = useState(Boolean(post.is_liked))
  const [likesCount, setLikesCount] = useState(post.likes_count)
  const [saved, setSaved] = useState(Boolean(post.is_bookmarked))
  const [slide, setSlide] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)

  const urls = mediaUrls(post)

  const handleLike = () => {
    const next = !liked
    setLiked(next)
    setLikesCount(prev => prev + (next ? 1 : -1))
    api(`/social/posts/${post.id}/like`, { method: 'POST', token: authToken() }).catch(() => {})
  }

  const handleSave = () => {
    const next = !saved
    setSaved(next)
    if (onToast) onToast(next ? 'Enregistré dans vos favoris' : 'Retiré des favoris')
    api('/favorites/toggle', { method: 'POST', token: authToken(), body: JSON.stringify({ itemId: post.id }) }).catch(() => {})
  }

  const handleRepost = () => {
    if (onToast) onToast('Publication republiée sur votre profil')
    api(`/social/posts/${post.id}/repost`, { method: 'POST', token: authToken() }).catch(() => {})
  }

  return (
    <article className="post-card" id={`post-${post.id}`}>
      {/* Post Header */}
      <header>
        <div className="post-author-chip" onClick={() => navigate(`/profile/${post.author.handle.replace('@', '')}`)}>
          <Avatar name={post.author.name} size={42} />
          <div>
            <strong>
              {post.author.name} {post.author.verified && <Verified />}
            </strong>
            <span>{post.author.handle} · Il y a 2 h</span>
          </div>
        </div>
        <button className="post-menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Plus d’options">
          <MoreHorizontal size={18} />
        </button>
      </header>

      {/* Caption Text */}
      {post.content && <p className="post-caption-text">{post.content}</p>}

      {/* Format Combiné Preview Card (W-017) */}
      {post.media_type === 'combined' && (
        <div className="combined-preview" onClick={() => navigate('/combined')}>
          <span>FORMAT COMBINÉ · 3 PARTIES</span>
          <h3>Ce qui nous inspire aujourd’hui</h3>
          <div>
            Post photo <ChevronRight size={14} /> Mémo texte <ChevronRight size={14} /> Post photo
          </div>
        </div>
      )}

      {/* Media Carousel or Image Lightbox Trigger (W-016) */}
      {post.media_type !== 'combined' && urls.length > 0 && (
        <div className="post-carousel">
          <img
            src={urls[slide]}
            alt={`Média ${slide + 1}`}
            className="post-media"
            onClick={() => onOpenMedia && onOpenMedia(urls[slide])}
          />
          {urls.length > 1 && (
            <>
              <button
                className="carousel-arrow left"
                onClick={(e) => {
                  e.stopPropagation()
                  setSlide((slide - 1 + urls.length) % urls.length)
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="carousel-arrow right"
                onClick={(e) => {
                  e.stopPropagation()
                  setSlide((slide + 1) % urls.length)
                }}
              >
                <ChevronRight size={18} />
              </button>
              <span className="carousel-count">
                {slide + 1} / {urls.length}
              </span>
            </>
          )}
        </div>
      )}

      {/* Post Action Buttons */}
      <div className="post-actions">
        <button className={liked ? 'selected' : ''} onClick={handleLike} title="J’aime">
          <Heart size={18} />
          <span>{likesCount}</span>
        </button>

        <button onClick={() => onOpenComments && onOpenComments(post)} title="Commentaires">
          <MessageCircle size={18} />
          <span>{post.comments_count}</span>
        </button>

        <button onClick={handleRepost} title="Republier">
          <Repeat2 size={18} />
          <span>{post.reposts_count || 0}</span>
        </button>

        <button onClick={() => onOpenShare && onOpenShare(post)} title="Partager">
          <Share2 size={18} />
        </button>

        <button className={saved ? 'save-action selected' : 'save-action'} onClick={handleSave} title="Enregistrer">
          <Bookmark size={18} />
        </button>
      </div>

      {/* Menu dropdown (W-021) */}
      {menuOpen && (
        <div className="post-dropdown-menu">
          <button onClick={() => { handleSave(); setMenuOpen(false); }}>
            <Bookmark size={15} /> {saved ? 'Retirer des favoris' : 'Enregistrer la publication'}
          </button>
          <button onClick={() => { onOpenShare && onOpenShare(post); setMenuOpen(false); }}>
            <Share2 size={15} /> Partager via...
          </button>
          <button onClick={() => { onEdit && onEdit(post); setMenuOpen(false); }}>
            <Sparkles size={15} /> Modifier la publication
          </button>
          <button className="danger" onClick={() => { onDelete && onDelete(post); setMenuOpen(false); }}>
            <Trash2 size={15} /> Supprimer la publication
          </button>
          <button className="danger" onClick={() => { onReport && onReport(post); setMenuOpen(false); }}>
            <Flag size={15} /> Signaler ce contenu
          </button>
        </div>
      )}
    </article>
  )
}

/* ========================================================
   1. FEED PAGE (Accueil Brainet · W-013 à W-025)
   ======================================================== */
export function FeedPage({ initialScreen }: { initialScreen?: number }) {
  const navigate = useNavigate()
  const [feedTab, setFeedTab] = useState<'forYou' | 'following' | 'combined'>('forYou')
  const [posts, setPosts] = useState<MockPost[]>(mockFeedPosts)
  const [activeStory, setActiveStory] = useState<MockMoment | null>(null)
  const [activeMediaUrl, setActiveMediaUrl] = useState<string | null>(null)
  const [commentPost, setCommentPost] = useState<MockPost | null>(null)
  const [sharePost, setSharePost] = useState<MockPost | null>(null)
  const [editingPost, setEditingPost] = useState<MockPost | null>(null)
  const [deletingPost, setDeletingPost] = useState<MockPost | null>(null)
  const [reportingPost, setReportingPost] = useState<MockPost | null>(null)
  const [showLogoMenu, setShowLogoMenu] = useState(false)
  const [reportReason, setReportReason] = useState('Contenu inapproprié')
  const [editCaption, setEditCaption] = useState('')
  const [commentDraft, setCommentDraft] = useState('')
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  const [commentsList, setCommentsList] = useState([
    { id: 'c1', user: 'Ali Mensah', text: 'Magnifique composition, la lumière est parfaite !', time: 'Il y a 40 min', replies: [{ id: 'r1', user: 'Ama Lawson', text: 'Totalement d’accord, cette côte est magique.' }] },
    { id: 'c2', user: 'Ama Lawson', text: 'J’adore les couleurs douces du matin.', time: 'Il y a 20 min', replies: [] }
  ])

  useEffect(() => {
    if (initialScreen === 14) setShowLogoMenu(true)
    if (initialScreen === 16) setActiveMediaUrl(mockFeedPosts[0].media_url?.[0] || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80')
    if (initialScreen === 18) setCommentPost(mockFeedPosts[0])
    if (initialScreen === 19) { setCommentPost(mockFeedPosts[0]); setReplyTo('Ali Mensah'); }
    if (initialScreen === 20) setSharePost(mockFeedPosts[0])
    if (initialScreen === 22) { setEditingPost(mockFeedPosts[0]); setEditCaption(mockFeedPosts[0].content); }
    if (initialScreen === 23) setDeletingPost(mockFeedPosts[0])
    if (initialScreen === 24) setReportingPost(mockFeedPosts[0])
    if (initialScreen === 25) setActiveStory(mockMoments[0])
  }, [initialScreen])

  useEffect(() => {
    api<MockPost[]>('/social/feed')
      .then(data => { if (data && data.length) setPosts(data) })
      .catch(() => setPosts(mockFeedPosts))
  }, [])

  const filteredPosts = useMemo(() => {
    if (feedTab === 'combined') return posts.filter(p => p.media_type === 'combined')
    if (feedTab === 'following') return posts.slice(0, 2)
    return posts
  }, [posts, feedTab])

  const handleAddComment = () => {
    if (!commentDraft.trim()) return
    const newC = {
      id: `c-${Date.now()}`,
      user: 'Camille Laurent',
      text: replyTo ? `@${replyTo} ${commentDraft.trim()}` : commentDraft.trim(),
      time: 'À l’instant',
      replies: []
    }
    setCommentsList([...commentsList, newC])
    setCommentDraft('')
    setReplyTo(null)
    showToast('Commentaire publié')
  }

  const handleSaveEdit = () => {
    if (editingPost) {
      setPosts(posts.map(p => p.id === editingPost.id ? { ...p, content: editCaption } : p))
      setEditingPost(null)
      showToast('Publication modifiée avec succès')
    }
  }

  const handleConfirmDelete = () => {
    if (deletingPost) {
      setPosts(posts.filter(p => p.id !== deletingPost.id))
      setDeletingPost(null)
      showToast('Publication supprimée')
    }
  }

  return (
    <AppShell>
      <Toast message={toast} />

      {/* Feed Sub-Header Tabs & Logo Menu (W-014 & W-015) */}
      <div className="prod-feed-tabs-bar">
        <button
          className={`prod-feed-tab ${feedTab === 'forYou' ? 'active' : ''}`}
          onClick={() => setFeedTab('forYou')}
        >
          Pour vous
        </button>
        <button
          className={`prod-feed-tab ${feedTab === 'following' ? 'active' : ''}`}
          onClick={() => setFeedTab('following')}
        >
          Abonnements
        </button>
        <button
          className={`prod-feed-tab ${feedTab === 'combined' ? 'active' : ''}`}
          onClick={() => setFeedTab('combined')}
        >
          Format Combiné
        </button>
        <button
          className="prod-feed-tab-menu"
          onClick={() => setShowLogoMenu(!showLogoMenu)}
          aria-label="Options du fil"
          style={{ width: 44, display: 'grid', placeItems: 'center', background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}
        >
          <ChevronDown size={18} />
        </button>
      </div>

      {/* Logo Dropdown Menu (W-014) */}
      {showLogoMenu && (
        <div className="figma-logo-menu" style={{ margin: '8px 20px', padding: 8, background: '#141414', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)' }}>
          <button style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'transparent', border: 0, color: '#fff', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => { navigate('/profile?tab=saved'); setShowLogoMenu(false); }}>
            <Bookmark size={16} /> Mes publications favorites
          </button>
          <button style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'transparent', border: 0, color: '#93c5fd', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => { navigate('/settings?section=badge'); setShowLogoMenu(false); }}>
            <BadgeCheck size={16} /> Souscrire au Badge Brainet
          </button>
        </div>
      )}

      {/* Stories / Moments Horizontal Bar (W-013) */}
      <section className="moments no-scrollbar">
        <button className="moment add" onClick={() => navigate('/create?format=moment')}>
          <span><Plus size={22} /></span>
          <small>Votre Moment</small>
        </button>
        {mockMoments.map((m) => (
          <div className="moment" key={m.id} onClick={() => setActiveStory(m)}>
            <span><img src={m.image} alt={m.name} /></span>
            <small>{m.name.split(' ')[0]}</small>
          </div>
        ))}
      </section>

      {/* Feed Posts List */}
      <div className="prod-feed-stream">
        {filteredPosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onOpenMedia={(url) => setActiveMediaUrl(url)}
            onOpenComments={(p) => setCommentPost(p)}
            onOpenShare={(p) => setSharePost(p)}
            onEdit={(p) => { setEditingPost(p); setEditCaption(p.content); }}
            onDelete={(p) => setDeletingPost(p)}
            onReport={(p) => setReportingPost(p)}
            onToast={showToast}
          />
        ))}
      </div>

      {/* IN-SITU MODAL 1: Fullscreen Media Lightbox (W-016) */}
      {activeMediaUrl && (
        <div className="prod-lightbox-overlay" onClick={() => setActiveMediaUrl(null)}>
          <button className="prod-lightbox-close" onClick={() => setActiveMediaUrl(null)}>
            <X size={24} />
          </button>
          <img
            src={activeMediaUrl}
            alt="Plein écran"
            className="prod-lightbox-image"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* IN-SITU MODAL 2: Story Viewer with Animated Progress Bar (W-025) */}
      {activeStory && (
        <div className="prod-story-overlay" onClick={() => setActiveStory(null)}>
          <div className="prod-story-stage" onClick={(e) => e.stopPropagation()}>
            <div className="prod-story-progress-bar">
              <span className="prod-story-progress-fill" />
            </div>
            <header className="prod-story-header">
              <img src={activeStory.avatar} alt={activeStory.name} className="prod-story-author-avatar" />
              <strong>{activeStory.name}</strong>
              <small>Il y a 3h</small>
              <button className="prod-story-close-btn" onClick={() => setActiveStory(null)}>
                <X size={20} />
              </button>
            </header>
            <img src={activeStory.image} alt={activeStory.name} className="prod-story-full-img" />
            <footer className="prod-story-footer">
              <input type="text" placeholder={`Répondre à ${activeStory.name.split(' ')[0]}...`} />
              <button className="prod-story-heart-btn" onClick={() => showToast('J’aime envoyé !')}><Heart size={20} /></button>
              <button className="prod-story-send-btn" onClick={() => { showToast(`Message envoyé à ${activeStory.name}`); setActiveStory(null); }}><Send size={18} /></button>
            </footer>
          </div>
        </div>
      )}

      {/* IN-SITU MODAL 3: Comments & Nested Replies Drawer (W-018 & W-019) */}
      {commentPost && (
        <div className="prod-sheet-backdrop" onClick={() => setCommentPost(null)}>
          <div className="prod-comments-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="prod-drawer-handle" />
            <header className="prod-drawer-header">
              <h3>Commentaires ({commentsList.length})</h3>
              <button onClick={() => setCommentPost(null)}><X size={18} /></button>
            </header>
            <div className="prod-comments-scroll">
              {commentsList.map((c) => (
                <div key={c.id} className="prod-comment-bubble">
                  <Avatar name={c.user} size={36} />
                  <div className="prod-comment-body">
                    <strong>{c.user}</strong>
                    <p>{c.text}</p>
                    <small onClick={() => setReplyTo(c.user)}>{c.time} · <strong>Répondre</strong></small>
                    {c.replies?.map((r) => (
                      <div key={r.id} style={{ marginTop: 8, paddingLeft: 12, borderLeft: '2px solid rgba(255,255,255,0.1)' }}>
                        <strong style={{ fontSize: 12 }}>{r.user}</strong>
                        <p style={{ fontSize: 12, margin: '2px 0' }}>{r.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {replyTo && (
              <div style={{ padding: '4px 20px', background: '#1c1c1c', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span>Réponse à <strong>@{replyTo}</strong></span>
                <button onClick={() => setReplyTo(null)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={14} /></button>
              </div>
            )}
            <footer className="prod-comment-compose-bar">
              <input
                type="text"
                placeholder={replyTo ? `Répondre à @${replyTo}...` : 'Ajouter un commentaire constructif...'}
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                autoFocus
              />
              <button onClick={handleAddComment} disabled={!commentDraft.trim()}>
                <Send size={18} />
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* IN-SITU MODAL 4: Share Sheet (W-020) */}
      {sharePost && (
        <div className="prod-sheet-backdrop" onClick={() => setSharePost(null)}>
          <div className="prod-share-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="prod-drawer-handle" />
            <h3>Partager cette publication</h3>
            <div className="prod-share-options">
              <button onClick={() => { navigator.clipboard.writeText(window.location.origin + '/post/' + sharePost.id); showToast('Lien copié dans le presse-papier !'); setSharePost(null); }}>
                <Copy size={18} /> Copier le lien
              </button>
              <button onClick={() => { if (navigator.share) navigator.share({ title: 'Brainet', url: window.location.href }); else showToast('Partage ouvert'); setSharePost(null); }}>
                <Share2 size={18} /> Partager via une application...
              </button>
              <button onClick={() => { navigate('/messages'); setSharePost(null); }}>
                <MessageCircle size={18} /> Envoyer en message privé
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IN-SITU MODAL 5: Edit Post Dialog (W-022) */}
      {editingPost && (
        <div className="prod-sheet-backdrop" onClick={() => setEditingPost(null)}>
          <div className="figma-dialog" onClick={(e) => e.stopPropagation()} style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 480, width: '100%' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>Modifier la publication</h3>
            <textarea
              rows={4}
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              style={{ width: '100%', background: '#090909', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, padding: 12, color: '#fff', fontSize: 14 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button onClick={() => setEditingPost(null)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={handleSaveEdit} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 18px', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* IN-SITU MODAL 6: Delete Confirmation Dialog (W-023) */}
      {deletingPost && (
        <div className="prod-sheet-backdrop" onClick={() => setDeletingPost(null)}>
          <div className="figma-confirm" onClick={(e) => e.stopPropagation()} style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(239,68,68,0.3)', maxWidth: 420, width: '100%', textAlign: 'center' }}>
            <CircleAlert size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Supprimer cette publication ?</h3>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', margin: '0 0 20px' }}>Cette action est irréversible. Les commentaires et réactions associés seront également effacés.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setDeletingPost(null)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 18px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={handleConfirmDelete} style={{ background: '#ef4444', border: 0, color: '#fff', padding: '8px 20px', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>Supprimer</button>
            </div>
          </div>
        </div>
      )}

      {/* IN-SITU MODAL 7: Report Post Dialog (W-024) */}
      {reportingPost && (
        <div className="prod-sheet-backdrop" onClick={() => setReportingPost(null)}>
          <div className="figma-report" onClick={(e) => e.stopPropagation()} style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 460, width: '100%' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>Pourquoi signalez-vous cette publication ?</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              {['Contenu inapproprié ou explicite', 'Harcèlement ou intimidation', 'Fausses informations', 'Spam ou publicité abusive', 'Violation de droits d’auteur'].map((r) => (
                <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, cursor: 'pointer' }}>
                  <input type="radio" name="report" checked={reportReason === r} onChange={() => setReportReason(r)} />
                  {r}
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setReportingPost(null)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={() => { showToast(`Signalement enregistré pour « ${reportReason} »`); setReportingPost(null); }} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 18px', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Envoyer le signalement</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}

/* ========================================================
   2. EXPLORE PAGE (Explorer, Recherche & Découverte · W-026 à W-031)
   ======================================================== */
export function ExplorePage({ initialScreen }: { initialScreen?: number }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'tout' | 'publications' | 'personnes' | 'communautes' | 'tendances'>('tout')
  const [activeMediaUrl, setActiveMediaUrl] = useState<string | null>(null)
  const [followedMap, setFollowedMap] = useState<Record<string, boolean>>({})
  const [joinedCommunities, setJoinedCommunities] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (initialScreen === 27) setQuery('Léa Martin')
    if (initialScreen === 28) setActiveTab('publications')
    if (initialScreen === 29) setActiveTab('personnes')
    if (initialScreen === 30) setActiveTab('communautes')
    if (initialScreen === 31) setActiveTab('tendances')
  }, [initialScreen])

  const toggleFollow = (id: string) => {
    setFollowedMap(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleJoinCommunity = (id: string) => {
    setJoinedCommunities(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const exploreGrid = [
    { id: '1', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80', likes: 2420, comments: 142 },
    { id: '2', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80', likes: 890, comments: 64 },
    { id: '3', url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80', likes: 1200, comments: 98 },
    { id: '4', url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80', likes: 3100, comments: 210 },
    { id: '5', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80', likes: 450, comments: 38 },
    { id: '6', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80', likes: 5800, comments: 430 },
    { id: '7', url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80', likes: 760, comments: 51 },
    { id: '8', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80', likes: 1900, comments: 165 },
    { id: '9', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80', likes: 2800, comments: 189 },
  ]

  const peopleList = [
    { id: 'p1', name: 'Léa Martin', handle: '@lea.martin', bio: 'Photographe documentaire & voyages', followers: '18,4 k', verified: true },
    { id: 'p2', name: 'Koffi Amah', handle: '@koffi.amah', bio: 'Architecte d’intérieur, Lomé', followers: '9,2 k', verified: true },
    { id: 'p3', name: 'Ama Mensah', handle: '@amam', bio: 'Créatrice de récits visuels', followers: '24,1 k', verified: true },
    { id: 'p4', name: 'Ali Diallo', handle: '@aliprod', bio: 'Vidéaste & motion designer', followers: '6,7 k', verified: false },
  ]

  const communityList = [
    { id: 'c1', name: 'Photographes d’Afrique de l’Ouest', members: '4 820 membres', description: 'Échange de techniques, spots photo et retours critiques.' },
    { id: 'c2', name: 'Créateurs & Indépendants', members: '12 400 membres', description: 'Entraide, collaboration et projets innovants sur le continent.' },
    { id: 'c3', name: 'Architecture & Design Urbain', members: '3 150 membres', description: 'Patrimoine contemporain et futur des villes africaines.' },
  ]

  return (
    <AppShell title="Explorer">
      {/* Search Bar (W-026 & W-027) */}
      <div className="prod-explore-search-wrap">
        <Search size={18} className="prod-search-icon" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher des personnes, des idées, des communautés..."
          className="prod-explore-search-input"
          autoFocus={initialScreen === 27}
        />
        {query && <button className="prod-search-clear" onClick={() => setQuery('')}><X size={16} /></button>}
      </div>

      {/* Recent Searches Pills (W-027) */}
      <div className="no-scrollbar" style={{ display: 'flex', gap: 8, padding: '0 20px 14px', overflowX: 'auto' }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', alignSelf: 'center', whiteSpace: 'nowrap' }}>Récents :</span>
        {['Léa Martin', '#BrainetCreators', 'Design Africain', 'Koffi Amah'].map((tag) => (
          <button
            key={tag}
            onClick={() => setQuery(tag)}
            style={{ background: 'rgba(255,255,255,0.06)', border: 0, color: '#fff', padding: '4px 12px', borderRadius: 14, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Tabs (W-028 à W-031) */}
      <div className="prod-explore-tabs no-scrollbar">
        <button className={`prod-tab-pill ${activeTab === 'tout' ? 'active' : ''}`} onClick={() => setActiveTab('tout')}>Tout</button>
        <button className={`prod-tab-pill ${activeTab === 'publications' ? 'active' : ''}`} onClick={() => setActiveTab('publications')}>Publications</button>
        <button className={`prod-tab-pill ${activeTab === 'personnes' ? 'active' : ''}`} onClick={() => setActiveTab('personnes')}>Personnes</button>
        <button className={`prod-tab-pill ${activeTab === 'communautes' ? 'active' : ''}`} onClick={() => setActiveTab('communautes')}>Communautés</button>
        <button className={`prod-tab-pill ${activeTab === 'tendances' ? 'active' : ''}`} onClick={() => setActiveTab('tendances')}>Tendances</button>
      </div>

      {/* TAB 1: Tout / Grille Asymétrique (W-026) */}
      {activeTab === 'tout' && (
        <div className="prod-explore-grid">
          {exploreGrid.map((item) => (
            <div key={item.id} className="prod-explore-tile" onClick={() => setActiveMediaUrl(item.url)}>
              <img src={item.url} alt="Explorer" />
              <div className="prod-explore-overlay">
                <Heart size={16} fill="white" />
                <span>{item.likes}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: Publications (W-028) */}
      {activeTab === 'publications' && (
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {exploreGrid.slice(0, 4).map((item) => (
            <div key={item.id} style={{ background: '#111', borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
              <img src={item.url} alt="Post" style={{ width: '100%', maxHeight: 300, objectFit: 'cover', cursor: 'pointer' }} onClick={() => setActiveMediaUrl(item.url)} />
              <div style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{item.likes} mentions J’aime · {item.comments} commentaires</span>
                <button onClick={() => navigate('/home')} style={{ background: 'rgba(255,255,255,0.1)', border: 0, color: '#fff', padding: '6px 14px', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>Voir sur le fil</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Personnes (W-029) */}
      {activeTab === 'personnes' && (
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {peopleList.map((p) => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: '#111', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
              <Avatar name={p.name} size={46} />
              <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => navigate(`/profile/${p.handle.replace('@', '')}`)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <strong>{p.name}</strong>
                  {p.verified && <Verified />}
                </div>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>{p.handle} · {p.followers} abonnés</span>
                <p style={{ fontSize: 12, margin: '4px 0 0', color: 'rgba(255,255,255,0.8)' }}>{p.bio}</p>
              </div>
              <button
                className={`prod-btn-follow-small ${followedMap[p.id] ? 'following' : ''}`}
                onClick={() => toggleFollow(p.id)}
              >
                {followedMap[p.id] ? 'Abonné' : <><UserPlus size={12} /> Suivre</>}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: Communautés (W-030) */}
      {activeTab === 'communautes' && (
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {communityList.map((c) => (
            <div key={c.id} style={{ padding: 16, background: '#111', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <strong style={{ fontSize: 15 }}>{c.name}</strong>
                  <span style={{ display: 'block', fontSize: 12, color: '#60a5fa', margin: '2px 0 6px' }}>{c.members}</span>
                  <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', margin: 0 }}>{c.description}</p>
                </div>
                <button
                  onClick={() => toggleJoinCommunity(c.id)}
                  style={{
                    background: joinedCommunities[c.id] ? 'rgba(255,255,255,0.1)' : '#3b82f6',
                    border: 0,
                    color: '#fff',
                    padding: '8px 18px',
                    borderRadius: 10,
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer'
                  }}
                >
                  {joinedCommunities[c.id] ? 'Membre' : 'Rejoindre'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: Tendances (W-031) */}
      {activeTab === 'tendances' && (
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mockTrending.map((trend) => (
            <div
              key={trend.tag}
              onClick={() => setQuery(trend.tag)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, background: '#111', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer' }}
            >
              <div>
                <strong style={{ fontSize: 15, color: '#93c5fd' }}>{trend.tag}</strong>
                <small style={{ display: 'block', color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>{trend.posts} publications</small>
              </div>
              <ChevronRight size={18} color="rgba(255,255,255,0.3)" />
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Trigger */}
      {activeMediaUrl && (
        <div className="prod-lightbox-overlay" onClick={() => setActiveMediaUrl(null)}>
          <button className="prod-lightbox-close" onClick={() => setActiveMediaUrl(null)}>
            <X size={24} />
          </button>
          <img src={activeMediaUrl} alt="Agrandissement" className="prod-lightbox-image" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </AppShell>
  )
}

/* ========================================================
   3. REELS PAGE (Lecteur Vertical Immersif · W-032 à W-036)
   ======================================================== */
export function ReelsPage({ initialScreen }: { initialScreen?: number }) {
  const [currentReelIndex, setCurrentReelIndex] = useState(0)
  const [muted, setMuted] = useState(true)
  const [playing, setPlaying] = useState(true)
  const [liked, setLiked] = useState(false)
  const [overlay, setOverlay] = useState<'comments' | 'share' | 'menu' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [commentsList, setCommentsList] = useState([
    { name: 'Koffi Amah', text: 'Ces couleurs sont absolument saisissantes.', time: '14 min' },
    { name: 'Ali Diallo', text: 'Quel cadrage ! Tu as utilisé un objectif grand-angle ?', time: '8 min' },
    { name: 'Camille Laurent', text: 'Une vraie sensation d’évasion en quelques secondes 🤍', time: '3 min' },
  ])
  const [draft, setDraft] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    if (initialScreen === 33) setOverlay('comments')
    if (initialScreen === 34) setOverlay('share')
    if (initialScreen === 35) setOverlay('menu')
    if (initialScreen === 36) setCurrentReelIndex(1)
  }, [initialScreen])

  const reel = mockReels[currentReelIndex % mockReels.length]

  const togglePlay = () => {
    if (videoRef.current) {
      if (playing) videoRef.current.pause()
      else videoRef.current.play()
      setPlaying(!playing)
    }
  }

  const nextReel = () => {
    setCurrentReelIndex(prev => prev + 1)
  }

  const prevReel = () => {
    setCurrentReelIndex(prev => Math.max(0, prev - 1))
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') nextReel()
      if (e.key === 'ArrowUp') prevReel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <AppShell hideAside title="Reels">
      <Toast message={toast} />
      <div className="prod-reels-container">
        <div className="prod-reel-stage" onClick={togglePlay}>
          <video
            ref={videoRef}
            src={Array.isArray(reel.media_url) ? reel.media_url[0] : reel.media_url}
            autoPlay
            loop
            muted={muted}
            playsInline
            className="prod-reel-video"
          />

          {/* Sound Toggle */}
          <button
            className="prod-reel-sound-btn"
            onClick={(e) => { e.stopPropagation(); setMuted(!muted); }}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
          >
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>

          {!playing && (
            <div className="prod-reel-play-indicator">
              <Play size={48} fill="white" />
            </div>
          )}

          {/* Action Column on Right (W-032) */}
          <div className="prod-reel-actions-col" onClick={(e) => e.stopPropagation()}>
            <button className={liked ? 'active' : ''} onClick={() => setLiked(!liked)}>
              <Heart size={26} fill={liked ? '#ef4444' : 'none'} color={liked ? '#ef4444' : 'white'} />
              <span>{reel.likes_count + (liked ? 1 : 0)}</span>
            </button>
            <button onClick={() => setOverlay('comments')}>
              <MessageCircle size={26} />
              <span>{reel.comments_count}</span>
            </button>
            <button onClick={() => setOverlay('share')}>
              <Share2 size={26} />
              <span>Partager</span>
            </button>
            <button onClick={() => setOverlay('menu')}>
              <MoreHorizontal size={24} />
            </button>
            <button onClick={nextReel} title="Reel suivant (W-036)">
              <ChevronRight size={26} />
              <span>Suivant</span>
            </button>
          </div>

          {/* Author & Music Overlay */}
          <div className="prod-reel-meta-box" onClick={(e) => e.stopPropagation()}>
            <div className="prod-reel-author-line">
              <img src={reel.author.avatar_url} alt={reel.author.name} />
              <strong>{reel.author.name}</strong>
              <Verified />
              <button className="prod-reel-follow-pill" onClick={() => showToast(`Abonné à ${reel.author.name}`)}>Suivre</button>
            </div>
            <p>{reel.content}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
              <Music size={13} />
              <span>Son original · {reel.author.name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* REEL COMMENTS MODAL (W-033) */}
      {overlay === 'comments' && (
        <div className="prod-sheet-backdrop" onClick={() => setOverlay(null)}>
          <div className="prod-comments-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="prod-drawer-handle" />
            <header className="prod-drawer-header">
              <h3>Commentaires ({commentsList.length})</h3>
              <button onClick={() => setOverlay(null)}><X size={18} /></button>
            </header>
            <div className="prod-comments-scroll">
              {commentsList.map((c, i) => (
                <div key={i} className="prod-comment-bubble">
                  <Avatar name={c.name} size={36} />
                  <div className="prod-comment-body">
                    <strong>{c.name}</strong>
                    <p>{c.text}</p>
                    <small>{c.time} · Répondre</small>
                  </div>
                </div>
              ))}
            </div>
            <footer className="prod-comment-compose-bar">
              <input
                type="text"
                placeholder="Votre réaction à ce Reel..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && draft.trim() && (setCommentsList([...commentsList, { name: 'Camille', text: draft.trim(), time: 'À l’instant' }]), setDraft(''), showToast('Commentaire ajouté'))}
              />
              <button onClick={() => { if (draft.trim()) { setCommentsList([...commentsList, { name: 'Camille', text: draft.trim(), time: 'À l’instant' }]); setDraft(''); showToast('Commentaire ajouté'); } }} disabled={!draft.trim()}>
                <Send size={18} />
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* REEL SHARE SHEET (W-034) */}
      {overlay === 'share' && (
        <div className="prod-sheet-backdrop" onClick={() => setOverlay(null)}>
          <div className="prod-share-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="prod-drawer-handle" />
            <h3>Partager ce Reel</h3>
            <div className="prod-share-options">
              <button onClick={() => { navigator.clipboard.writeText(window.location.href); showToast('Lien du Reel copié !'); setOverlay(null); }}>
                <Copy size={18} /> Copier le lien du Reel
              </button>
              <button onClick={() => { if (navigator.share) navigator.share({ title: 'Reel Brainet', url: window.location.href }); else showToast('Partage ouvert'); setOverlay(null); }}>
                <Share2 size={18} /> Partager via une app...
              </button>
              <button onClick={() => { showToast('Reel envoyé en message privé !'); setOverlay(null); }}>
                <Send size={18} /> Envoyer en message privé
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REEL MENU (W-035) */}
      {overlay === 'menu' && (
        <div className="prod-sheet-backdrop" onClick={() => setOverlay(null)}>
          <div style={{ background: '#141414', padding: 20, borderRadius: 16, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 360, width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => { showToast('Ce contenu vous sera moins recommandé.'); setOverlay(null); }} style={{ background: 'transparent', border: 0, color: '#fff', padding: '12px 14px', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
              <EyeOff size={16} /> Pas intéressé
            </button>
            <button onClick={() => { showToast('Publication signalée à la modération.'); setOverlay(null); }} style={{ background: 'transparent', border: 0, color: '#ef4444', padding: '12px 14px', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Flag size={16} /> Signaler ce Reel
            </button>
            <button onClick={() => setOverlay(null)} style={{ background: 'rgba(255,255,255,0.08)', border: 0, color: '#fff', padding: '10px 14px', borderRadius: 10, marginTop: 8, cursor: 'pointer', textAlign: 'center' }}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </AppShell>
  )
}

/* ========================================================
   4. MESSAGES PAGE (Hub, Discussions & Espaces · W-037 à W-059)
   ======================================================== */
export function MessagesPage({ initialScreen }: { initialScreen?: number }) {
  const [viewMode, setViewMode] = useState<'directs' | 'groupes' | 'espaces'>('directs')
  const [activeChat, setActiveChat] = useState<string>('conv-1')
  const [messageDraft, setMessageDraft] = useState('')
  const [showAttach, setShowAttach] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [showInfoDrawer, setShowInfoDrawer] = useState(false)
  const [showNewChatModal, setShowNewChatModal] = useState(false)
  const [callingState, setCallingState] = useState<'audio' | 'video' | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const attachFileInputRef = useRef<HTMLInputElement>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  const [messages, setMessages] = useState([
    { id: '1', sender: 'other', text: 'Bonjour Camille ! Tu as pu tester le nouveau format Combiné ?', time: '14:20' },
    { id: '2', sender: 'me', text: 'Oui, le découpage narratif en 3 parties rend super bien !', time: '14:24' },
    { id: '3', sender: 'other', text: 'Parfait, hâte de lire la version publiée.', time: '14:25' },
  ])

  useEffect(() => {
    if (initialScreen === 37) setViewMode('directs')
    if (initialScreen === 42) setShowAttach(true)
    if (initialScreen === 43) setRecording(true)
    if (initialScreen === 45) setViewMode('groupes')
    if (initialScreen === 46) setShowNewChatModal(true)
    if (initialScreen === 50) setShowInfoDrawer(true)
    if (initialScreen === 53) setViewMode('espaces')
  }, [initialScreen])

  useEffect(() => {
    let t: any
    if (recording) {
      t = setInterval(() => setRecordSeconds(s => s + 1), 1000)
    } else {
      setRecordSeconds(0)
    }
    return () => clearInterval(t)
  }, [recording])

  const handleSend = () => {
    if (!messageDraft.trim()) return
    setMessages([
      ...messages,
      { id: String(Date.now()), sender: 'me', text: messageDraft.trim(), time: 'À l’instant' }
    ])
    setMessageDraft('')
  }

  const handleSendVoice = () => {
    setMessages([
      ...messages,
      { id: String(Date.now()), sender: 'me', text: `🎙️ Message vocal (${recordSeconds}s)`, time: 'À l’instant' }
    ])
    setRecording(false)
    showToast('Message vocal envoyé')
  }

  const handleAttachFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setMessages([
        ...messages,
        { id: String(Date.now()), sender: 'me', text: `📎 Fichier partagé : ${file.name} (${Math.round(file.size / 1024)} Ko)`, time: 'À l’instant' }
      ])
      setShowAttach(false)
      showToast('Fichier joint et envoyé')
    }
  }

  const conversationsList = [
    { id: 'conv-1', name: 'Léa Martin', preview: 'Parfait, hâte de lire...', time: '14:25', unread: 2 },
    { id: 'conv-2', name: 'Ama Lawson', preview: 'Tu seras à l’exposition demain ?', time: 'Hier', unread: 0 },
    { id: 'conv-3', name: 'Ali Mensah', preview: 'J’ai vu ta publication, bravo !', time: '24 oct', unread: 0 }
  ]

  const groupSpacesList = [
    { id: 'grp-1', name: 'Projet Documentaire 2026', desc: 'Coordination du tournage et partage des rushes préliminaires.', members: '6 membres', isPrivate: true },
    { id: 'grp-2', name: 'Design Graphique Francophone', desc: 'Retours créatifs, typographies et inspirations collectives.', members: '18 membres', isPrivate: true },
  ]

  const communitySpacesList = [
    { id: 'esp-1', name: 'Photographes d’Afrique de l’Ouest', desc: 'Le lieu de rencontre de la photographie contemporaine ouest-africaine.', members: '4 820 membres' },
    { id: 'esp-2', name: 'Jeunes Créateurs & Innovateurs', desc: 'Partage de projets, opportunités et mentorat entre pairs.', members: '12 400 membres' },
  ]

  return (
    <AppShell hideAside title="Messagerie & Espaces">
      <Toast message={toast} />
      <div className="prod-messages-split">
        {/* Left Column */}
        <div className="prod-conversations-column">
          <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', background: '#0a0a0a' }}>
            <button
              onClick={() => setViewMode('directs')}
              style={{ flex: 1, padding: '10px 4px', fontSize: 12, background: 'transparent', border: 0, borderBottom: viewMode === 'directs' ? '2px solid #3b82f6' : 'none', color: viewMode === 'directs' ? '#fff' : 'rgba(255,255,255,0.5)', cursor: 'pointer', fontWeight: 600 }}
            >
              Directs
            </button>
            <button
              onClick={() => setViewMode('groupes')}
              style={{ flex: 1, padding: '10px 4px', fontSize: 12, background: 'transparent', border: 0, borderBottom: viewMode === 'groupes' ? '2px solid #3b82f6' : 'none', color: viewMode === 'groupes' ? '#fff' : 'rgba(255,255,255,0.5)', cursor: 'pointer', fontWeight: 600 }}
            >
              Groupes
            </button>
            <button
              onClick={() => setViewMode('espaces')}
              style={{ flex: 1, padding: '10px 4px', fontSize: 12, background: 'transparent', border: 0, borderBottom: viewMode === 'espaces' ? '2px solid #3b82f6' : 'none', color: viewMode === 'espaces' ? '#fff' : 'rgba(255,255,255,0.5)', cursor: 'pointer', fontWeight: 600 }}
            >
              Espaces
            </button>
          </div>

          <div className="prod-conv-header">
            <h3 style={{ fontSize: 14 }}>
              {viewMode === 'directs' ? 'Messages privés' : viewMode === 'groupes' ? 'Groupes fermés' : 'Espaces communautaires'}
            </h3>
            <button className="prod-btn-new-chat" onClick={() => setShowNewChatModal(true)} title="Nouvelle discussion (W-046)">
              <Plus size={18} />
            </button>
          </div>

          <div className="prod-conv-items">
            {viewMode === 'directs' && conversationsList.map((c) => (
              <div
                key={c.id}
                className={`prod-conv-item ${activeChat === c.id ? 'active' : ''}`}
                onClick={() => setActiveChat(c.id)}
              >
                <Avatar name={c.name} size={42} />
                <div className="prod-conv-info">
                  <div className="prod-conv-name-row">
                    <strong>{c.name}</strong>
                    <small>{c.time}</small>
                  </div>
                  <p>{c.preview}</p>
                </div>
              </div>
            ))}

            {viewMode === 'groupes' && groupSpacesList.map((g) => (
              <div
                key={g.id}
                className={`prod-conv-item ${activeChat === g.id ? 'active' : ''}`}
                onClick={() => setActiveChat(g.id)}
              >
                <div style={{ width: 42, height: 42, borderRadius: 12, background: '#1e3a8a', display: 'grid', placeItems: 'center', color: '#93c5fd' }}>
                  <Lock size={18} />
                </div>
                <div className="prod-conv-info">
                  <div className="prod-conv-name-row">
                    <strong>{g.name}</strong>
                    <small>{g.members}</small>
                  </div>
                  <p>{g.desc}</p>
                </div>
              </div>
            ))}

            {viewMode === 'espaces' && communitySpacesList.map((e) => (
              <div
                key={e.id}
                className={`prod-conv-item ${activeChat === e.id ? 'active' : ''}`}
                onClick={() => setActiveChat(e.id)}
              >
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(59,130,246,0.2)', display: 'grid', placeItems: 'center', color: '#60a5fa' }}>
                  <Users size={18} />
                </div>
                <div className="prod-conv-info">
                  <div className="prod-conv-name-row">
                    <strong>{e.name}</strong>
                    <small>{e.members}</small>
                  </div>
                  <p>{e.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Active Chat */}
        <div className="prod-chat-thread">
          <header className="prod-chat-thread-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar name={viewMode === 'directs' ? 'Léa Martin' : 'Projet Documentaire 2026'} size={38} />
              <div>
                <strong>{viewMode === 'directs' ? 'Léa Martin' : 'Projet Documentaire 2026'}</strong>
                <small>{viewMode === 'directs' ? 'En ligne' : '6 membres actifs'}</small>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button style={{ background: 'transparent', border: 0, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => setCallingState('audio')}>
                <Phone size={18} />
              </button>
              <button style={{ background: 'transparent', border: 0, color: 'rgba(255,255,255,0.7)', cursor: 'pointer' }} onClick={() => setShowInfoDrawer(!showInfoDrawer)} title="Détails du groupe (W-050)">
                <MoreHorizontal size={18} />
              </button>
            </div>
          </header>

          <div className="prod-chat-messages-area">
            {messages.map((m) => (
              <div key={m.id} className={`prod-message-row ${m.sender === 'me' ? 'sent' : 'received'}`}>
                <div className="prod-message-bubble">
                  <p>{m.text}</p>
                  <small>{m.time}</small>
                </div>
              </div>
            ))}
          </div>

          {/* Attachment Drawer (W-042) */}
          {showAttach && (
            <div style={{ padding: '12px 16px', background: '#141414', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: 12 }}>
              <button onClick={() => attachFileInputRef.current?.click()} style={{ background: 'rgba(255,255,255,0.06)', border: 0, color: '#fff', padding: '8px 14px', borderRadius: 8, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <Image size={15} /> Photo / Fichier
              </button>
              <button onClick={() => { setMessages([...messages, { id: String(Date.now()), sender: 'me', text: '📍 Position partagée : Dakar, Plateau', time: 'À l’instant' }]); setShowAttach(false); showToast('Position partagée'); }} style={{ background: 'rgba(255,255,255,0.06)', border: 0, color: '#fff', padding: '8px 14px', borderRadius: 8, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <MapPin size={15} /> Partager ma position
              </button>
              <input type="file" ref={attachFileInputRef} onChange={handleAttachFile} hidden />
            </div>
          )}

          {/* Voice Recorder Bar (W-043) */}
          {recording && (
            <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.15)', borderTop: '1px solid rgba(239,68,68,0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#ef4444' }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
                <span>Enregistrement audio en cours... <strong>{recordSeconds}s</strong></span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setRecording(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>Annuler</button>
                <button onClick={handleSendVoice} style={{ background: '#ef4444', border: 0, color: '#fff', padding: '4px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Envoyer</button>
              </div>
            </div>
          )}

          {/* Footer Composer */}
          <footer className="prod-chat-compose-footer">
            <button className="prod-chat-icon-btn" onClick={() => setShowAttach(!showAttach)} title="Joindre un fichier (W-042)">
              <Upload size={18} />
            </button>
            <button className="prod-chat-icon-btn" onClick={() => setRecording(!recording)} title="Message vocal (W-043)">
              <Mic size={18} color={recording ? '#ef4444' : 'currentColor'} />
            </button>
            <input
              type="text"
              placeholder="Écrivez un message bienveillant..."
              value={messageDraft}
              onChange={(e) => setMessageDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button className="prod-chat-send-btn" onClick={handleSend} disabled={!messageDraft.trim()}>
              <Send size={18} />
            </button>
          </footer>
        </div>

        {/* Group Info Drawer (W-050 & W-057) */}
        {showInfoDrawer && (
          <aside style={{ width: 260, borderLeft: '1px solid rgba(255,255,255,0.08)', background: '#0e0e0e', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, fontSize: 14 }}>Détails de la discussion</h4>
              <button onClick={() => setShowInfoDrawer(false)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', fontWeight: 700 }}>Membres (3)</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                {['Léa Martin (Admin)', 'Camille Laurent (Vous)', 'Ali Mensah'].map((m) => (
                  <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <Avatar name={m} size={28} />
                    <span>{m}</span>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => showToast('Notifications désactivées')} style={{ background: 'rgba(255,255,255,0.06)', border: 0, color: '#fff', padding: '8px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer', textAlign: 'left' }}>
              Couper les notifications
            </button>
            <button onClick={() => { showToast('Vous avez quitté la discussion'); setShowInfoDrawer(false); }} style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', padding: '8px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer', textAlign: 'left' }}>
              Quitter la discussion
            </button>
          </aside>
        )}
      </div>

      {/* CALL MODAL */}
      {callingState && (
        <div className="prod-sheet-backdrop" onClick={() => setCallingState(null)}>
          <div style={{ background: '#141414', padding: 28, borderRadius: 20, textAlign: 'center', border: '1px solid rgba(255,255,255,0.15)', maxWidth: 320, width: '100%' }}>
            <Avatar name="Léa Martin" size={64} />
            <h3 style={{ margin: '14px 0 4px', fontSize: 17 }}>Appel avec Léa Martin</h3>
            <span style={{ fontSize: 13, color: '#4ade80' }}>Connexion en cours...</span>
            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
              <button onClick={() => setCallingState(null)} style={{ background: '#ef4444', border: 0, color: '#fff', padding: '10px 24px', borderRadius: 20, cursor: 'pointer', fontWeight: 700 }}>
                Raccrocher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW CHAT / GROUP MODAL (W-046) */}
      {showNewChatModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowNewChatModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>Nouvelle discussion</h3>
            <input type="text" placeholder="Rechercher des membres..." style={{ width: '100%', background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13, marginBottom: 14 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
              {['Koffi Amah', 'Ama Lawson', 'Ali Diallo', 'Sora Tanaka'].map((name) => (
                <div key={name} onClick={() => { setActiveChat('conv-new'); setShowNewChatModal(false); showToast(`Discussion ouverte avec ${name}`); }} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, borderRadius: 8, cursor: 'pointer', background: 'rgba(255,255,255,0.04)' }}>
                  <Avatar name={name} size={32} />
                  <span style={{ fontSize: 13 }}>{name}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setShowNewChatModal(false)} style={{ width: '100%', marginTop: 16, background: 'rgba(255,255,255,0.1)', border: 0, color: '#fff', padding: 10, borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
          </div>
        </div>
      )}
    </AppShell>
  )
}

/* ========================================================
   5. CREATE PAGE (Studio de Création & Studio Combiné · W-060 à W-087)
   ======================================================== */
export function CreatePage({ initialScreen }: { initialScreen?: number }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [format, setFormat] = useState<'post' | 'reel' | 'moment' | 'combined'>('post')
  const [ratio, setRatio] = useState<'1:1' | '4:5' | '16:9'>('1:1')
  const [filter, setFilter] = useState<'normal' | 'warm' | 'cool' | 'mono'>('normal')
  const [caption, setCaption] = useState('')
  const [location, setLocation] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [publishProgress, setPublishProgress] = useState(0)
  const [toast, setToast] = useState<string | null>(null)

  // Real file uploads
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  // Format Combiné Builder (W-074 à W-087)
  const [combineTitle, setCombineTitle] = useState('Ce qui nous inspire aujourd’hui')
  const [combineSummary, setCombineSummary] = useState('Un récit en 3 temps autour de la matière, des reflets et de l’océan.')
  const [parts, setParts] = useState([
    { id: '1', type: 'post', title: 'Partie 1 · Regard Visuel', text: 'La texture de la matière brute raconte une histoire que les mots seuls ne peuvent exprimer.', img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80' },
    { id: '2', type: 'memo', title: 'Partie 2 · Réflexion Mémo', text: '« Lorsque plusieurs perspectives s’unissent autour d’un même thème, la conversation prend une profondeur inédite. C’est la force du format Combiné. »' },
    { id: '3', type: 'post', title: 'Partie 3 · Conclusion Visuelle', text: 'Un horizon partagé au crépuscule. Merci à toutes et tous d’avoir suivi ce premier récit.', img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' }
  ])

  useEffect(() => {
    const f = params.get('format')
    if (f === 'moment') setFormat('moment')
    if (f === 'reel') setFormat('reel')
    if (f === 'combined') setFormat('combined')
    if (initialScreen === 62) setFormat('reel')
    if (initialScreen === 63 || initialScreen === 69) setFormat('moment')
    if (initialScreen && initialScreen >= 74 && initialScreen <= 87) setFormat('combined')
  }, [params, initialScreen])

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      setUploadedImage(url)
      showToast('Photo chargée avec succès')
    }
  }

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      setUploadedVideo(url)
      showToast('Vidéo chargée avec succès')
    }
  }

  const handlePublish = () => {
    setPublishing(true)
    let p = 0
    const interval = setInterval(() => {
      p += 25
      setPublishProgress(p)
      if (p >= 100) {
        clearInterval(interval)
        setTimeout(() => {
          navigate('/home')
        }, 500)
      }
    }, 200)
  }

  const movePart = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= parts.length) return
    const next = [...parts]
    const temp = next[index]
    next[index] = next[target]
    next[target] = temp
    setParts(next)
  }

  return (
    <AppShell hideAside title="Studio de Création">
      <Toast message={toast} />
      <div className="prod-create-container">
        {/* Hidden Native File Pickers */}
        <input
          type="file"
          ref={imageInputRef}
          onChange={handleImageFileChange}
          accept="image/*"
          hidden
        />
        <input
          type="file"
          ref={videoInputRef}
          onChange={handleVideoFileChange}
          accept="video/*"
          hidden
        />

        {/* Format Selector Pills (W-060) */}
        <div className="prod-format-selector-row no-scrollbar">
          <button className={`prod-format-btn ${format === 'post' ? 'active' : ''}`} onClick={() => setFormat('post')}>
            Publication Photo
          </button>
          <button className={`prod-format-btn ${format === 'reel' ? 'active' : ''}`} onClick={() => setFormat('reel')}>
            Reel Vidéo
          </button>
          <button className={`prod-format-btn ${format === 'moment' ? 'active' : ''}`} onClick={() => setFormat('moment')}>
            Moment Éphémère
          </button>
          <button className={`prod-format-btn ${format === 'combined' ? 'active' : ''}`} onClick={() => setFormat('combined')}>
            <Sparkles size={14} /> Format Combiné Studio
          </button>
        </div>

        {/* 1. PUBLICATION PHOTO (W-060 à W-068) */}
        {format === 'post' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {uploadedImage ? (
              <div className="prod-dropzone-preview">
                <button
                  className="prod-dropzone-remove-btn"
                  onClick={() => setUploadedImage(null)}
                  title="Changer d'image"
                >
                  <X size={18} />
                </button>
                <img
                  src={uploadedImage}
                  alt="Aperçu importé"
                  style={{
                    filter: filter === 'warm' ? 'sepia(0.3) saturate(1.3)' : filter === 'cool' ? 'hue-rotate(180deg) saturate(0.8)' : filter === 'mono' ? 'grayscale(1)' : 'none',
                    aspectRatio: ratio === '1:1' ? '1 / 1' : ratio === '4:5' ? '4 / 5' : '16 / 9'
                  }}
                />
              </div>
            ) : (
              <div className="prod-create-dropzone" onClick={() => imageInputRef.current?.click()}>
                <Image size={40} className="prod-dropzone-icon" />
                <strong>Glissez et déposez vos photos ici</strong>
                <small>Formats supportés : JPG, PNG jusqu’à 50 Mo</small>
                <button
                  className="prod-dropzone-btn"
                  type="button"
                  onClick={(e) => { e.stopPropagation(); imageInputRef.current?.click(); }}
                >
                  Parcourir les fichiers
                </button>
              </div>
            )}

            {/* Crop Aspect Ratio (W-066) */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Format de cadrage :</span>
              {(['1:1', '4:5', '16:9'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRatio(r)}
                  style={{
                    background: ratio === r ? '#fff' : 'rgba(255,255,255,0.06)',
                    color: ratio === r ? '#000' : '#fff',
                    border: 0,
                    padding: '6px 14px',
                    borderRadius: 8,
                    fontSize: 12,
                    cursor: 'pointer',
                    fontWeight: ratio === r ? 700 : 500
                  }}
                >
                  {r === '1:1' ? 'Carré 1:1' : r === '4:5' ? 'Portrait 4:5' : 'Paysage 16:9'}
                </button>
              ))}
            </div>

            {/* Filters (W-067) */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Ambiance :</span>
              {(['normal', 'warm', 'cool', 'mono'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    background: filter === f ? '#3b82f6' : 'rgba(255,255,255,0.06)',
                    color: '#fff',
                    border: 0,
                    padding: '6px 14px',
                    borderRadius: 8,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}
                >
                  {f === 'normal' ? 'Naturel' : f === 'warm' ? 'Chaud' : f === 'cool' ? 'Frais' : 'Monochrome'}
                </button>
              ))}
            </div>

            {/* Caption & Tools (W-068) */}
            <div className="prod-create-caption-box">
              <textarea
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Racontez l’histoire derrière cette publication..."
              />
              <div className="prod-create-tools-row">
                <button onClick={() => setCaption(c => c + ' #BrainetCreators')}># Hashtag</button>
                <button onClick={() => setCaption(c => c + ' @')}>@ Mentionner</button>
                <button onClick={() => { setLocation('Dakar, Sénégal'); showToast('Localisation : Dakar, Sénégal'); }}>📍 {location || 'Ajouter un lieu'}</button>
              </div>
            </div>
          </div>
        )}

        {/* 2. REEL VIDÉO (W-062) */}
        {format === 'reel' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {uploadedVideo ? (
              <div className="prod-dropzone-preview">
                <button
                  className="prod-dropzone-remove-btn"
                  onClick={() => setUploadedVideo(null)}
                  title="Changer de vidéo"
                >
                  <X size={18} />
                </button>
                <video src={uploadedVideo} controls autoPlay loop style={{ width: '100%', maxHeight: 440 }} />
              </div>
            ) : (
              <div className="prod-create-dropzone" onClick={() => videoInputRef.current?.click()}>
                <Film size={40} className="prod-dropzone-icon" />
                <strong>Glissez votre vidéo verticale ici</strong>
                <small>MP4 ou MOV jusqu’à 90 secondes</small>
                <button
                  className="prod-dropzone-btn"
                  type="button"
                  onClick={(e) => { e.stopPropagation(); videoInputRef.current?.click(); }}
                >
                  Choisir une vidéo
                </button>
              </div>
            )}
            <div className="prod-create-caption-box">
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Description du Reel et morceaux audio..."
              />
            </div>
          </div>
        )}

        {/* 3. MOMENT ÉPHÉMÈRE (W-063, W-069) */}
        {format === 'moment' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ width: '100%', height: 320, background: 'linear-gradient(135deg, #1e3a8a, #701a75)', borderRadius: 16, display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
              <textarea
                rows={3}
                placeholder="Partagez une pensée éphémère qui disparaîtra dans 24 heures..."
                style={{ background: 'transparent', border: 0, color: '#fff', fontSize: 18, textAlign: 'center', width: '100%', outline: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {['#1e3a8a, #701a75', '#0f172a, #1e293b', '#b91c1c, #d97706'].map((grad, i) => (
                <button
                  key={i}
                  style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg, ${grad})`, border: '2px solid #fff', cursor: 'pointer' }}
                />
              ))}
            </div>
          </div>
        )}

        {/* 4. FORMAT COMBINÉ STUDIO (W-074 à W-087) */}
        {format === 'combined' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ background: '#111', padding: 20, borderRadius: 16, border: '1px solid rgba(255,255,255,0.1)' }}>
              <label style={{ fontSize: 12, color: '#60a5fa', fontWeight: 700, textTransform: 'uppercase' }}>Titre du Combiné</label>
              <input
                type="text"
                value={combineTitle}
                onChange={(e) => setCombineTitle(e.target.value)}
                style={{ width: '100%', background: '#1c1c1c', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 15, margin: '8px 0 16px' }}
              />
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Introduction synthétique</label>
              <textarea
                rows={2}
                value={combineSummary}
                onChange={(e) => setCombineSummary(e.target.value)}
                style={{ width: '100%', background: '#1c1c1c', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13, marginTop: 8 }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <strong style={{ fontSize: 14 }}>Composition des 3 parties</strong>
                <button
                  onClick={() => setParts([...parts, { id: String(Date.now()), type: 'memo', title: `Partie ${parts.length + 1}`, text: 'Nouvelle réflexion...' }])}
                  style={{ background: 'rgba(255,255,255,0.1)', border: 0, color: '#fff', padding: '6px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}
                >
                  <Plus size={14} /> Ajouter une partie
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {parts.map((part, index) => (
                  <div key={part.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: '#121212', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <button onClick={() => movePart(index, -1)} disabled={index === 0} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', opacity: index === 0 ? 0.2 : 1 }}>▲</button>
                      <button onClick={() => movePart(index, 1)} disabled={index === parts.length - 1} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer', opacity: index === parts.length - 1 ? 0.2 : 1 }}>▼</button>
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong>{part.title}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{part.text}</p>
                    </div>
                    {part.img && <img src={part.img} alt="Aperçu" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} />}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Progress Bar when Publishing (W-071) */}
        {publishing && (
          <div style={{ background: '#1c1c1c', padding: 16, borderRadius: 12, border: '1px solid rgba(59,130,246,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span>Publication en cours sur le réseau...</span>
              <strong>{publishProgress}%</strong>
            </div>
            <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${publishProgress}%`, height: '100%', background: '#3b82f6', transition: 'width 0.2s' }} />
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="prod-create-submit-row">
          <button className="prod-btn-cancel-create" onClick={() => navigate('/home')}>Annuler</button>
          <button className="prod-btn-publish" onClick={handlePublish} disabled={publishing}>
            {publishing ? 'Publication...' : 'Publier sur Brainet'}
          </button>
        </div>
      </div>
    </AppShell>
  )
}

/* ========================================================
   6. COMBINED PAGE (Format Signature Brainet Reader)
   ======================================================== */
export function CombinedPage() {
  const navigate = useNavigate()
  const [slide, setSlide] = useState(0)

  const parts = [
    { id: 1, type: 'post', title: 'Partie 1 · Regard Visuel', img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=80', text: 'La texture de la matière brute raconte une histoire que les mots seuls ne peuvent exprimer.' },
    { id: 2, type: 'memo', title: 'Partie 2 · Réflexion Mémo', text: '« Lorsque plusieurs perspectives s’unissent autour d’un même thème, la conversation prend une profondeur inédite. C’est la force du format Combiné. »' },
    { id: 3, type: 'post', title: 'Partie 3 · Conclusion Visuelle', img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80', text: 'Un horizon partagé au crépuscule. Merci à toutes et tous d’avoir suivi ce premier récit combiné.' }
  ]

  return (
    <AppShell title="Format Combiné Brainet">
      <div className="prod-combined-page">
        <div className="prod-combined-header">
          <span className="prod-combined-badge">RÉCIT COMBINÉ BRAINET</span>
          <h2>Ce qui nous inspire aujourd’hui</h2>
          <p>Une histoire en 3 parties conçue par <strong>Ama Lawson</strong></p>
        </div>

        {/* Slide Pagination Header */}
        <div className="prod-combined-pager">
          <div className="prod-pager-dots">
            {parts.map((_, i) => (
              <span
                key={i}
                className={`prod-pager-dot ${i === slide ? 'active' : ''}`}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <span className="prod-pager-indicator">Partie {slide + 1} sur {parts.length}</span>
        </div>

        {/* Slide Display Card */}
        <div className="prod-combined-slide-card">
          {parts[slide].img && (
            <img src={parts[slide].img} alt={parts[slide].title} className="prod-combined-slide-img" />
          )}
          <div className="prod-combined-slide-content">
            <strong>{parts[slide].title}</strong>
            <p>{parts[slide].text}</p>
          </div>
        </div>

        {/* Slide Navigation Buttons */}
        <div className="prod-combined-nav-row">
          <button
            className="prod-btn-slide-nav"
            onClick={() => setSlide(Math.max(0, slide - 1))}
            disabled={slide === 0}
          >
            <ChevronLeft size={18} /> Partie précédente
          </button>
          <button
            className="prod-btn-slide-nav primary"
            onClick={() => {
              if (slide < parts.length - 1) setSlide(slide + 1)
              else navigate('/home')
            }}
          >
            {slide < parts.length - 1 ? <>Partie suivante <ChevronRight size={18} /></> : 'Terminer la lecture'}
          </button>
        </div>
      </div>
    </AppShell>
  )
}

/* ========================================================
   7. PROFILE PAGE (Mon Profil & Profil Tiers · W-088 à W-096)
   ======================================================== */
export function ProfilePage({ initialScreen }: { initialScreen?: number }) {
  const { username } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const user = getSessionUser()
  const isVisiting = Boolean(username && username !== 'camille.laurent')

  const [profileTab, setProfileTab] = useState<'posts' | 'reels' | 'combined' | 'saved'>('posts')
  const [isFollowing, setIsFollowing] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showFollowersModal, setShowFollowersModal] = useState(false)
  const [showFollowingModal, setShowFollowingModal] = useState(false)
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false)
  const [activeMediaUrl, setActiveMediaUrl] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  // Edit fields
  const [editName, setEditName] = useState(user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Camille Laurent')
  const [editBio, setEditBio] = useState('Designer & créatrice d’expériences interactives · Passionnée par les récits visuels et le format Combiné.')
  const [editWebsite, setEditWebsite] = useState('https://brainet.africa/camille')

  useEffect(() => {
    const tab = params.get('tab')
    if (tab === 'saved') setProfileTab('saved')
    if (tab === 'reels') setProfileTab('reels')
    if (initialScreen === 91) setShowFollowersModal(true)
    if (initialScreen === 92) setShowFollowingModal(true)
    if (initialScreen === 93) setShowEditModal(true)
    if (initialScreen === 94) setShowNotificationsDrawer(true)
  }, [params, initialScreen])

  const profileGrid = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80',
  ]

  const followersList = [
    { id: 'f1', name: 'Léa Martin', handle: '@lea.martin', isFollowed: true },
    { id: 'f2', name: 'Koffi Amah', handle: '@koffi.amah', isFollowed: false },
    { id: 'f3', name: 'Ama Lawson', handle: '@ama.lawson', isFollowed: true },
    { id: 'f4', name: 'Ali Diallo', handle: '@aliprod', isFollowed: false },
  ]

  return (
    <AppShell title={isVisiting ? `@${username}` : 'Mon Profil'}>
      <Toast message={toast} />
      <div className="prod-profile-view">
        {/* Cover Banner (W-088) */}
        <div className="prod-profile-banner">
          <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80" alt="Bannière de profil" />
        </div>

        {/* Profile Header Card */}
        <div className="prod-profile-header-card">
          <div className="prod-profile-avatar-row">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'}
              alt="Avatar"
              className="prod-profile-avatar"
            />
            <div className="prod-profile-action-buttons">
              {!isVisiting ? (
                <>
                  <button className="prod-profile-edit-btn" onClick={() => setShowEditModal(true)}>
                    Modifier le profil
                  </button>
                  <button className="prod-profile-share-btn" onClick={() => setShowNotificationsDrawer(true)} title="Activité (W-094)">
                    <Bell size={16} />
                  </button>
                  <button className="prod-profile-share-btn" onClick={() => { navigator.clipboard.writeText(window.location.href); showToast('Lien du profil copié !'); }}>
                    <Share2 size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={`prod-btn-follow-small ${isFollowing ? 'following' : ''}`}
                    onClick={() => { setIsFollowing(!isFollowing); showToast(!isFollowing ? `Vous suivez désormais @${username}` : `Désabonné de @${username}`); }}
                    style={{ padding: '8px 20px', fontSize: 13 }}
                  >
                    {isFollowing ? 'Abonné' : '+ Suivre'}
                  </button>
                  <button className="prod-profile-share-btn" onClick={() => navigate('/messages')}>
                    <MessageCircle size={16} />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="prod-profile-info-block">
            <div className="prod-profile-name-title">
              <h2>{isVisiting ? (username === 'leamartin' ? 'Léa Martin' : username) : editName}</h2>
              <Verified />
              <span className="prod-profile-badge-tag">Badge Brainet</span>
            </div>
            <span className="prod-profile-handle">{isVisiting ? `@${username}` : '@camille.laurent'}</span>
            <p className="prod-profile-bio">{editBio}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#60a5fa', marginBottom: 10 }}>
              <LinkIcon size={13} />
              <a href={editWebsite} target="_blank" rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>{editWebsite}</a>
            </div>
            <div className="prod-profile-counters">
              <div><strong>128</strong> <span>publications</span></div>
              <div style={{ cursor: 'pointer' }} onClick={() => setShowFollowersModal(true)}><strong>4,8 k</strong> <span>abonnés</span></div>
              <div style={{ cursor: 'pointer' }} onClick={() => setShowFollowingModal(true)}><strong>382</strong> <span>abonnements</span></div>
            </div>
          </div>
        </div>

        {/* Profile Filter Tabs */}
        <div className="prod-profile-tabs no-scrollbar">
          <button className={`prod-profile-tab ${profileTab === 'posts' ? 'active' : ''}`} onClick={() => setProfileTab('posts')}>
            <Grid size={16} /> Publications
          </button>
          <button className={`prod-profile-tab ${profileTab === 'reels' ? 'active' : ''}`} onClick={() => setProfileTab('reels')}>
            <Film size={16} /> Reels
          </button>
          <button className={`prod-profile-tab ${profileTab === 'combined' ? 'active' : ''}`} onClick={() => setProfileTab('combined')}>
            <Layers size={16} /> Combinés
          </button>
          <button className={`prod-profile-tab ${profileTab === 'saved' ? 'active' : ''}`} onClick={() => setProfileTab('saved')}>
            <Bookmark size={16} /> Favoris
          </button>
        </div>

        {/* 3-Column Profile Media Grid (W-090) */}
        <div className="prod-profile-grid">
          {profileGrid.map((url, i) => (
            <div key={i} className="prod-profile-tile" onClick={() => setActiveMediaUrl(url)}>
              <img src={url} alt="Publication profil" />
            </div>
          ))}
        </div>
      </div>

      {/* EDIT PROFILE MODAL (W-093) */}
      {showEditModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowEditModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 460, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>Modifier mon profil</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Nom affiché</label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />

              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Biographie</label>
              <textarea rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />

              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Lien de site web</label>
              <input type="text" value={editWebsite} onChange={(e) => setEditWebsite(e.target.value)} style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowEditModal(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={() => { setShowEditModal(false); showToast('Profil mis à jour'); }} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 20px', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      {/* FOLLOWERS MODAL (W-091) */}
      {showFollowersModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowFollowersModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 420, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Abonnés</h3>
              <button onClick={() => setShowFollowersModal(false)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {followersList.map((f) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={f.name} size={36} />
                    <div>
                      <strong style={{ fontSize: 13 }}>{f.name}</strong>
                      <span style={{ display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>{f.handle}</span>
                    </div>
                  </div>
                  <button onClick={() => showToast(`Vous suivez ${f.name}`)} style={{ background: 'rgba(255,255,255,0.1)', border: 0, color: '#fff', padding: '5px 12px', borderRadius: 8, fontSize: 11, cursor: 'pointer' }}>
                    {f.isFollowed ? 'Abonné' : 'Suivre en retour'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FOLLOWING MODAL (W-092) */}
      {showFollowingModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowFollowingModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 420, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Abonnements</h3>
              <button onClick={() => setShowFollowingModal(false)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {followersList.slice(0, 3).map((f) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={f.name} size={36} />
                    <div>
                      <strong style={{ fontSize: 13 }}>{f.name}</strong>
                      <span style={{ display: 'block', fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>{f.handle}</span>
                    </div>
                  </div>
                  <button onClick={() => showToast(`Désabonné de ${f.name}`)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', padding: '5px 12px', borderRadius: 8, fontSize: 11, cursor: 'pointer' }}>
                    Se désabonner
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS DRAWER (W-094) */}
      {showNotificationsDrawer && (
        <div className="prod-sheet-backdrop" onClick={() => setShowNotificationsDrawer(false)}>
          <div className="prod-comments-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="prod-drawer-handle" />
            <header className="prod-drawer-header">
              <h3>Activité & Notifications</h3>
              <button onClick={() => setShowNotificationsDrawer(false)}><X size={18} /></button>
            </header>
            <div className="prod-comments-scroll">
              {[
                { name: 'Léa Martin', act: 'a aimé votre publication.', time: 'Il y a 10 min' },
                { name: 'Koffi Amah', act: 'a commenté votre récit combiné.', time: 'Il y a 45 min' },
                { name: 'Ama Lawson', act: 'a commencé à vous suivre.', time: 'Il y a 2 h' },
              ].map((notif, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <Avatar name={notif.name} size={38} />
                  <div style={{ flex: 1, fontSize: 13 }}>
                    <strong>{notif.name}</strong> {notif.act}
                    <small style={{ display: 'block', color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{notif.time}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Trigger */}
      {activeMediaUrl && (
        <div className="prod-lightbox-overlay" onClick={() => setActiveMediaUrl(null)}>
          <button className="prod-lightbox-close" onClick={() => setActiveMediaUrl(null)}>
            <X size={24} />
          </button>
          <img src={activeMediaUrl} alt="Agrandissement" className="prod-lightbox-image" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </AppShell>
  )
}

/* ========================================================
   8. SETTINGS PAGE (2-Column Dashboard · W-097 à W-125)
   ======================================================== */
export function SettingsPage({ initialScreen }: { initialScreen?: number }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [section, setSection] = useState<'compte' | 'securite' | 'badge' | 'parrainage' | 'confidentialite' | 'theme' | 'aide' | 'danger'>('compte')

  // Preferences
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [notifications, setNotifications] = useState(true)
  const [language, setLanguage] = useState('fr')
  const [privateAccount, setPrivateAccount] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // Interactive Modals
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showBlockedModal, setShowBlockedModal] = useState(false)
  const [showFaqModal, setShowFaqModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [showBadgeModal, setShowBadgeModal] = useState(false)
  const [badgePaymentMethod, setBadgePaymentMethod] = useState<'wave' | 'orange' | 'mtn' | 'card'>('wave')
  const [badgePhone, setBadgePhone] = useState('')

  // Danger zone modals
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    const s = params.get('section')
    if (s === 'badge') { setSection('badge'); setShowBadgeModal(true); }
    if (initialScreen === 103) setSection('securite')
    if (initialScreen && initialScreen >= 108 && initialScreen <= 112) { setSection('badge'); setShowBadgeModal(true); }
    if (initialScreen && initialScreen >= 113 && initialScreen <= 116) setSection('parrainage')
    if (initialScreen && initialScreen >= 117 && initialScreen <= 120) setSection('aide')
    if (initialScreen === 123) setShowLogoutModal(true)
    if (initialScreen === 125) setShowDeleteModal(true)
  }, [params, initialScreen])

  const handleSubscribeBadge = () => {
    setShowBadgeModal(false)
    showToast('Félicitations ! Votre Badge Brainet Officiel est désormais actif avec visibilité prioritaire.')
  }

  return (
    <AppShell hideAside title="Paramètres & Abonnements">
      <Toast message={toast} />

      {/* 2-COLUMN SETTINGS DASHBOARD (No cramped columns, No ugly horizontal scrollbars) */}
      <div className="prod-settings-dashboard">
        {/* Left Sub-Navigation Sidebar */}
        <aside className="prod-settings-nav-col">
          {[
            { id: 'compte', label: 'Compte & Profil', icon: User },
            { id: 'securite', label: 'Sécurité & 2FA', icon: Shield },
            { id: 'badge', label: 'Badge Brainet', icon: BadgeCheck },
            { id: 'parrainage', label: 'Programme Parrainage', icon: Sparkles },
            { id: 'confidentialite', label: 'Confidentialité', icon: Lock },
            { id: 'theme', label: 'Thème & Notifs', icon: Sun },
            { id: 'aide', label: 'Centre d’aide', icon: HelpCircle },
            { id: 'danger', label: 'Déconnexion & Danger', icon: LogOut, danger: true },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id as any)}
                className={`prod-settings-nav-btn ${section === item.id ? 'active' : ''} ${item.danger ? 'danger' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </aside>

        {/* Right Content Panel */}
        <div className="prod-settings-content-col">
          {/* 1. COMPTE (W-097 à W-102) */}
          {section === 'compte' && (
            <section className="prod-settings-section">
              <h3>Informations du compte</h3>
              <div className="prod-settings-item" onClick={() => navigate('/profile')}>
                <div>
                  <strong>Nom et Prénom</strong>
                  <small>Camille Laurent</small>
                </div>
                <ChevronRight size={18} />
              </div>
              <div className="prod-settings-item">
                <div>
                  <strong>Adresse e-mail</strong>
                  <small>camille@brainet.africa (Vérifiée)</small>
                </div>
                <Check size={18} color="#4ade80" />
              </div>
              <div className="prod-settings-item">
                <div>
                  <strong>Langue de l’application</strong>
                  <small>{language === 'fr' ? 'Français' : 'English'}</small>
                </div>
                <select
                  value={language}
                  onChange={(e) => { setLanguage(e.target.value); showToast('Langue mise à jour'); }}
                  style={{ background: '#1c1c1c', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 8, padding: '4px 10px' }}
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>
            </section>
          )}

          {/* 2. SÉCURITÉ & 2FA (W-103 à W-107) */}
          {section === 'securite' && (
            <section className="prod-settings-section">
              <h3>Sécurité & Authentification</h3>
              <div className="prod-settings-item" onClick={() => setShowPasswordModal(true)}>
                <div>
                  <strong>Modifier le mot de passe</strong>
                  <small>Dernière modification il y a 3 mois</small>
                </div>
                <ChevronRight size={18} />
              </div>
              <div className="prod-settings-item">
                <div>
                  <strong>Authentification à deux facteurs (2FA)</strong>
                  <small>{twoFactorEnabled ? 'Activée via application' : 'Désactivée (recommandé)'}</small>
                </div>
                <button
                  className={`prod-switch-btn ${twoFactorEnabled ? 'on' : ''}`}
                  onClick={() => { setTwoFactorEnabled(!twoFactorEnabled); showToast(!twoFactorEnabled ? '2FA activée avec succès' : '2FA désactivée'); }}
                >
                  <span className="dot" />
                </button>
              </div>
              <div className="prod-settings-item">
                <div>
                  <strong>Sessions actives</strong>
                  <small>Chrome sur Windows (Cet appareil) · Dakar</small>
                </div>
                <button onClick={() => showToast('Toutes les autres sessions ont été déconnectées')} style={{ background: 'transparent', border: 0, color: '#60a5fa', fontSize: 12, cursor: 'pointer' }}>
                  Déconnecter les autres
                </button>
              </div>
            </section>
          )}

          {/* 3. BADGE BRAINET (W-108 à W-112) */}
          {section === 'badge' && (
            <section className="prod-settings-section highlight">
              <div className="prod-badge-pitch">
                <BadgeCheck size={32} className="prod-verified-icon" />
                <div>
                  <strong style={{ fontSize: 16 }}>Badge Brainet Officiel</strong>
                  <p>Visibilité prioritaire dans les résultats, authenticité garantie et support dédié 7j/7.</p>
                  <div style={{ marginTop: 8, fontSize: 14 }}>
                    <strong style={{ color: '#93c5fd' }}>2 500 FCFA / mois</strong> <small style={{ color: 'rgba(255,255,255,0.6)' }}>(ou 2 250 FCFA avec parrainage)</small>
                  </div>
                </div>
              </div>
              <button className="prod-btn-badge-sub" style={{ alignSelf: 'flex-start', marginTop: 14 }} onClick={() => setShowBadgeModal(true)}>
                Souscrire maintenant
              </button>
            </section>
          )}

          {/* 4. PARRAINAGE (W-113 à W-116) */}
          {section === 'parrainage' && (
            <section className="prod-settings-section">
              <h3>Programme de Parrainage & Affiliation</h3>
              <div style={{ background: 'rgba(59,130,246,0.08)', padding: 16, borderRadius: 12, border: '1px solid rgba(59,130,246,0.2)' }}>
                <p style={{ margin: '0 0 10px', fontSize: 13.5 }}>
                  Partagez votre code exclusif. Chaque ami(e) bénéficie de <strong>-10%</strong> sur son Badge Brainet, et vous recevez <strong>10% de commission récurrente</strong> chaque mois !
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <input type="text" readOnly value="BRAINET-CAMILLE" style={{ background: '#000', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontWeight: 700, fontSize: 14 }} />
                  <button onClick={() => { navigator.clipboard.writeText('BRAINET-CAMILLE'); showToast('Code de parrainage copié !'); }} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                    Copier
                  </button>
                </div>
              </div>
              <div className="prod-settings-item">
                <div>
                  <strong>Filleuls actifs</strong>
                  <small>8 abonnés via votre code</small>
                </div>
                <strong style={{ color: '#4ade80' }}>+2 000 FCFA / mois</strong>
              </div>
            </section>
          )}

          {/* 5. CONFIDENTIALITÉ (W-100, W-121) */}
          {section === 'confidentialite' && (
            <section className="prod-settings-section">
              <h3>Confidentialité & Visibilité</h3>
              <div className="prod-settings-item">
                <div>
                  <strong>Compte privé</strong>
                  <small>Seuls vos abonnés approuvés verront vos publications</small>
                </div>
                <button
                  className={`prod-switch-btn ${privateAccount ? 'on' : ''}`}
                  onClick={() => { setPrivateAccount(!privateAccount); showToast(!privateAccount ? 'Compte passé en mode privé' : 'Compte public'); }}
                >
                  <span className="dot" />
                </button>
              </div>
              <div className="prod-settings-item" onClick={() => setShowBlockedModal(true)}>
                <div>
                  <strong>Comptes bloqués</strong>
                  <small>Gérer les personnes que vous ne souhaitez plus voir</small>
                </div>
                <ChevronRight size={18} />
              </div>
            </section>
          )}

          {/* 6. THÈME & NOTIFICATIONS (W-101, W-122) */}
          {section === 'theme' && (
            <section className="prod-settings-section">
              <h3>Affichage & Notifications</h3>
              <div className="prod-settings-item">
                <div>
                  <strong>Thème d’affichage</strong>
                  <small>{theme === 'dark' ? 'Sombre (recommandé)' : 'Clair'}</small>
                </div>
                <button
                  className="prod-toggle-btn"
                  onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; setTheme(next); showToast(`Thème ${next === 'dark' ? 'Sombre' : 'Clair'} activé`); }}
                >
                  {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
                </button>
              </div>
              <div className="prod-settings-item">
                <div>
                  <strong>Notifications push en direct</strong>
                  <small>Réactions, commentaires et messages instantanés</small>
                </div>
                <button
                  className={`prod-switch-btn ${notifications ? 'on' : ''}`}
                  onClick={() => { setNotifications(!notifications); showToast(!notifications ? 'Notifications activées' : 'Notifications en pause'); }}
                >
                  <span className="dot" />
                </button>
              </div>
            </section>
          )}

          {/* 7. CENTRE D'AIDE (W-117 à W-120) */}
          {section === 'aide' && (
            <section className="prod-settings-section">
              <h3>Aide & Assistance</h3>
              <div className="prod-settings-item" onClick={() => setShowFaqModal(true)}>
                <div>
                  <strong>Questions fréquentes (FAQ)</strong>
                  <small>Fonctionnement du format Combiné, paiements et badge</small>
                </div>
                <ChevronRight size={18} />
              </div>
              <div className="prod-settings-item" onClick={() => setShowContactModal(true)}>
                <div>
                  <strong>Contacter l’équipe de support</strong>
                  <small>support@brainet.africa · Réponse sous 24h</small>
                </div>
                <ChevronRight size={18} />
              </div>
            </section>
          )}

          {/* 8. ZONE DANGER (W-123 à W-125) */}
          {section === 'danger' && (
            <section className="prod-settings-section danger">
              <h3>Gestion de la session</h3>
              <div className="prod-settings-item" onClick={() => setShowLogoutModal(true)}>
                <div className="danger-text">
                  <strong>Se déconnecter</strong>
                  <small>Fermer la session sur cet appareil</small>
                </div>
                <LogOut size={18} className="danger-text" />
              </div>
              <div className="prod-settings-item" onClick={() => setShowDeleteModal(true)}>
                <div className="danger-text">
                  <strong>Supprimer définitivement le compte</strong>
                  <small>Suppression irréversible de toutes vos publications et abonnements</small>
                </div>
                <Trash2 size={18} className="danger-text" />
              </div>
            </section>
          )}
        </div>
      </div>

      {/* PASSWORD CHANGE MODAL */}
      {showPasswordModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowPasswordModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 420, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>Modifier le mot de passe</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="password" placeholder="Mot de passe actuel" style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />
              <input type="password" placeholder="Nouveau mot de passe" style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />
              <input type="password" placeholder="Confirmer le nouveau mot de passe" style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button onClick={() => setShowPasswordModal(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={() => { setShowPasswordModal(false); showToast('Mot de passe mis à jour'); }} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 18px', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Mettre à jour</button>
            </div>
          </div>
        </div>
      )}

      {/* BLOCKED USERS MODAL */}
      {showBlockedModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowBlockedModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 420, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Comptes bloqués</h3>
              <button onClick={() => setShowBlockedModal(false)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Vous n'avez aucun compte bloqué actuellement. Vos échanges sont sereins.</p>
          </div>
        </div>
      )}

      {/* FAQ MODAL */}
      {showFaqModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowFaqModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 500, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Foire aux Questions</h3>
              <button onClick={() => setShowFaqModal(false)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 300, overflowY: 'auto' }}>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 10 }}>
                <strong style={{ fontSize: 13.5 }}>Qu’est-ce que le Format Combiné ?</strong>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.7)', margin: '4px 0 0' }}>C’est le format narratif signature de Brainet combinant jusqu'à 3 temps (photo, mémo texte, synthèse visuelle) pour raconter des histoires complètes.</p>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 12, borderRadius: 10 }}>
                <strong style={{ fontSize: 13.5 }}>Comment fonctionne le paiement Wave / Orange Money ?</strong>
                <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.7)', margin: '4px 0 0' }}>Il vous suffit de renseigner votre numéro de téléphone pour recevoir un push de confirmation de paiement sécurisé direct.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT SUPPORT MODAL */}
      {showContactModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowContactModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.12)', maxWidth: 460, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Contacter le support Brainet</h3>
              <button onClick={() => setShowContactModal(false)} style={{ background: 'transparent', border: 0, color: '#fff', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="text" placeholder="Objet de votre demande" style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />
              <textarea rows={4} placeholder="Décrivez votre question ou problème rencontré..." style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 13 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button onClick={() => setShowContactModal(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={() => { setShowContactModal(false); showToast('Message envoyé au support avec succès'); }} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 18px', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Envoyer</button>
            </div>
          </div>
        </div>
      )}

      {/* BADGE PAYMENT MODAL (W-108 à W-112) */}
      {showBadgeModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowBadgeModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 20, border: '1px solid rgba(59,130,246,0.3)', maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <BadgeCheck size={28} className="prod-verified-icon" />
              <h3 style={{ margin: 0, fontSize: 17 }}>Abonnement Badge Brainet</h3>
            </div>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', margin: '0 0 16px' }}>
              Choisissez votre mode de paiement pour activer l’authenticité certifiée.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              {[
                { id: 'wave', label: 'Wave Mobile Money' },
                { id: 'orange', label: 'Orange Money' },
                { id: 'mtn', label: 'MTN Mobile Money' },
                { id: 'card', label: 'Carte Bancaire (Visa / Mastercard)' }
              ].map((m) => (
                <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, background: badgePaymentMethod === m.id ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.04)', border: '1px solid ' + (badgePaymentMethod === m.id ? '#3b82f6' : 'rgba(255,255,255,0.1)'), cursor: 'pointer' }}>
                  <input type="radio" name="payment" checked={badgePaymentMethod === m.id} onChange={() => setBadgePaymentMethod(m.id as any)} />
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{m.label}</span>
                </label>
              ))}
            </div>

            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', display: 'block', marginBottom: 6 }}>Numéro de téléphone pour le débit</label>
            <input
              type="tel"
              placeholder="+221 77 000 00 00"
              value={badgePhone}
              onChange={(e) => setBadgePhone(e.target.value)}
              style={{ width: '100%', background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 14, marginBottom: 18 }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setShowBadgeModal(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={handleSubscribeBadge} style={{ background: '#3b82f6', border: 0, color: '#fff', padding: '8px 20px', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
                Payer 2 250 FCFA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOGOUT CONFIRMATION MODAL (W-123) */}
      {showLogoutModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowLogoutModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(255,255,255,0.15)', maxWidth: 380, width: '100%', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <LogOut size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>Se déconnecter de Brainet ?</h3>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', margin: '0 0 20px' }}>Vous devrez vous reconnecter pour accéder à vos discussions et favoris.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setShowLogoutModal(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 18px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button onClick={() => { clearSession(); navigate('/login'); }} style={{ background: '#ef4444', border: 0, color: '#fff', padding: '8px 20px', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>Déconnexion</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT CONFIRMATION MODAL (W-124 & W-125) */}
      {showDeleteModal && (
        <div className="prod-sheet-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div style={{ background: '#141414', padding: 24, borderRadius: 18, border: '1px solid rgba(239,68,68,0.4)', maxWidth: 420, width: '100%', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <AlertTriangle size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17, color: '#ef4444' }}>Supprimer définitivement le compte</h3>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', margin: '0 0 16px' }}>
              Pour confirmer la suppression immédiate et irréversible de votre compte, tapez <strong>SUPPRIMER</strong> ci-dessous :
            </p>
            <input
              type="text"
              placeholder="SUPPRIMER"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              style={{ width: '100%', background: '#0a0a0a', border: '1px solid rgba(239,68,68,0.4)', borderRadius: 10, padding: 10, color: '#fff', fontSize: 14, textAlign: 'center', marginBottom: 20 }}
            />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setShowDeleteModal(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 18px', borderRadius: 10, cursor: 'pointer' }}>Annuler</button>
              <button
                disabled={deleteConfirmText !== 'SUPPRIMER'}
                onClick={() => { clearSession(); navigate('/welcome'); }}
                style={{ background: '#ef4444', border: 0, color: '#fff', padding: '8px 20px', borderRadius: 10, fontWeight: 700, cursor: 'pointer', opacity: deleteConfirmText === 'SUPPRIMER' ? 1 : 0.3 }}
              >
                Confirmer la suppression
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}

/* ========================================================
   9. SCREEN PAGE (Backward-Compatible Screen Mapper)
   ======================================================== */
export function ScreenPage() {
  const { id = '13' } = useParams()
  const n = Number(id)

  if (n <= 12) return <FeedPage initialScreen={13} />
  if (n <= 25) return <FeedPage initialScreen={n} />
  if (n <= 31) return <ExplorePage initialScreen={n} />
  if (n <= 36) return <ReelsPage initialScreen={n} />
  if (n <= 59) return <MessagesPage initialScreen={n} />
  if (n <= 87) return <CreatePage initialScreen={n} />
  if (n <= 96) return <ProfilePage initialScreen={n} />
  return <SettingsPage initialScreen={n} />
}
