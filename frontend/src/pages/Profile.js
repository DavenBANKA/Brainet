import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Camera, MapPin, Edit2, UserPlus, UserCheck, Settings, MoreVertical, X, Share2, Link, Mail, Copy, Check, Info, Trash2, Video, FileText, Layers } from 'lucide-react';
import axios from 'axios';
import { getImageUrl, getAvatarUrl } from '../utils/imageUtils';
import BadgeIcon from '../components/BadgeIcon';
import './Profile.css';

const Profile = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const targetUserIdFromQuery = searchParams.get('user');
    const isOwnProfile = !targetUserIdFromQuery || targetUserIdFromQuery === user?.id;
    const profileUserId = targetUserIdFromQuery || user?.id;

    const [activeTab, setActiveTab] = useState('photos');
    const [loading, setLoading] = useState(true);
    const [targetUser, setTargetUser] = useState(null);
    const [posts, setPosts] = useState([]);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);
    const [stats, setStats] = useState({ followersCount: 0, followingCount: 0, postsCount: 0 });
    const [profileData, setProfileData] = useState({
        firstName: '', lastName: '', headline: '', location: '',
        bio: '', badge_type: null, avatar_url: null, cover_url: null, username: null
    });
    const coverInputRef = useRef(null);
    const [lightbox, setLightbox] = useState(null);
    // Invite sheet state
    const [showInvite, setShowInvite] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            if (!profileUserId) return;
            setLoading(true);
            try {
                const res = await axios.get(`/social/profile/${profileUserId}${!isOwnProfile ? `?viewerId=${user?.id}` : ''}`);
                if (res.data) {
                    setTargetUser(res.data);
                    setIsFollowing(res.data.isFollowing || false);
                    const s = res.data.settings && typeof res.data.settings === 'object' ? res.data.settings : {};
                    setProfileData({
                        firstName: res.data.first_name || '',
                        lastName: res.data.last_name || '',
                        headline: res.data.headline || '',
                        location: res.data.location || '',
                        bio: res.data.bio || '',
                        badge_type: res.data.badge_type || null,
                        avatar_url: res.data.avatar_url || null,
                        cover_url: res.data.cover_url || null,
                        username: s.username || null
                    });
                    setStats({
                        followersCount: res.data.stats?.followersCount || 0,
                        followingCount: res.data.stats?.followingCount || 0,
                        postsCount: res.data.stats?.postsCount || 0
                    });
                    const postsRes = await axios.get(`/social/feed?profileUserId=${profileUserId}`);
                    if (postsRes.data) setPosts(postsRes.data);
                }
            } catch (error) {
                console.error('Error fetching profile:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [profileUserId, isOwnProfile, user?.id]);

    // Fermer lightbox avec Escape
    useEffect(() => {
        if (!lightbox && !showInvite) return;
        const onKey = (e) => {
            if (e.key === 'Escape') { setLightbox(null); setShowInvite(false); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [lightbox, showInvite]);

    const siteUrl = process.env.REACT_APP_PUBLIC_URL || process.env.REACT_APP_API_URL?.replace('/api', '') || 'https://www.lebrainet.com';
    const profileUrl = `${siteUrl}/dashboard/profile?user=${profileUserId}`;

    const handleCopyLink = async () => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(profileUrl);
            } else {
                // Fallback pour HTTP (dev local)
                const ta = document.createElement('textarea');
                ta.value = profileUrl;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* ignore */ }
    };

    const handleShareNative = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `${fullName} sur Brainet`,
                    text: `Rejoins ${fullName} sur Brainet !`,
                    url: profileUrl
                });
            } catch { /* ignore */ }
        } else {
            handleCopyLink();
        }
    };

    const handleShareEmail = () => {
        const subject = encodeURIComponent(`Rejoins ${fullName} sur Brainet`);
        const body = encodeURIComponent(`Salut !\n\nJe t'invite à rejoindre Brainet et à suivre ${fullName}.\n\nClique ici : ${profileUrl}`);
        window.open(`mailto:?subject=${subject}&body=${body}`);
    };

    const handleToggleFollow = async () => {
        if (!user || followLoading) return;
        setFollowLoading(true);
        try {
            const { data } = await axios.post('/social/follow', {
                followerId: user.id, followerType: 'student',
                followingId: profileUserId, followingType: 'student'
            });
            setIsFollowing(data.followed);
            setStats(prev => ({ ...prev, followersCount: data.stats?.followersCount ?? prev.followersCount }));
        } catch (err) { console.error('Follow error:', err); }
        finally { setFollowLoading(false); }
    };

    const _handleDeletePost = async (e, postId) => {
        e.stopPropagation();
        if (!window.confirm('Voulez-vous vraiment supprimer ce post ?')) return;

        try {
            await axios.delete(`/social/posts/${postId}?userId=${user.id}&userType=student`);
            setPosts(prev => prev.filter(p => p.id !== postId));
            // Le compteur d'affichage utilise posts.length, donc il se mettra à jour automatiquement
        } catch (err) {
            console.error('Delete post error:', err);
            alert('Erreur lors de la suppression du post');
        }
    };

    const handleCoverChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append('userId', user.id);
        fd.append('userType', 'student');
        fd.append('cover', file);
        try {
            const res = await axios.post('/upload/cover', fd);
            if (res.data?.url) {
                setProfileData(prev => ({ ...prev, cover_url: res.data.url }));
                updateUser({ cover_url: res.data.url });
            }
        } catch (err) { console.error(err); }
    };

    if (loading && !targetUser) {
        return <div className="pf-loading"><div className="pf-loading-spinner" /></div>;
    }

    const avatarUrl = profileData.avatar_url ? getImageUrl(profileData.avatar_url) : null;
    const coverUrl  = profileData.cover_url  ? getImageUrl(profileData.cover_url)  : null;
    const initials  = `${profileData.firstName?.[0] || ''}${profileData.lastName?.[0] || ''}`.toUpperCase() || '?';
    const fullName  = `${profileData.firstName} ${profileData.lastName}`.trim();

    // Helper pour extraire la miniature d'un post
    const getPostThumb = (post) => {
        let url = post.media_url;
        const type = post.media_type;

        // Extraction d'URL si c'est du JSON
        if (url && typeof url === 'string' && (url.startsWith('{') || url.startsWith('['))) {
            try {
                const parsed = JSON.parse(url);
                if (parsed.url) url = parsed.url;
                else if (Array.isArray(parsed) && parsed[0]) {
                    url = typeof parsed[0] === 'string' ? parsed[0] : parsed[0].url;
                }
                else if (parsed.slides && Array.isArray(parsed.slides) && parsed.slides[0]?.mediaUrl) {
                    const firstSlide = parsed.slides[0];
                    url = firstSlide.mediaUrl;
                    if (typeof url === 'string' && (url.startsWith('{') || url.startsWith('['))) {
                        const inner = JSON.parse(url);
                        url = inner.url || (Array.isArray(inner) ? (typeof inner[0] === 'string' ? inner[0] : inner[0].url) : null);
                    }
                }
            } catch (e) { }
        }

        if (type === 'video' || (typeof url === 'string' && /\.(mp4|webm|mov|avi)$/i.test(url))) {
            return { type: 'video', src: getAvatarUrl(url) };
        }
        if (type === 'images' || type === 'album' || (url && typeof url === 'string' && (url.includes('slides') || url.includes('parentAlbumId')))) {
            return { type: 'album', src: getAvatarUrl(url) };
        }
        if (type === 'document') {
            return { type: 'doc' };
        }
        if (url) {
            return { type: 'image', src: getAvatarUrl(url) };
        }
        return { type: 'text', content: post.content };
    };

    // Filtrage strict — pas de cadres vides
    const mediaPosts = posts.filter(p =>
        p.media_url &&
        (p.media_type === 'image' || p.media_type === 'photo' || p.media_type === 'images' || p.media_type === 'album' || (!p.media_type && p.media_url))
    );
    const videoPosts = posts.filter(p => p.media_url && (p.media_type === 'video' || (typeof p.media_url === 'string' && /\.(mp4|webm|mov|avi)$/i.test(p.media_url))));
    const textPosts  = posts.filter(p => !p.media_url && p.content && p.content.trim().length > 0);
    const displayPosts = activeTab === 'photos' ? mediaPosts : activeTab === 'videos' ? videoPosts : textPosts;

    return (
        <div className="pf-page">
            {/* ---- COVER ---- */}
            <div className="pf-cover">
                {coverUrl ? (
                    <img
                        src={coverUrl}
                        alt="cover"
                        className="pf-cover-img pf-clickable"
                        onClick={() => setLightbox({ src: coverUrl, type: 'cover' })}
                    />
                ) : (
                    <div className="pf-cover-placeholder" />
                )}
                {isOwnProfile && (
                    <>
                        <input
                            ref={coverInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleCoverChange}
                            style={{ display: 'none' }}
                        />
                        <button
                            className="pf-cover-edit-btn"
                            title="Changer la couverture"
                            onClick={e => { e.stopPropagation(); coverInputRef.current?.click(); }}
                            type="button"
                        >
                            <Camera size={16} />
                        </button>
                    </>
                )}
                <div className="pf-top-actions">
                    {isOwnProfile && (
                        <>
                            <button className="pf-top-btn" title="Version">
                                <Info size={15} />
                            </button>
                            <button className="pf-top-btn" onClick={() => navigate('/dashboard/settings')} title="Outils">
                                <img src="/outils.png" alt="Outils" style={{ width: 37, height: 37, objectFit: 'contain' }} />
                            </button>
                            <button className="pf-top-btn" onClick={() => navigate('/dashboard/info')} title="Informations">
                                <Settings size={17} />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* ---- AVATAR ---- */}
            <div className="pf-avatar-wrap">
                <div
                    className={`pf-avatar ${avatarUrl ? 'pf-clickable' : ''}`}
                    onClick={() => avatarUrl && setLightbox({ src: avatarUrl, type: 'avatar' })}
                >
                    {avatarUrl ? (
                        <img src={avatarUrl} alt={fullName} referrerPolicy="no-referrer" />
                    ) : (
                        <span className="pf-avatar-initials">{initials}</span>
                    )}
                </div>
            </div>

            {/* ---- INFOS ---- */}
            <div className="pf-info">
                <h1 className="pf-name">
                    {fullName}
                    {profileData.badge_type && <BadgeIcon type={profileData.badge_type} size={20} />}
                </h1>
                {profileData.username && (
                    <p className="pf-username" style={{ color: '#3b82f6', fontSize: 14, fontWeight: 600, margin: '2px 0 6px', fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}>@{profileData.username}</p>
                )}
                {profileData.headline && <p className="pf-headline">{profileData.headline}</p>}
                {profileData.location && (
                    <p className="pf-location"><MapPin size={13} />{profileData.location}</p>
                )}
            </div>

            {/* ---- STATS ---- */}
            <div className="pf-stats">
                <button
                    className="pf-stat pf-stat--btn"
                    onClick={() => navigate(`/dashboard/following?tab=followers&user=${profileUserId}`)}
                >
                    <span className="pf-stat-value">{stats.followersCount}</span>
                    <span className="pf-stat-label">followers</span>
                </button>
                <button
                    className="pf-stat pf-stat--btn"
                    onClick={() => navigate(`/dashboard/following?tab=following&user=${profileUserId}`)}
                >
                    <span className="pf-stat-value">{stats.followingCount}</span>
                    <span className="pf-stat-label">following</span>
                </button>
                <div className="pf-stat">
                    <span className="pf-stat-value">{posts.length}</span>
                    <span className="pf-stat-label">posts</span>
                </div>
            </div>

            {/* ---- BOUTONS ---- */}
            <div className="pf-actions">
                {isOwnProfile ? (
                    <>
                        <button className="pf-btn pf-btn--primary" onClick={() => navigate('/dashboard/account')}>
                            <Edit2 size={15} />Edit profile
                        </button>
                        <button className="pf-btn pf-btn--secondary" onClick={() => setShowInvite(true)}>
                            <UserPlus size={15} />Add friend
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            className={`pf-btn ${isFollowing ? 'pf-btn--secondary' : 'pf-btn--primary'}`}
                            onClick={handleToggleFollow}
                            disabled={followLoading}
                        >
                            {isFollowing ? <UserCheck size={15} /> : <UserPlus size={15} />}
                            {isFollowing ? 'Following' : 'Follow'}
                        </button>
                        <button
                            className="pf-btn pf-btn--secondary"
                            onClick={() => navigate(`/dashboard/messages?userId=${profileUserId}`)}
                        >
                            Message
                        </button>
                    </>
                )}
            </div>

            {/* ---- TABS ---- */}
            <div className="pf-tabs">
                <button className={`pf-tab ${activeTab === 'photos' ? 'pf-tab--active' : ''}`} onClick={() => setActiveTab('photos')}>Photos</button>
                <button className={`pf-tab ${activeTab === 'videos' ? 'pf-tab--active' : ''}`} onClick={() => setActiveTab('videos')}>Vidéos</button>
                <button className={`pf-tab ${activeTab === 'posts' ? 'pf-tab--active' : ''}`} onClick={() => setActiveTab('posts')}>Posts</button>
            </div>

            {/* ---- GRILLE ---- */}
            <div className="pf-grid">
                {displayPosts.length > 0 ? (
                    displayPosts.map(post => {
                        const thumb = getPostThumb(post);
                        return (
                            <div key={post.id} className="pf-grid-item" onClick={() => navigate(`/dashboard/social?post=${encodeURIComponent(post.id)}`)}>
                                {thumb.type === 'video' ? (
                                    <div className="pf-grid-media">
                                        <video src={thumb.src} muted playsInline />
                                        <div className="pf-grid-icon"><Video size={18} /></div>
                                    </div>
                                ) : thumb.type === 'album' ? (
                                    <div className="pf-grid-media">
                                        <img src={thumb.src} alt="" />
                                        <div className="pf-grid-icon"><Layers size={18} /></div>
                                    </div>
                                ) : thumb.type === 'doc' ? (
                                    <div className="pf-grid-text pf-grid-doc">
                                        <FileText size={32} />
                                        <span>Document</span>
                                    </div>
                                ) : thumb.type === 'image' ? (
                                    <img src={thumb.src} alt="" />
                                ) : (
                                    <div className="pf-grid-text"><p>{thumb.content}</p></div>
                                )}
                                

                            </div>
                        );
                    })
                ) : (
                    <div className="pf-empty">
                        <p>{activeTab === 'photos' ? 'Aucune photo' : activeTab === 'videos' ? 'Aucune vidéo' : 'Aucun post'}</p>
                    </div>
                )}
            </div>

            {/* ---- LIGHTBOX ---- */}
            {lightbox && (
                <div className="pf-lightbox" onClick={() => setLightbox(null)}>
                    <button className="pf-lightbox-close" onClick={() => setLightbox(null)}>
                        <X size={22} />
                    </button>
                    <img
                        src={lightbox.src}
                        alt=""
                        className={`pf-lightbox-img ${lightbox.type === 'avatar' ? 'pf-lightbox-img--avatar' : ''}`}
                        onClick={e => e.stopPropagation()}
                        referrerPolicy="no-referrer"
                        draggable={false}
                    />
                </div>
            )}

            {/* ---- INVITE BOTTOM SHEET ---- */}
            {showInvite && (
                <div className="pf-invite-overlay" onClick={() => setShowInvite(false)}>
                    <div className="pf-invite-sheet" onClick={e => e.stopPropagation()}>
                        <div className="pf-invite-handle" />
                        <div className="pf-invite-header">
                            <h3>Inviter un ami</h3>
                            <button className="pf-invite-close" onClick={() => setShowInvite(false)}>
                                <X size={18} />
                            </button>
                        </div>

                        {/* Aperçu du profil */}
                        <div className="pf-invite-preview">
                            <div className="pf-invite-avatar">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt="" referrerPolicy="no-referrer" />
                                ) : (
                                    <span>{initials}</span>
                                )}
                            </div>
                            <div className="pf-invite-preview-info">
                                <p className="pf-invite-name">{fullName}</p>
                                <p className="pf-invite-sub">Partage ton profil Brainet</p>
                            </div>
                        </div>

                        {/* Lien copiable */}
                        <div className="pf-invite-link-box">
                            <span className="pf-invite-link-text">{profileUrl}</span>
                            <button className="pf-invite-copy-btn" onClick={handleCopyLink}>
                                {copied ? <Check size={16} /> : <Copy size={16} />}
                                {copied ? 'Copié !' : 'Copier'}
                            </button>
                        </div>

                        {/* Options */}
                        <div className="pf-invite-options">
                            <button className="pf-invite-option" onClick={handleShareNative}>
                                <div className="pf-invite-option-icon" style={{ background: '#eff6ff', color: '#3b82f6' }}>
                                    <Share2 size={20} />
                                </div>
                                <span>Partager</span>
                            </button>
                            <button className="pf-invite-option" onClick={handleCopyLink}>
                                <div className="pf-invite-option-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                                    <Link size={20} />
                                </div>
                                <span>Lien</span>
                            </button>
                            <button className="pf-invite-option" onClick={handleShareEmail}>
                                <div className="pf-invite-option-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                                    <Mail size={20} />
                                </div>
                                <span>Email</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Profile;
