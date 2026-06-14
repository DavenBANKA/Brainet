import React, { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
    X,
    ChevronRight,
    ChevronLeft,
    Camera,
    Copy,
    FileText,
    Mic,
    MicOff,
    RefreshCw,
    Video,
    MapPin,
    Link2,
    Smile,
    ChevronDown,
    Hash,
    AtSign,
    Users,
    UserPlus,
    Search,
    Radio,
    Globe,
    Lock,
    Calendar,
} from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import LocationPicker from './LocationPicker';
import CollabComposer from './CollabComposer';
import ShareSheet from './ShareSheet';
import { suggestPostContent, improveText, generateHashtags } from '../services/aiService';
import './CreatePostComposer.css';

/* ─── Onglets ─── */
const TABS = [
    { id: 'post',    label: 'POST' },
    { id: 'memo',    label: 'MEMO' },
    { id: 'combine', label: 'COMBINÉ' },
    { id: 'moment',  label: 'MOMENT' },
    { id: 'reel',    label: 'REEL' },
];

/* ─── Durée vidéo (thumbnail) ─── */
const VideoDuration = ({ src }) => {
    const [dur, setDur] = useState(null);
    const vRef = useRef(null);
    useEffect(() => {
        const v = vRef.current;
        if (!v) return;
        const onMeta = () => {
            const s = Math.round(v.duration);
            setDur(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
        };
        v.addEventListener('loadedmetadata', onMeta);
        return () => v.removeEventListener('loadedmetadata', onMeta);
    }, [src]);
    return (
        <>
            <video ref={vRef} src={src} preload="metadata" style={{ display: 'none' }} />
            {dur && <span className="cpc-cell-dur">{dur}</span>}
        </>
    );
};

/* ─── Cellule galerie ─── */
const GalleryCell = React.memo(({ item, isSelected, onTap, onRemove }) => (
    <div
        className={`cpc-cell${isSelected ? ' cpc-cell--on' : ''}`}
        onClick={() => onTap(item)}
    >
        {item.type === 'video'
            ? <video src={item.src} className="cpc-cell-thumb" muted playsInline preload="metadata" />
            : <img src={item.src} alt="" className="cpc-cell-thumb" loading="lazy" decoding="async" />
        }
        {item.type === 'video' && <VideoDuration src={item.src} />}

        {/* Bouton supprimer — visible uniquement si sélectionné */}
        {isSelected && (
            <button
                className="cpc-cell-remove"
                onClick={e => { e.stopPropagation(); onRemove(item); }}
                aria-label="Désélectionner"
                type="button"
            >
                <X size={18} strokeWidth={2.5} />
            </button>
        )}
    </div>
));

/* ══════════════════════════════════════════════════════════════
   CAPTION SHEET — page 2 avec barre d'outils + sheets
   v2
══════════════════════════════════════════════════════════════ */
const CaptionSheet = ({
    gallery, user, authorId, tab, pageEnter,
    canPublish, isPublishing, caption, setCaption,
    captionRef, docRef, onBack, onPublish,
    combineStep, setCombineStep, combineSlides, setCombineSlides,
}) => {
    const [sheet,        setSheet]        = useState(null);
    const [location,     setLocation]     = useState(null);
    const [doc,          setDoc]          = useState(null);
    const [hashtags,     setHashtags]     = useState('');
    const [hashtagInput, setHashtagInput] = useState('');
    const [mentions,     setMentions]     = useState([]);
    const [invites,      setInvites]      = useState([]);
    const [collabs,      setCollabs]      = useState([]);
    const [followers,    setFollowers]    = useState([]);
    const [loadingF,     setLoadingF]     = useState(false);
    const [sharing,      setSharing]      = useState(false); // overlay local

    // ── États IA ──────────────────────────────────────────────────────────
    const [aiLoading,       setAiLoading]       = useState(false);
    const [aiSuggestions,   setAiSuggestions]   = useState([]);
    const [showAiPanel,     setShowAiPanel]      = useState(false);
    const [aiHashtags,      setAiHashtags]       = useState([]);
    const [aiMode,          setAiMode]           = useState('suggest'); // 'suggest' | 'improve' | 'hashtags'

    // Déclencher la suggestion IA
    const handleAISuggest = useCallback(async () => {
        setAiLoading(true);
        setAiMode('suggest');
        setShowAiPanel(true);
        try {
            const suggestions = await suggestPostContent(caption, tab, '');
            setAiSuggestions(suggestions);
        } catch {
            setAiSuggestions(['Impossible de charger les suggestions pour le moment.']);
        } finally {
            setAiLoading(false);
        }
    }, [caption, tab]);

    // Améliorer le texte existant
    const handleAIImprove = useCallback(async () => {
        if (!caption?.trim()) return;
        setAiLoading(true);
        setAiMode('improve');
        setShowAiPanel(true);
        try {
            const improved = await improveText(caption, 'casual');
            setAiSuggestions([improved]);
        } catch {
            setAiSuggestions([caption]);
        } finally {
            setAiLoading(false);
        }
    }, [caption]);

    // Générer des hashtags depuis le contenu
    const handleAIHashtags = useCallback(async () => {
        if (!caption?.trim()) return;
        setAiLoading(true);
        setAiMode('hashtags');
        setShowAiPanel(true);
        try {
            const tags = await generateHashtags(caption, 6);
            setAiHashtags(tags);
            setAiSuggestions([]);
        } catch {
            setAiHashtags([]);
        } finally {
            setAiLoading(false);
        }
    }, [caption]);

    // Appliquer une suggestion IA
    const applyAISuggestion = useCallback((text) => {
        setCaption(text);
        setShowAiPanel(false);
    }, [setCaption]);

    // Appliquer les hashtags IA
    const applyAIHashtags = useCallback((tags) => {
        const joined = tags.join(' ');
        setHashtags(joined);
        setHashtagInput(joined);
        setShowAiPanel(false);
    }, []);
    /* ─ Clic Partager / Créer le slide ─ */
    const handleShare = () => {
        if (!canPublish || sharing) return;
        if (tab === 'combine') {
            // Mode combine : stocker le slide, pas de navigate
            onPublish({ location, doc, isSlide: true });
        } else {
            setSharing(true);
            // Lancer l'upload en arrière-plan immédiatement
            onPublish({ location, doc });
            // Après 3s → navigate (géré dans le parent via onPublish qui appelle navigate)
            // On garde juste le spinner visible 3s
        }
    };

    /* ─ Charger les abonnés ─ */
    const loadFollowers = useCallback(async () => {
        if (!authorId || followers.length) return;
        setLoadingF(true);
        try {
            const res = await axios.get(`/social/profile/${authorId}/following`);
            // Format retourné : [{ following_id, following_type, profile: {...} }]
            const list = (res.data || []).map(f => ({
                id:         f.profile?.id || f.following_id,
                first_name: f.profile?.first_name || '',
                last_name:  f.profile?.last_name  || '',
                name:       f.profile?.name        || '',
                avatar_url: f.profile?.avatar_url  || null,
            })).filter(p => p.id);
            setFollowers(list);
        } catch (e) {
            console.error('loadFollowers error:', e);
        } finally {
            setLoadingF(false);
        }
    }, [authorId, followers.length]);

    const openSheet = (name) => {
        setSheet(name);
        if (name === 'invite' || name === 'mention') loadFollowers();
    };

    const firstItem = gallery[0];

    return (
        <div className={`cpc-caption-page${pageEnter ? ' entered' : ''}${sharing ? ' cpc-caption-page--sharing' : ''}`}>

            {/* ── Overlay de chargement — via portal pour ne pas être flouté ── */}
            {sharing && createPortal(
                <div className="cpc-publishing-overlay">
                    <div className="cpc-ios-spinner">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="cpc-ios-spinner__bar" style={{ '--i': i }} />
                        ))}
                    </div>
                </div>,
                document.body
            )}

            {/* ── Header ── */}
            <header className="cpc-bar cpc-bar--light">
                <button className="cpc-bar-btn cpc-bar-btn--dark" onClick={() => {
                    if (tab === 'memo') {
                        onBack('post'); // revenir sur POST + galerie
                    } else {
                        onBack();
                    }
                }} aria-label="Retour">
                    <ChevronLeft size={22} strokeWidth={2.2} />
                </button>
                <span className="cpc-bar-title cpc-bar-title--dark">
                    {tab === 'post' ? 'Nouvelle publication' :
                     tab === 'memo' ? 'Mémo' :
                     tab === 'combine' ? 'Combiné' :
                     tab === 'reel' ? 'Nouveau Reel' : tab === 'moment' ? 'Nouveau Moment' : 'Live'}
                </span>
                <div style={{ width: 40 }} />
            </header>

            {/* ── Scroll ── */}
            <div className="cpc-cp-scroll">

                {/* Carrousel images — masqué en mode Memo */}
                {tab !== 'memo' && (
                <div className="cpc-cp-hero">
                    {gallery.length > 1 ? (
                        <div className="cpc-cp-carousel">
                            {gallery.map(item => (
                                <div key={item.id} className="cpc-cp-carousel-slide">
                                    {item.type === 'video'
                                        ? <video src={item.src} className="cpc-cp-hero-media" muted playsInline controls />
                                        : <img src={item.src} alt="" className="cpc-cp-hero-media" />
                                    }
                                </div>
                            ))}
                        </div>
                    ) : firstItem ? (
                        firstItem.type === 'video'
                            ? <video src={firstItem.src} className="cpc-cp-hero-media" muted playsInline controls />
                            : <img src={firstItem.src} alt="" className="cpc-cp-hero-media" />
                    ) : null}
                    {gallery.length > 1 && (
                        <div className="cpc-cp-dots">
                            {gallery.map((_, i) => <span key={i} className="cpc-cp-dot" />)}
                        </div>
                    )}
                </div>
                )}

                {/* ── Barre d'icônes outils — masquée en mode Memo ET Moment ET Reel ── */}
                {tab !== 'memo' && tab !== 'moment' && tab !== 'reel' && (
                <div className="cpc-toolbar">
                    <button className="cpc-tool-btn" onClick={() => docRef?.current?.click()} title="Document">
                        <img src="/images/doc.png" alt="Document" className="cpc-tool-icon-img" />
                        <span>Document</span>
                    </button>
                    <button className={`cpc-tool-btn cpc-tool-btn--loc${location ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('loc')} title="Lieu">
                        <img src="/images/loc.png" alt="Lieu" className="cpc-tool-icon-img" />
                        <span>{location ? location.address?.split(',')[0] || 'Lieu' : 'Lieu'}</span>
                    </button>
                    <button className={`cpc-tool-btn${invites.length ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('invite')} title="Inviter">
                        <img src="/images/invit.png" alt="Inviter" className="cpc-tool-icon-img" />
                        <span>Inviter{invites.length ? ` (${invites.length})` : ''}</span>
                    </button>
                    <button className={`cpc-tool-btn${collabs.length ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('collab')} title="Collab">
                        <img src="/images/collab.png" alt="Collab" className="cpc-tool-icon-img" />
                        <span>Collab{collabs.length ? ` (${collabs.length})` : ''}</span>
                    </button>
                    <button className={`cpc-tool-btn${hashtags ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('hashtag')} title="Hashtags">
                        <img src="/images/hashtag.png" alt="Hashtags" className="cpc-tool-icon-img" />
                        <span>Hashtags</span>
                    </button>
                    <button className={`cpc-tool-btn${mentions.length ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('mention')} title="Mentionner">
                        <img src="/images/@.png" alt="Mentionner" className="cpc-tool-icon-img" />
                        <span>Mentionner{mentions.length ? ` (${mentions.length})` : ''}</span>
                    </button>
                    {/* ── Bouton IA ── */}
                    <button className="cpc-tool-btn cpc-tool-btn--ai" onClick={handleAISuggest} title="Suggestion IA" disabled={aiLoading}>
                        <span className="cpc-tool-ai-icon">✨</span>
                        <span>{aiLoading ? '…' : 'IA'}</span>
                    </button>
                </div>
                )}

                {/* ── Champ texte / description ── */}
                <div className="cpc-caption-area">
                    {/* ── Panneau IA inline ── */}
                    {showAiPanel && (
                        <div className="cpc-ai-panel">
                            <div className="cpc-ai-panel__header">
                                <span className="cpc-ai-panel__title">✨ Brainet AI</span>
                                <div className="cpc-ai-panel__modes">
                                    <button className={`cpc-ai-mode-btn${aiMode === 'suggest' ? ' active' : ''}`} onClick={handleAISuggest} disabled={aiLoading}>Suggérer</button>
                                    <button className={`cpc-ai-mode-btn${aiMode === 'improve' ? ' active' : ''}`} onClick={handleAIImprove} disabled={aiLoading || !caption?.trim()}>Améliorer</button>
                                    <button className={`cpc-ai-mode-btn${aiMode === 'hashtags' ? ' active' : ''}`} onClick={handleAIHashtags} disabled={aiLoading || !caption?.trim()}>Hashtags</button>
                                </div>
                                <button className="cpc-ai-panel__close" onClick={() => setShowAiPanel(false)}>✕</button>
                            </div>
                            <div className="cpc-ai-panel__body">
                                {aiLoading ? (
                                    <div className="cpc-ai-panel__loading">
                                        <span className="cpc-ai-dots"><span/><span/><span/></span>
                                        <p>L'IA génère…</p>
                                    </div>
                                ) : aiMode === 'hashtags' ? (
                                    <>
                                        <div className="cpc-ai-hashtags">
                                            {aiHashtags.map((tag, i) => (
                                                <span key={i} className="cpc-ai-hashtag">{tag}</span>
                                            ))}
                                        </div>
                                        {aiHashtags.length > 0 && (
                                            <button className="cpc-ai-apply-btn" onClick={() => applyAIHashtags(aiHashtags)}>
                                                Appliquer les hashtags
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    aiSuggestions.map((s, i) => (
                                        <div key={i} className="cpc-ai-suggestion" onClick={() => applyAISuggestion(s)}>
                                            <p>{s}</p>
                                            <span className="cpc-ai-suggestion__use">Utiliser →</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                    <textarea
                        ref={captionRef}
                        className="cpc-caption-textarea"
                        placeholder={`Quoi de neuf, ${
                            user?.displayName ||
                            (user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : '') ||
                            (user?.firstName  ? `${user.firstName}  ${user.lastName  || ''}`.trim() : '') ||
                            user?.name ||
                            'vous'
                        } ?`}
                        value={caption}
                        onChange={e => setCaption(e.target.value)}
                        maxLength={20000}
                        rows={3}
                    />
                </div>


            </div>

            {/* ── Toolbar Memo — en bas avant le bouton Partager ── */}
            {tab === 'memo' && (
            <div className="cpc-toolbar cpc-toolbar--bottom">
                <button className="cpc-tool-btn" onClick={() => docRef?.current?.click()} title="Document">
                    <img src="/images/doc.png" alt="Document" className="cpc-tool-icon-img" />
                    <span>Document</span>
                </button>
                <button className={`cpc-tool-btn cpc-tool-btn--loc${location ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('loc')} title="Lieu">
                    <img src="/images/loc.png" alt="Lieu" className="cpc-tool-icon-img" />
                    <span>{location ? location.address?.split(',')[0] || 'Lieu' : 'Lieu'}</span>
                </button>
                <button className={`cpc-tool-btn${invites.length ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('invite')} title="Inviter">
                    <img src="/images/invit.png" alt="Inviter" className="cpc-tool-icon-img" />
                    <span>Inviter{invites.length ? ` (${invites.length})` : ''}</span>
                </button>
                <button className={`cpc-tool-btn${collabs.length ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('collab')} title="Collab">
                    <img src="/images/collab.png" alt="Collab" className="cpc-tool-icon-img" />
                    <span>Collab{collabs.length ? ` (${collabs.length})` : ''}</span>
                </button>
                <button className={`cpc-tool-btn${hashtags ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('hashtag')} title="Hashtags">
                    <img src="/images/hashtag.png" alt="Hashtags" className="cpc-tool-icon-img" />
                    <span>Hashtags</span>
                </button>
                <button className={`cpc-tool-btn${mentions.length ? ' cpc-tool-btn--on' : ''}`} onClick={() => openSheet('mention')} title="Mentionner">
                    <img src="/images/@.png" alt="Mentionner" className="cpc-tool-icon-img" />
                    <span>Mentionner{mentions.length ? ` (${mentions.length})` : ''}</span>
                </button>
            </div>
            )}

            {/* ── Tags actifs — juste au-dessus du bouton Partager ── */}
            {(location || hashtags || mentions.length > 0 || invites.length > 0 || doc) && (
                <div className="cpc-tags-row cpc-tags-row--bottom">
                    {location && (
                        <span className="cpc-tag">
                            <MapPin size={10} /> {location.address?.split(',')[0] || 'Lieu'}
                            <button onClick={() => setLocation(null)}><X size={9} /></button>
                        </span>
                    )}
                    {hashtags && hashtags.split(' ').filter(Boolean).map(h => (
                        <span key={h} className="cpc-tag cpc-tag--hash">{h.startsWith('#') ? h : '#'+h}</span>
                    ))}
                    {mentions.map(m => (
                        <span key={m.id} className="cpc-tag cpc-tag--mention">@{m.name}
                            <button onClick={() => setMentions(p => p.filter(x => x.id !== m.id))}><X size={9} /></button>
                        </span>
                    ))}
                    {doc && (
                        <span className="cpc-tag cpc-tag--doc">
                            <img src="/images/doc.png" alt="doc" style={{ width: 14, height: 14, objectFit: 'contain', flexShrink: 0 }} />
                            <span className="cpc-tag-doc-name">{doc.name}</span>
                            <button onClick={() => setDoc(null)}><X size={9} /></button>
                        </span>
                    )}
                </div>
            )}

            {/* ── Bouton Partager / Créer le slide ── */}
            <div className="cpc-cp-footer">
                <button
                    className={`cpc-cp-share-btn${canPublish ? '' : ' cpc-cp-share-btn--off'}`}
                    disabled={!canPublish || sharing}
                    onClick={handleShare}
                >
                    {tab === 'combine' ? 'Créer le slide' : 'Partager'}
                </button>
            </div>

            {/* ════ SHEETS via createPortal — pattern identique aux commentaires ════ */}

            {/* Sheet localisation — LocationPicker gère son propre portal */}
            <LocationPicker
                isOpen={sheet === 'loc'}
                onClose={() => setSheet(null)}
                onLocationSelect={loc => { setLocation(loc); setSheet(null); }}
            />

            {/* Backdrop + sheet pour hashtag / mention / invite / collab */}
            {(sheet === 'hashtag' || sheet === 'mention' || sheet === 'invite' || sheet === 'collab') && createPortal(
                <>
                    <div
                        className="post-menu-backdrop post-menu-backdrop--sheet"
                        role="presentation"
                        aria-hidden
                        onClick={() => setSheet(null)}
                    />
                    <div
                        className={`post-sheet post-sheet--ig${sheet === 'collab' ? ' post-sheet--collab' : ''}`}
                        role="dialog"
                        aria-modal="true"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="post-sheet__handle" aria-hidden />

                        {/* ── Hashtags ── */}
                        {sheet === 'hashtag' && (
                            <>
                                <div className="post-sheet__header-elite">
                                    <h3>Hashtags</h3>
                                    <button className="close-sheet-btn" onClick={() => setSheet(null)}><X size={20} /></button>
                                </div>
                                <div className="cpc-sheet__body">
                                    <p className="cpc-sheet__hint">Sépare les hashtags par un espace ou une virgule</p>
                                    <div className="cpc-sheet__input-row">
                                        <Hash size={16} className="cpc-sheet__input-icon" />
                                        <input
                                            className="cpc-sheet__input"
                                            placeholder="ex: brainet education tech"
                                            value={hashtagInput}
                                            onChange={e => setHashtagInput(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                    <button className="cpc-sheet__confirm" onClick={() => {
                                        const cleaned = hashtagInput.trim().replace(/,/g, ' ').replace(/\s+/g, ' ');
                                        setHashtags(cleaned);
                                        setSheet(null);
                                    }}>Confirmer</button>
                                </div>
                            </>
                        )}

                        {/* ── Mention / Invite ── */}
                        {(sheet === 'mention' || sheet === 'invite') && (
                            <>
                                <div className="post-sheet__header-elite">
                                    <h3>{sheet === 'mention' ? 'Mentionner' : 'Inviter'}</h3>
                                    <button className="close-sheet-btn" onClick={() => setSheet(null)}><X size={20} /></button>
                                </div>
                                <div className="cpc-sheet__body">
                                    {loadingF ? (
                                        <p className="cpc-sheet__hint">Chargement…</p>
                                    ) : followers.length === 0 ? (
                                        <p className="cpc-sheet__hint">Aucun abonné trouvé</p>
                                    ) : (
                                        <div className="cpc-sheet__list">
                                            {followers.map(person => {
                                                const isOn = sheet === 'mention'
                                                    ? mentions.some(m => m.id === person.id)
                                                    : invites.some(i => i.id === person.id);
                                                const toggle = () => {
                                                    const entry = { id: person.id, name: person.first_name ? `${person.first_name} ${person.last_name || ''}`.trim() : person.name };
                                                    if (sheet === 'mention') {
                                                        setMentions(p => isOn ? p.filter(x => x.id !== person.id) : [...p, entry]);
                                                    } else {
                                                        setInvites(p => isOn ? p.filter(x => x.id !== person.id) : [...p, entry]);
                                                    }
                                                };
                                                const displayName = person.first_name ? `${person.first_name} ${person.last_name || ''}`.trim() : person.name;
                                                return (
                                                    <div key={person.id} className={`cpc-sheet__person${isOn ? ' on' : ''}`} onClick={toggle}>
                                                        <div className="cpc-sheet__avatar">
                                                            {person.avatar_url
                                                                ? <img src={getAvatarUrl(person.avatar_url)} alt="" />
                                                                : <span>{(displayName || '?')[0].toUpperCase()}</span>
                                                            }
                                                        </div>
                                                        <span className="cpc-sheet__person-name">{displayName}</span>
                                                        <div className={`cpc-sheet__check${isOn ? ' on' : ''}`}>
                                                            {isOn && <X size={12} strokeWidth={3} />}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                    <button className="cpc-sheet__confirm" onClick={() => setSheet(null)}>Confirmer</button>
                                </div>
                            </>
                        )}

                        {/* ── Collab ── */}
                        {sheet === 'collab' && (
                            <CollabComposer
                                currentUserId={authorId}
                                onConfirm={list => { setCollabs(list); setSheet(null); }}
                                onClose={() => setSheet(null)}
                            />
                        )}
                    </div>
                </>,
                document.body
            )}

            {/* Input document caché */}
            <input
                ref={docRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                hidden
                onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) { setDoc(f); }
                    e.target.value = '';
                }}
            />
        </div>
    );
};

/* ══════════════════════════════════════════════════════════════
   UTILITAIRES PERSISTANCE (base64 ↔ Blob)
══════════════════════════════════════════════════════════════ */
const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
});

const base64ToBlob = (b64, mime) => {
    const bytes = atob(b64);
    const arr   = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return new Blob([arr], { type: mime });
};

const SESSION_KEY = 'cpc_gallery';
const MAX_STORE_MB = 50; // limite sessionStorage

const persistGallery = async (items) => {
    try {
        // Stocker uniquement les métadonnées légères (pas les fichiers en base64)
        // Les ObjectURL ne survivent pas au refresh mais c'est acceptable
        // pour éviter QuotaExceededError avec des fichiers lourds
        const meta = items.map(item => ({
            id:   item.id,
            type: item.type,
            name: item.file?.name || '',
            size: item.file?.size || 0,
        }));
        sessionStorage.setItem(SESSION_KEY + '_meta', JSON.stringify(meta));
        // Ne pas stocker les fichiers en base64 — trop lourd
    } catch (e) {
        // Silencieux — la persistance est optionnelle
    }
};

/* ─── Onglet LIVE supprimé ─── */

/* ══════════════════════════════════════════════════════════════
   COMPOSANT PRINCIPAL
══════════════════════════════════════════════════════════════ */
const CreatePostComposer = ({
    user,
    groupId = null,
    isPublishing = false,
    onPublishPost,
    onPublishAlbum,
    onPublishReel,
    onPublishMoment,
    onPublishLive,
}) => {
    const navigate   = useNavigate();
    const [searchParams] = useSearchParams();
    const fileRef    = useRef(null);
    const camRef     = useRef(null);
    const captionRef = useRef(null);
    const docRef     = useRef(null);

    /* ─── État ─── */
    const [tab,          setTab]          = useState(searchParams.get('tab') || 'post');
    const [page,         setPage]         = useState('gallery');
    const [gallery,      setGallery]      = useState([]);
    const [mainItem,     setMainItem]     = useState(null);
    const [selection,    setSelection]    = useState([]);
    const [multi,        setMulti]        = useState(false);
    const [caption,      setCaption]      = useState(() => sessionStorage.getItem('cpc_caption') || '');
    const [ratio,        setRatio]        = useState('1:1');
    const [pageEnter,    setPageEnter]    = useState(false);
    const [combineStep,  setCombineStep]  = useState('intro');
    const [combineSlides, setCombineSlides] = useState([]);
    const [albumPublishing, setAlbumPublishing] = useState(false);

    /* ─── Restaurer la galerie depuis sessionStorage au montage ─── */
    useEffect(() => {
        // Sans base64, on ne peut pas restaurer les fichiers File après refresh
        // On nettoie juste les données périmées
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY + '_meta');
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ─── Persister caption ─── */
    useEffect(() => {
        sessionStorage.setItem('cpc_caption', caption);
    }, [caption]);

    /* ─── Persister page ─── */
    useEffect(() => {
        sessionStorage.setItem('cpc_page', page);
    }, [page]);

    /* ─── Slide d'entrée page caption ─── */
    useEffect(() => {
        if (page === 'caption') {
            requestAnimationFrame(() => setPageEnter(true));
        } else {
            setPageEnter(false);
        }
    }, [page]);

    /* ─── Charger fichiers ─── */
    const loadFiles = useCallback((e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        const newItems = files.map(f => ({
            id:   `${f.name}_${f.size}_${f.lastModified}`,
            src:  URL.createObjectURL(f),
            type: f.type.startsWith('video/') ? 'video' : 'image',
            file: f,
        }));

        setGallery(prev => {
            const existingIds = new Set(prev.map(i => i.id));
            const unique = newItems.filter(i => !existingIds.has(i.id));
            // Pour MOMENT : une seule image max — remplace toute la galerie
            if (tab === 'moment') {
                const single = [unique[0] || newItems[0]].filter(Boolean);
                if (single.length > 0) {
                    setMainItem(single[0]);
                    setSelection([{ item: single[0], idx: 1 }]);
                }
                persistGallery(single);
                return single;
            }
            // Pour REEL : une seule vidéo max — remplace toute la galerie
            if (tab === 'reel') {
                const video = newItems.filter(i => i.type === 'video')[0];
                const single = video ? [video] : [];
                if (single.length > 0) {
                    setMainItem(single[0]);
                    setSelection([{ item: single[0], idx: 1 }]);
                }
                persistGallery(single);
                return single;
            }
            // Limiter à 20 au total
            const merged = [...prev, ...unique].slice(0, 20);
            if (prev.length === 0 && merged.length > 0) {
                setMainItem(merged[0]);
                setSelection([{ item: merged[0], idx: 1 }]);
            }
            persistGallery(merged);
            return merged;
        });

        setMulti(false);
        e.target.value = '';
    }, [tab]);

    /* ─── Tap cellule ─── */
    const tapCell = useCallback((item) => {
        if (!multi) {
            setMainItem(item);
            setSelection([{ item, idx: 1 }]);
            return;
        }
        setSelection(prev => {
            const exists = prev.find(s => s.item.id === item.id);
            if (exists) {
                const next = prev
                    .filter(s => s.item.id !== item.id)
                    .map((s, i) => ({ ...s, idx: i + 1 }));
                if (!next.length) { setMulti(false); }
                else if (mainItem?.id === item.id) setMainItem(next[next.length - 1].item);
                return next;
            }
            if (prev.length >= 10) return prev;
            setMainItem(item);
            return [...prev, { item, idx: prev.length + 1 }];
        });
    }, [multi, mainItem]);

    /* ─── Supprimer un item de la galerie ─── */
    const removeItem = useCallback((item) => {
        // Libérer l'URL objet
        URL.revokeObjectURL(item.src);

        setGallery(prev => {
            const next = prev.filter(g => g.id !== item.id);
            // Mettre à jour mainItem et selection
            setSelection(prevSel => {
                const nextSel = prevSel
                    .filter(s => s.item.id !== item.id)
                    .map((s, i) => ({ ...s, idx: i + 1 }));
                // Nouveau mainItem = premier restant ou null
                const remaining = next;
                if (remaining.length === 0) {
                    setMainItem(null);
                } else if (item.id === prevSel[0]?.item?.id || !nextSel.length) {
                    setMainItem(remaining[0]);
                    if (!nextSel.length) return [{ item: remaining[0], idx: 1 }];
                }
                return nextSel;
            });
            return next;
        });
    }, []);

    /* ─── Toggle multi ─── */
    const toggleMulti = () => {
        setMulti(v => {
            if (v) {
                // sortir du multi : garder seulement le mainItem
                if (mainItem) setSelection([{ item: mainItem, idx: 1 }]);
                else setSelection([]);
            }
            return !v;
        });
    };

    /* ─── Changer onglet ─── */
    const handleTabChange = (newTab) => {
        setTab(newTab);
        if (newTab === 'memo') {
            setPage('caption');
        } else if (newTab === 'combine') {
            setCombineStep('intro');
            setPage('gallery');
        } else if (page === 'caption' && newTab !== 'memo') {
            setPage('gallery');
        }
    };

    /* ─── Aller page caption (depuis galerie) ─── */
    const goCaption = () => {
        setPage('caption');
    };

    /* ─── Publier ─── */
    const publish = ({ location = null, doc = null, isSlide = false } = {}) => {
        const files = gallery.map(g => g.file);
        const cap   = caption.trim();

        // Mode COMBINE : création d'un slide (pas de navigation)
        if (tab === 'combine' && isSlide) {
            const newSlide = { files, caption: cap, location, doc };
            setCombineSlides(prev => [...prev, newSlide]);
            setCombineStep('album'); // aller directement sur l'album
            setPage('gallery');
            setGallery([]);
            setMainItem(null);
            setSelection([]);
            setCaption('');
            return;
        }

        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem('cpc_caption');
        sessionStorage.removeItem('cpc_page');

        // Lancer l'upload immédiatement en arrière-plan
        if (tab === 'post' || tab === 'statut' || tab === 'memo') {
            onPublishPost?.({ files, caption: cap, tab, location, doc });
        } else if (tab === 'combine') {
            onPublishAlbum?.({ slides: combineSlides });
        } else if (tab === 'reel') {
            onPublishReel?.({ file: files[0] || null, caption: cap });
        } else if (tab === 'moment') {
            onPublishMoment?.({ files, caption: cap });
        } else if (tab === 'live') {
            onPublishLive?.({ caption: cap });
        }

        // Naviguer vers le dashboard après 3 secondes
        setTimeout(() => {
            navigate(groupId ? `/dashboard/group/${groupId}` : '/dashboard', { replace: true, state: { feedTab: 0 } });
        }, 3000);
    };

    const canNext    = gallery.length > 0 || caption.trim().length > 0;
    const canPublish = (tab === 'memo'
        ? caption.trim().length > 0
        : tab === 'moment'
            ? gallery.filter(i => i.type === 'image').length > 0
            : tab === 'reel'
                ? gallery.filter(i => i.type === 'video').length > 0
                : gallery.length > 0 || caption.trim().length > 0
    ) && !isPublishing;
    const authorId   = user?.id;

    /* ─── Aspect ratio preview ─── */
    const ratioStyle = {
        '1:1': { aspectRatio: '1/1' },
        '4:5': { aspectRatio: '4/5' },
        '16:9': { aspectRatio: '16/9' },
    }[ratio];

    /* ════════════════════════════════════
       RENDU PAGE GALERIE
    ════════════════════════════════════ */
    const renderGallery = () => {
        // Combine intro
        if (tab === 'combine' && (combineStep === 'intro' || !combineStep)) return renderCombineIntro();
        // Combine slide-done
        if (tab === 'combine' && combineStep === 'slide-done') return renderSlideDone();
        // Combine album
        if (tab === 'combine' && combineStep === 'album') return renderCombineAlbum();
        // Combine slide-post → galerie normale (combineStep === 'slide-post')

        return (
        <div className="cpc-gallery-page">
            {/* ── Header ── */}
            <header className="cpc-bar">
                <button className="cpc-bar-btn" onClick={() => {
                    if (tab === 'combine') {
                        // Retour vers intro combine
                        setCombineStep('intro');
                        return;
                    }
                    sessionStorage.removeItem(SESSION_KEY);
                    sessionStorage.removeItem('cpc_caption');
                    sessionStorage.removeItem('cpc_page');
                    navigate(groupId ? `/dashboard/group/${groupId}` : '/dashboard');
                }} aria-label={tab === 'combine' ? 'Retour' : 'Fermer'}>
                    {tab === 'combine' ? <ChevronLeft size={22} strokeWidth={2.2} /> : <X size={22} strokeWidth={2.2} />}
                </button>
                <span className="cpc-bar-title">{tab === 'combine' ? 'Combiné — Slide POST' : tab === 'moment' ? 'Moment' : tab === 'reel' ? 'Reel' : 'Nouveau post'}</span>
                <button
                    className={`cpc-bar-next${canNext ? '' : ' cpc-bar-next--off'}`}
                    disabled={!canNext}
                    onClick={goCaption}
                >
                    Suivant <ChevronRight size={16} strokeWidth={2.5} />
                </button>
            </header>

            {/* ── Aperçu grand ── */}
            <div
                className="cpc-preview-wrap"
                style={ratioStyle}
                onClick={() => { if (!gallery.length) fileRef.current?.click(); }}
            >
                {mainItem ? (
                    mainItem.type === 'video'
                        ? <video key={mainItem.id} src={mainItem.src} className="cpc-preview-media" playsInline autoPlay muted loop />
                        : <img key={mainItem.id} src={mainItem.src} alt="" className="cpc-preview-media" />
                ) : (
                    <div className="cpc-preview-empty">
                        <Camera size={36} strokeWidth={1.5} />
                        <span>Appuyer pour ajouter</span>
                    </div>
                )}

                {/* Ratio picker */}
                {mainItem && (
                    <div className="cpc-ratio-row">
                        {['1:1','4:5','16:9'].map(r => (
                            <button
                                key={r}
                                className={`cpc-ratio-btn${ratio === r ? ' on' : ''}`}
                                onClick={e => { e.stopPropagation(); setRatio(r); }}
                            >{r}</button>
                        ))}
                    </div>
                )}

                {/* Multi-select pill */}
                {/* Multi-select pill — masqué pour MOMENT et REEL (1 seul média) */}
                {tab !== 'moment' && tab !== 'reel' && (
                <button
                    className={`cpc-multi-pill${multi ? ' on' : ''}`}
                    onClick={e => { e.stopPropagation(); toggleMulti(); }}
                    title="Sélection multiple"
                >
                    <Copy size={14} strokeWidth={2.2} />
                    {multi && selection.length > 1 && <span>{selection.length}</span>}
                </button>
                )}
            </div>

            {/* ── En-tête galerie ── */}
            <div className="cpc-g-head">
                <button className="cpc-g-album-btn" onClick={() => fileRef.current?.click()}>
                    Récent <ChevronDown size={14} strokeWidth={2.5} />
                </button>
                <div className="cpc-g-actions">
                    <button className="cpc-g-action-btn" onClick={() => camRef.current?.click()} title="Caméra">
                        <Camera size={18} strokeWidth={1.75} />
                    </button>
                    <button className="cpc-g-action-btn" onClick={() => fileRef.current?.click()} title="Galerie">
                        Sélectionner
                    </button>
                </div>
            </div>

            {/* ── Grille galerie ── */}
            <div className="cpc-grid">
                {/* Cellule caméra */}
                <div className="cpc-cell cpc-cell--cam" onClick={() => camRef.current?.click()}>
                    <Camera size={26} strokeWidth={1.4} />
                </div>

                {gallery.length === 0 ? (
                    <div className="cpc-grid-hint">
                        Appuyer pour charger ta galerie
                    </div>
                ) : gallery
                    // Pour MOMENT : afficher seulement les images
                    // Pour REEL   : afficher seulement les vidéos
                    .filter(item =>
                        tab !== 'moment' || item.type === 'image'
                    )
                    .filter(item =>
                        tab !== 'reel' || item.type === 'video'
                    )
                    .map(item => {
                    const sel = selection.find(s => s.item.id === item.id);
                    return (
                        <GalleryCell
                            key={item.id}
                            item={item}
                            isSelected={!!sel}
                            onTap={tapCell}
                            onRemove={removeItem}
                        />
                    );
                })}
            </div>
        </div>
        );
    };

    /* ════════════════════════════════════
       RENDU COMBINE INTRO
    ════════════════════════════════════ */
    const renderCombineIntro = () => (
        <div className="cpc-gallery-page cpc-combine-intro">
            {/* ── Header ── */}
            <header className="cpc-bar">
                <button className="cpc-bar-btn" onClick={() => {
                    sessionStorage.removeItem(SESSION_KEY);
                    sessionStorage.removeItem('cpc_caption');
                    sessionStorage.removeItem('cpc_page');
                    navigate(groupId ? `/dashboard/group/${groupId}` : '/dashboard');
                }} aria-label="Fermer">
                    <ChevronLeft size={22} strokeWidth={2.2} />
                </button>
                <span className="cpc-bar-title">Combiné</span>
                <div style={{ width: 40 }} />
            </header>

            {/* ── Zone centrale ── */}
            <div className="cpc-combine-intro__body">
                <p className="cpc-combine-intro__text">
                    Un combiné est une publication qui regroupe plusieurs posts en une seule œuvre structurée.
                    Il permet de présenter du contenu en série (parties 1, 2, 3…) dans une seule page.
                    Lorsqu'on clique dessus, l'utilisateur accède à tous les posts réunis dans une interface unique.
                    Le combiné est conçu pour offrir une expérience continue, comme une mini-série ou un album.
                    Il possède aussi ses propres certifications basées sur l'engagement global de l'ensemble des posts.
                </p>
            </div>

            {/* ── Boutons bas ── */}
            <div className="cpc-combine-intro__actions">
                <button
                    className="cpc-combine-type-btn"
                    onClick={() => { setCombineStep('slide-post'); setPage('gallery'); setGallery([]); setMainItem(null); setSelection([]); setCaption(''); }}
                >
                    POST
                </button>
                <button
                    className="cpc-combine-type-btn"
                    onClick={() => { setCombineStep('slide-memo'); setPage('caption'); setCaption(''); }}
                >
                    MEMO
                </button>
            </div>
        </div>
    );

    /* ════════════════════════════════════
       RENDU SLIDE DONE
    ════════════════════════════════════ */
    const renderSlideDone = () => (
        <div className="cpc-gallery-page cpc-slide-done">
            {/* ── Header ── */}
            <header className="cpc-bar">
                <div style={{ width: 40 }} />
                <span className="cpc-bar-title">Slide créé ✓</span>
                <div style={{ width: 40 }} />
            </header>

            {/* ── Centre ── */}
            <div className="cpc-slide-done__body">
                <div className="cpc-slide-done__check">✓</div>
                <p className="cpc-slide-done__title">Slide créé !</p>
                <p className="cpc-slide-done__count">{combineSlides.length} slide{combineSlides.length > 1 ? 's' : ''} créé{combineSlides.length > 1 ? 's' : ''}</p>
            </div>

            {/* ── Boutons bas ── */}
            <div className="cpc-slide-done__actions">
                <button
                    className="cpc-slide-done__btn cpc-slide-done__btn--outline"
                    onClick={() => { setCombineStep('intro'); setPage('gallery'); setGallery([]); setMainItem(null); setSelection([]); setCaption(''); }}
                >
                    Continuer
                </button>
                <button
                    className="cpc-slide-done__btn cpc-slide-done__btn--album"
                    onClick={() => { setCombineStep('album'); }}
                >
                    Album
                </button>
            </div>
        </div>
    );

    /* ════════════════════════════════════
       RENDU COMBINE ALBUM
    ════════════════════════════════════ */
    const renderCombineAlbum = () => {
        return (
        <div className="cpc-gallery-page cpc-combine-album">
            {/* ── Header ── */}
            <header className="cpc-bar">
                <button className="cpc-bar-btn" onClick={() => setCombineStep('intro')} aria-label="Retour">
                    <ChevronLeft size={22} strokeWidth={2.2} />
                </button>
                <span className="cpc-bar-title">
                    Album · <span style={{ opacity: 0.55, fontWeight: 500 }}>{combineSlides.length} slide{combineSlides.length > 1 ? 's' : ''}</span>
                </span>
                <div style={{ width: 40 }} />
            </header>

            {/* ── Liste des slides ── */}
            <div className="cpc-combine-album__list">
                {combineSlides.map((slide, idx) => {
                    const firstFile = slide.files?.[0];
                    const isVideo   = firstFile?.type?.startsWith('video/');
                    const src       = firstFile ? URL.createObjectURL(firstFile) : null;
                    const isMemo    = !firstFile; // slide texte pur

                    return (
                        <div key={idx} className="cpc-combine-album__slide">
                            {/* Numéro */}
                            <div className="cpc-combine-album__slide-num">{idx + 1}</div>

                            {/* Aperçu média ou icône texte */}
                            <div className="cpc-combine-album__slide-media">
                                {src ? (
                                    isVideo
                                        ? <video src={src} className="cpc-combine-album__slide-thumb" muted playsInline preload="metadata" />
                                        : <img src={src} alt={`Slide ${idx + 1}`} className="cpc-combine-album__slide-thumb" />
                                ) : (
                                    <div className="cpc-combine-album__slide-thumb cpc-combine-album__slide-thumb--text">
                                        <FileText size={20} strokeWidth={1.5} />
                                    </div>
                                )}
                            </div>

                            {/* Contenu textuel */}
                            <div className="cpc-combine-album__slide-content">
                                <span className="cpc-combine-album__slide-type">
                                    {isMemo ? 'Mémo' : slide.files?.length > 1 ? `${slide.files.length} médias` : isVideo ? 'Vidéo' : 'Photo'}
                                </span>
                                {slide.caption ? (
                                    <p className="cpc-combine-album__slide-caption">
                                        {slide.caption.slice(0, 80)}{slide.caption.length > 80 ? '…' : ''}
                                    </p>
                                ) : (
                                    <p className="cpc-combine-album__slide-caption cpc-combine-album__slide-caption--empty">
                                        Pas de description
                                    </p>
                                )}
                                <div className="cpc-combine-album__slide-tags">
                                    {slide.location && (
                                        <span className="cpc-combine-album__slide-tag">
                                            📍 {slide.location.address?.split(',')[0]}
                                        </span>
                                    )}
                                    {slide.doc && (
                                        <span className="cpc-combine-album__slide-tag">
                                            📄 {slide.doc.name?.slice(0, 20)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Supprimer */}
                            <button
                                className="cpc-combine-album__slide-del"
                                onClick={() => setCombineSlides(prev => prev.filter((_, i) => i !== idx))}
                                aria-label="Supprimer ce slide"
                            >
                                <X size={16} strokeWidth={2} />
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* ── Footer : + Ajouter un slide + Partager ── */}
            <div className="cpc-combine-album__footer">
                <button
                    className="cpc-combine-album__add-btn"
                    onClick={() => { setCombineStep('intro'); }}
                >
                    + Ajouter un slide
                </button>
                <button
                    className="cpc-combine-album__publish-btn"
                    disabled={combineSlides.length === 0 || albumPublishing}
                    onClick={() => {
                        if (albumPublishing) return;
                        setAlbumPublishing(true);
                        sessionStorage.removeItem(SESSION_KEY);
                        sessionStorage.removeItem('cpc_caption');
                        sessionStorage.removeItem('cpc_page');
                        onPublishAlbum?.({ slides: combineSlides });
                    }}
                >
                    {albumPublishing ? <span className="cpc-spinner" /> : 'Partager'}
                </button>
            </div>
        </div>
        );
    };

    /* ════════════════════════════════════
       RENDU PAGE CAPTION
    ════════════════════════════════════ */
    const renderCaption = () => {
        const firstItem = gallery[0];
        return (
            <CaptionSheet
                gallery={gallery}
                user={user}
                authorId={authorId}
                tab={tab}
                pageEnter={pageEnter}
                canPublish={canPublish}
                isPublishing={isPublishing}
                caption={caption}
                setCaption={setCaption}
                captionRef={captionRef}
                docRef={docRef}
                onBack={(targetTab) => {
                    if (tab === 'combine') {
                        // Retour depuis slide-memo → retour intro
                        setCombineStep('intro');
                        setPage('gallery');
                        return;
                    }
                    if (targetTab) setTab(targetTab);
                    setPage('gallery');
                }}
                onPublish={publish}
                combineStep={combineStep}
                setCombineStep={setCombineStep}
                combineSlides={combineSlides}
                setCombineSlides={setCombineSlides}
            />
        );
    };

    /*
════════════════════════════════════
       RENDU RACINE
════════════════════════════════════ */
    return (
        <div className="cpc-root">
            {/* Pages */}
            <div className={`cpc-stage${page === 'caption' ? ' cpc-stage--caption' : ''}`}>
                <div className="cpc-pane cpc-pane--gallery">
                    {renderGallery()}
                </div>
                <div className="cpc-pane cpc-pane--caption">
                    {renderCaption()}
                </div>
            </div>

            {/* Barre onglets — masquée sur la page caption */}
            {page === 'gallery' && (
                <nav className="cpc-tabs" aria-label="Type de publication">
                    {TABS.map(t => (
                        <button
                            key={t.id}
                            className={`cpc-tab${tab === t.id ? ' cpc-tab--on' : ''}`}
                            onClick={() => handleTabChange(t.id)}
                            type="button"
                        >
                            {t.label}
                        </button>
                    ))}
                </nav>
            )}

            {/* Inputs fichier — image seulement pour MOMENT, vidéo seulement pour REEL, une seule */}
            <input ref={fileRef} type="file"
                accept={tab === 'moment' ? 'image/*' : tab === 'reel' ? 'video/*' : 'image/*,video/*'}
                multiple={tab !== 'moment' && tab !== 'reel'}
                hidden onChange={loadFiles} />
            <input ref={camRef} type="file"
                accept={tab === 'moment' ? 'image/*' : tab === 'reel' ? 'video/*' : 'image/*,video/*'}
                capture="environment" hidden onChange={loadFiles} />
        </div>
    );
};

export default CreatePostComposer;
