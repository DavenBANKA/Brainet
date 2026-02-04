import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
// Force CSS refresh
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Trophy,
    ShoppingBag,
    Users,
    Zap,
    BookOpen,
    Calendar,
    Award,
    ArrowRight,
    Edit2,
    Edit3,
    Camera,
    MapPin,
    Globe,
    Info,
    MessageSquare,
    Eye,
    Plus,
    Briefcase,
    GraduationCap,
    Code,
    FolderPlus,
    X,
    Check,
    Star
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SocialFeed from '../components/SocialFeed';
// import './SocialPage.css'; // Moved to index.css for global test

const SocialPage = () => {
    const { user, role, organization, updateUser } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const targetUserId = searchParams.get('user');

    const [profileData, setProfileData] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [userStats, setUserStats] = useState({ xp_points: 0, level: 1 });
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [viewerGroups, setViewerGroups] = useState([]);
    const [achievements, setAchievements] = useState([]);

    // Edit Modal State
    const [showEditModal, setShowEditModal] = useState(false);
    const [showAddSectionModal, setShowAddSectionModal] = useState(false);
    const [editForm, setEditForm] = useState({
        first_name: '',
        last_name: '',
        headline: '',
        bio: '',
        location: ''
    });
    const [updating, setUpdating] = useState(false);
    const [activeTab, setActiveTab] = useState('posts');
    const [relationships, setRelationships] = useState([]); // List of followers or following

    const authorId = user?.id || organization?.id;
    const authorType = user ? 'student' : 'organization';
    const isOwnProfile = !targetUserId || String(targetUserId) === String(user?.id);
    const userIdToFetch = targetUserId || user?.id;

    const fetchData = async () => {
        if (!userIdToFetch) return;
        setLoading(true);
        try {
            const currentType = targetUserId ? 'student' : authorType;
            const [profileRes, leaderboardRes, statsRes, groupsRes, achieveRes] = await Promise.all([
                axios.get(`/social/profile/${userIdToFetch}?userType=${currentType}&viewerId=${authorId || ''}`),
                axios.get('/gamification/leaderboard'),
                axios.get(`/gamification/stats/${userIdToFetch}/${currentType}`).catch(() => ({ data: { xp_points: 0, level: 1 } })),
                axios.get(`/students/${userIdToFetch}/groups`).catch(() => ({ data: [] })),
                axios.get(`/social/profile/${userIdToFetch}/achievements`).catch(() => ({ data: [] }))
            ]);

            const pData = profileRes.data;
            setProfileData(pData);
            setLeaderboard(leaderboardRes.data);
            setUserStats(statsRes.data || { xp_points: 0, level: 1 });
            setGroups(groupsRes.data || []);
            setAchievements(achieveRes.data || []);
            setIsFollowing(pData.isFollowing || false);

            // Fetch viewer's joined groups if on someone else's profile
            if (!isOwnProfile && authorId) {
                try {
                    const vGroupsRes = await axios.get(`/students/${authorId}/groups`);
                    setViewerGroups(vGroupsRes.data || []);
                } catch (e) {
                    console.error("Viewer groups fetch failed", e);
                }
            } else if (isOwnProfile) {
                setViewerGroups(groupsRes.data || []);
            }

            // Sync edit form
            setEditForm({
                first_name: pData.first_name || '',
                last_name: pData.last_name || '',
                headline: pData.headline || '',
                bio: pData.bio || '',
                location: pData.location || ''
            });

        } catch (error) {
            console.error('Erreur SocialPage data:', error);
            if (!profileData && !targetUserId && user) {
                setProfileData({ ...user, first_name: user.firstName, last_name: user.lastName, displayName: `${user.firstName} ${user.lastName}` });
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (userIdToFetch) fetchData();
    }, [targetUserId, user?.id]);

    const fetchRelationships = async (type) => {
        try {
            const endpoint = type === 'following' ? 'following' : 'followers';
            const { data } = await axios.get(`/social/profile/${userIdToFetch}/${endpoint}`);
            setRelationships(data);
        } catch (error) {
            console.error("Error fetching relationships", error);
        }
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        if (tab === 'following' || tab === 'followers') {
            fetchRelationships(tab === 'following' ? 'following' : 'followers');
        }
    };

    const handleToggleFollow = async () => {
        if (!authorId) return navigate('/login');
        try {
            const { data } = await axios.post('/social/follow', {
                followerId: authorId,
                followerType: authorType,
                followingId: userIdToFetch,
                followingType: 'student' // for now fixed to student
            });
            setIsFollowing(data.followed);
        } catch (error) {
            console.error("Follow error", error);
        }
    };

    const handleStartChat = async () => {
        if (!authorId) return navigate('/login');
        try {
            const { data } = await axios.post('/messages/conversations/init', {
                userId1: authorId,
                type1: authorType,
                userId2: userIdToFetch,
                type2: 'student'
            });
            navigate('/dashboard/messages');
        } catch (error) {
            console.error("Chat init error", error);
        }
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setUpdating(true);
        try {
            const res = await axios.post('/social/profile/update', {
                userId: authorId,
                userType: authorType,
                ...editForm
            });

            // Update global user context so nav updates
            if (isOwnProfile) {
                updateUser({
                    ...user,
                    firstName: editForm.first_name,
                    lastName: editForm.last_name,
                    headline: editForm.headline
                });
            }

            setShowEditModal(false);
            fetchData(); // Refresh
        } catch (error) {
            alert("Erreur lors de la mise à jour");
        } finally {
            setUpdating(false);
        }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('userId', authorId);
        formData.append('userType', authorType);
        formData.append('avatar', file);

        try {
            setLoading(true);
            const res = await axios.post('/upload/avatar', formData);
            setProfileData(prev => ({ ...prev, avatar_url: res.data.url }));
            if (isOwnProfile) {
                updateUser({ ...user, avatar_url: res.data.url });
            }
        } catch (error) {
            console.error('Avatar upload failed', error);
            alert('Erreur lors de la mise à jour de la photo');
        } finally {
            setLoading(false);
        }
    };

    const handleCoverChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('userId', authorId);
        formData.append('userType', authorType);
        formData.append('cover', file);

        try {
            setLoading(true);
            const res = await axios.post('/upload/cover', formData);
            // Mettre à jour localement
            setProfileData(prev => ({ ...prev, cover_url: res.data.url }));
        } catch (error) {
            console.error('Cover upload failed', error);
            alert('Erreur lors de la mise à jour de la bannière');
        } finally {
            setLoading(false);
        }
    };

    if (!profileData && loading) {
        return (
            <div className="profile-loading-screen" style={{ padding: '80px', textAlign: 'center' }}>
                <div className="pulse-loader"></div>
                <p style={{ marginTop: '20px', color: 'var(--text-muted)', fontWeight: '600' }}>Chargement de l'univers Élite...</p>
            </div>
        );
    }

    if (!profileData) return <div style={{ padding: '40px', textAlign: 'center' }}>Profil introuvable.</div>;

    const displayName = profileData.displayName || (profileData.first_name ? `${profileData.first_name} ${profileData.last_name || ''}` : profileData.name || 'Étudiant Anonyme');
    const avatarUrl = profileData.avatar_url
        ? (profileData.avatar_url.startsWith('http') ? profileData.avatar_url : `http://localhost:3000${profileData.avatar_url}`)
        : null;

    const profileIndex = leaderboard.findIndex(l => String(l.student_id) === String(profileData.id));
    const stats = profileData.stats || { followersCount: 0, followingCount: 0, postsCount: 0 };

    return (
        <div className="profile-page-root">
            <div className="profile-container-main">

                {/* HEADER CARD */}
                {/* HEADER CARD - ARCHITECTURE ÉLITE */}
                <div className="profile-header-card-refreshed shadow-pro">
                    {/* BANNER AERO */}
                    <div className="profile-cover-aero" style={
                        profileData.cover_url
                            ? { backgroundImage: `url(${profileData.cover_url.startsWith('http') ? profileData.cover_url : `http://localhost:3000${profileData.cover_url}`})` }
                            : {}
                    }>
                        <div className="banner-overlay-soft"></div>

                        {/* EDIT COVER BTN */}
                        {isOwnProfile && (
                            <>
                                <input
                                    type="file"
                                    id="cover-upload-input"
                                    style={{ display: 'none' }}
                                    onChange={handleCoverChange}
                                    accept="image/*"
                                />
                                <button className="edit-cover-btn-aero" onClick={() => document.getElementById('cover-upload-input').click()}>
                                    <Camera size={14} />
                                </button>
                            </>
                        )}

                        {/* EDIT PROFILE PILL BUTTON (ON BANNER) */}
                        {isOwnProfile ? (
                            <button className="edit-profile-pill-btn" onClick={() => setShowEditModal(true)}>
                                <Edit3 size={14} /> Modifier le profil
                            </button>
                        ) : (
                            <div className="profile-action-btns-banner">
                                <button className={`follow-pill-btn ${isFollowing ? 'following' : ''}`} onClick={handleToggleFollow}>
                                    {isFollowing ? <Check size={14} /> : <Plus size={14} />}
                                    {isFollowing ? 'Abonné' : 'Suivre'}
                                </button>
                                <button className="message-pill-btn" onClick={handleStartChat}>
                                    <MessageSquare size={14} /> Message
                                </button>
                            </div>
                        )}
                    </div>

                    {/* HERO INFO BLOCK */}
                    <div className="profile-hero-block">
                        <div className="avatar-overlap-wrapper">
                            <div className="profile-avatar-giant-refreshed">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt={displayName} />
                                ) : (
                                    <div className="avatar-placeholder-giant-refreshed">
                                        {displayName[0]}
                                    </div>
                                )}
                                {isOwnProfile && (
                                    <>
                                        <input
                                            type="file"
                                            id="avatar-upload-input"
                                            style={{ display: 'none' }}
                                            onChange={handleAvatarChange}
                                            accept="image/*"
                                        />
                                        <div className="avatar-edit-badge" onClick={() => document.getElementById('avatar-upload-input').click()}>
                                            <Camera size={14} />
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="hero-details-column">
                            <div className="hero-name-row">
                                <h1 className="hero-name-text">{displayName}</h1>
                                {profileData.userType === 'organization' ? (
                                    <div className="profile-badge-enterprise">ENTREPRISE</div>
                                ) : (
                                    <div className="profile-badge-elite">ÉLITE PLATINE</div>
                                )}
                            </div>

                            {/* NEW: Achievement Badges Row */}
                            <div className="profile-achievement-badges">
                                {achievements.map((ach, idx) => (
                                    <div key={idx} className={`mini-achievement-badge ${ach.achievement_type}`} title={ach.achievement_type.toUpperCase()}>
                                        {ach.achievement_type === 'boss' ? <Trophy size={14} fill="currentColor" /> :
                                            ach.achievement_type === 'legend' ? <Star size={14} fill="currentColor" /> :
                                                ach.achievement_type === 'master' ? <Award size={14} fill="currentColor" /> :
                                                    <Zap size={14} fill="currentColor" />}
                                        <span>{ach.achievement_type}</span>
                                    </div>
                                ))}
                            </div>

                            <p className="profile-bio-lite">Passionné par l'apprentissage continu et l'innovation éducative sur Brainet.</p>
                            <p className="hero-headline">{profileData.headline || "Étudiant @ Brainet Academy"}</p>

                            <div className="hero-meta-row">
                                <span className="meta-item-geo"><MapPin size={12} /> {profileData.location || 'Localisation inconnue'}</span>
                                <span className="meta-dot">•</span>
                                <span className="meta-item-link" onClick={() => setActiveTab('followers')}>Plus de {stats.followersCount} relations</span>
                            </div>

                            <div className="hero-stats-bar">
                                <div className="stat-pill-item" onClick={() => setActiveTab('followers')}>
                                    <Users size={16} className="stat-icon" />
                                    <strong>{stats.followersCount}</strong>
                                    <span>Abonnés</span>
                                </div>
                                <div className="stat-pill-item">
                                    <Trophy size={16} className="stat-icon" />
                                    <strong>{userStats.xp_points}</strong>
                                    <span>XP</span>
                                </div>
                                <div className="stat-pill-item">
                                    <Zap size={16} className="stat-icon" />
                                    <strong>4</strong>
                                    <span>Jours de série</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* CONTENT GRID */}
                <div className="profile-grid-layout">
                    <div className="profile-left-col">

                        {/* ANALYTICS SECTION */}
                        <div className="profile-card shadow-pro mt-4">
                            <div className="card-header-elite">
                                <div className="header-title-row">
                                    <h3>Analyses</h3>
                                    {isOwnProfile && <div className="private-badge"><Eye size={12} /> Privé pour vous</div>}
                                </div>
                            </div>
                            <div className="analytics-grid">
                                <div className="analytics-item">
                                    <div className="a-icon-box blue"><Zap size={20} fill="#1e40af" /></div>
                                    <div className="a-info">
                                        <strong>{userStats.xp_points}</strong>
                                        <span>Points XP accumulés</span>
                                    </div>
                                </div>
                                <div className="analytics-item">
                                    <div className="a-icon-box orange"><Trophy size={20} fill="#f59e0b" /></div>
                                    <div className="a-info">
                                        <strong>#{profileIndex !== -1 ? profileIndex + 1 : '--'}</strong>
                                        <span>Classement Global</span>
                                    </div>
                                </div>
                                <div className="analytics-item">
                                    <div className="a-icon-box purple"><MessageSquare size={20} fill="#8b5cf6" /></div>
                                    <div className="a-info">
                                        <strong>{stats.postsCount}</strong>
                                        <span>Publications totales</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ABOUT SECTION */}
                        <div className="profile-card shadow-pro mt-4">
                            <div className="card-header-elite">
                                <div className="header-title-row">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div className="a-icon-box blue" style={{ width: '28px', height: '28px' }}><Info size={16} /></div>
                                        <h3>Infos</h3>
                                    </div>
                                </div>
                                {isOwnProfile && (
                                    <button className="icon-btn-lite-elite" onClick={() => setShowEditModal(true)}>
                                        <Edit2 size={14} />
                                        <span>Modifier</span>
                                    </button>
                                )}
                            </div>
                            <div className="about-content-pro">
                                <p className="bio-text-elite">
                                    {profileData.bio || "Aucune description fournie. Cliquez sur modifier pour ajouter votre bio !"}
                                </p>
                            </div>
                        </div>

                        {/* ACTIVITY SECTION */}
                        <div className="profile-card shadow-pro mt-4">
                            <div className="card-header-elite">
                                <div className="header-title-row">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div className="a-icon-box blue" style={{ width: '28px', height: '28px' }}><Zap size={16} /></div>
                                        <h3>Activité</h3>
                                    </div>
                                </div>
                                <button className="icon-btn-lite-elite" onClick={() => navigate('/dashboard/social')}>
                                    <Globe size={14} />
                                    <span>Fil Global</span>
                                </button>
                            </div>

                            <div className="activity-tabs-elite">
                                <button
                                    className={`tab-elite ${activeTab === 'posts' ? 'active' : ''}`}
                                    onClick={() => handleTabChange('posts')}
                                >
                                    Posts <span className="tab-count-badge">{stats.postsCount}</span>
                                </button>
                                <button
                                    className={`tab-elite ${activeTab === 'following' ? 'active' : ''}`}
                                    onClick={() => handleTabChange('following')}
                                >
                                    Abonnements <span className="tab-count-badge">{stats.followingCount}</span>
                                </button>
                                <button
                                    className={`tab-elite ${activeTab === 'followers' ? 'active' : ''}`}
                                    onClick={() => handleTabChange('followers')}
                                >
                                    Abonnés <span className="tab-count-badge">{stats.followersCount}</span>
                                </button>
                            </div>

                            <div className="activity-feed-pro-wrapper">
                                {activeTab === 'posts' ? (
                                    <SocialFeed
                                        user={user}
                                        role={role}
                                        organization={organization}
                                        filterMode="global"
                                        groups={viewerGroups}
                                        onRefreshGroups={fetchData}
                                        hideInternalProfileHeader={true}
                                    />
                                ) : (
                                    <div className="relationships-grid-elite">
                                        {relationships.length === 0 ? (
                                            <div className="empty-state-elite">
                                                <Users size={32} color="#cbd5e1" />
                                                <p>Aucun utilisateur trouvé.</p>
                                            </div>
                                        ) : (
                                            relationships.map((rel, i) => (
                                                <div key={i} className="relationship-card-elite" onClick={() => navigate(`/dashboard/social?user=${rel.profile?.id}`)}>
                                                    <div className="rel-avatar">
                                                        {rel.profile?.avatar_url ? (
                                                            <img src={rel.profile.avatar_url.startsWith('http') ? rel.profile.avatar_url : `http://localhost:3000${rel.profile.avatar_url}`} alt="" />
                                                        ) : (
                                                            <span>{rel.profile?.name?.[0] || 'U'}</span>
                                                        )}
                                                    </div>
                                                    <div className="rel-info">
                                                        <strong>{rel.profile?.name}</strong>
                                                        <span>{rel.profile?.headline || 'Membre Brainet'}</span>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="profile-right-col">

                        {/* SETTINGS SHORTCUT CARD */}
                        <div className="profile-card shadow-pro mb-4 settings-shortcut-card">
                            <div className="setting-row-elite" onClick={() => navigate('/settings')}>
                                <div className="setting-info">
                                    <strong>Langue du profil</strong>
                                    <span>Français</span>
                                </div>
                                <Edit2 size={14} className="edit-icon-subtle" />
                            </div>
                            <div className="setting-divider"></div>
                            <div className="setting-row-elite">
                                <div className="setting-info">
                                    <strong>Profil public et URL</strong>
                                    <span className="truncate-url">www.brainet.io/in/{profileData.id.substring(0, 8)}</span>
                                </div>
                                <Edit2 size={14} className="edit-icon-subtle" />
                            </div>
                        </div>

                        {/* BOUTIQUE ELITE */}
                        <div className="profile-card shadow-pro mt-4 boutique-elite-card-refreshed">
                            <div className="boutique-header-refreshed">
                                <Zap size={16} fill="#1e40af" style={{ color: '#1e40af' }} />
                                <h4>BOUTIQUE ÉLITE</h4>
                            </div>
                            <p className="boutique-sub">Échangez vos XP maintenant</p>

                            <div className="xp-shield-visual">
                                <div className="shield-bg">
                                    <Zap size={28} fill="white" color="white" />
                                    <span>{userStats.xp_points} XP</span>
                                </div>
                            </div>

                            <button className="boutique-cta-full" onClick={() => navigate('/dashboard/rewards')}>
                                Accéder à la Boutique
                            </button>
                        </div>

                        <div className="profile-card shadow-pro mt-4">
                            <div className="card-header-elite" style={{ padding: '20px 20px 10px' }}>
                                <div className="header-title-row">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div className="a-icon-box orange" style={{ width: '24px', height: '24px' }}><Users size={14} /></div>
                                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Pionniers Suggestion</h4>
                                    </div>
                                </div>
                            </div>
                            <div className="sidebar-content-elite" style={{ padding: '10px 20px 20px' }}>
                                {leaderboard.filter(l => String(l.student_id) !== String(userIdToFetch)).slice(0, 3).map((l, i) => (
                                    <div key={i} className="person-recommendation-elite" onClick={() => navigate(`/dashboard/social?user=${l.student_id}`)}>
                                        <div className="person-avatar-elite">
                                            {l.student.avatar_url ? (
                                                <img src={l.student.avatar_url.startsWith('http') ? l.student.avatar_url : `http://localhost:3000${l.student.avatar_url}`} alt="avatar" style={{ width: '100%', height: '100%', borderRadius: '12px', objectFit: 'cover' }} />
                                            ) : (
                                                <span>{l.student.firstName?.[0]}</span>
                                            )}
                                        </div>
                                        <div className="person-info-elite">
                                            <strong>{l.student.firstName} {l.student.lastName}</strong>
                                            <span>{l.xp_points} XP • Membre Élite</span>
                                            <button className="follow-btn-mini-elite">+ Suivre</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="sidebar-footer-elite" onClick={() => navigate('/dashboard/social')}>
                                <span>Voir toutes les suggestions</span>
                            </div>
                            <div className="sidebar-footer-elite" onClick={() => navigate('/dashboard/social')}>
                                <span>Voir toutes les suggestions</span>
                            </div>
                        </div>

                        {/* ELITE SIDEBAR FOOTER */}
                        <div className="elite-sidebar-footer-corporate">
                            <div className="footer-links-row">
                                <span onClick={() => navigate('/about')}>À propos</span>
                                <span onClick={() => navigate('/terms')}>Règles</span>
                                <span onClick={() => navigate('/help')}>Aide</span>
                            </div>
                            <div className="corporate-copyright">
                                <img src="/logo.png" alt="Brainet" className="mini-footer-logo" onError={(e) => e.target.style.display = 'none'} />
                                <span>Brainet Corporate © 2026</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* EDIT PROFILE MODAL */}
            {showEditModal && createPortal(

                <div className="elite-modal-overlay-fixed">
                    <div className="elite-modal-content-fixed">
                        <div className="modal-header-fb">
                            <h3>Modifier votre profil Pro</h3>
                            <button className="modal-close-btn" onClick={() => setShowEditModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <form className="profile-edit-form" onSubmit={handleUpdateProfile}>
                            {profileData.userType === 'organization' ? (
                                <div className="form-group-elite">
                                    <label>Nom de l'entreprise</label>
                                    <input
                                        type="text"
                                        className="elite-input"
                                        value={editForm.name}
                                        onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                    />
                                </div>
                            ) : (
                                <div className="form-grid">
                                    <div className="form-group-elite">
                                        <label>Prénom</label>
                                        <input
                                            type="text"
                                            className="elite-input"
                                            value={editForm.first_name}
                                            onChange={e => setEditForm({ ...editForm, first_name: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group-elite">
                                        <label>Nom</label>
                                        <input
                                            type="text"
                                            className="elite-input"
                                            value={editForm.last_name}
                                            onChange={e => setEditForm({ ...editForm, last_name: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="form-group-elite">
                                <label>Titre (Headline)</label>
                                <input
                                    type="text"
                                    className="elite-input"
                                    placeholder="Ex: Passionné par l'IA..."
                                    value={editForm.headline}
                                    onChange={e => setEditForm({ ...editForm, headline: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Localisation</label>
                                <input
                                    type="text"
                                    className="elite-input"
                                    placeholder="Ville, Pays"
                                    value={editForm.location}
                                    onChange={e => setEditForm({ ...editForm, location: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Infos / Bio</label>
                                <textarea
                                    className="elite-textarea"
                                    rows="4"
                                    value={editForm.bio}
                                    onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                                />
                            </div>
                            <div className="modal-footer-fb">
                                <button type="button" className="cancel-btn-elite" onClick={() => setShowEditModal(false)}>Annuler</button>
                                <button type="submit" className="save-btn-elite" disabled={updating}>
                                    {updating ? "Mise à jour..." : "Enregistrer"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}
            {/* ADD SECTION MODAL */}
            {showAddSectionModal && createPortal(
                <div className="elite-modal-overlay-fixed">
                    <div className="elite-modal-content-fixed">
                        <div className="modal-header-fb">
                            <h3>Ajouter une section au profil</h3>
                            <button className="modal-close-btn" onClick={() => setShowAddSectionModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body-fb" style={{ padding: '24px' }}>
                            <p style={{ color: '#64748b', marginBottom: '20px', fontSize: '0.95rem' }}>
                                Enrichissez votre profil professionnel en ajoutant des sections détaillées.
                            </p>
                            <div className="add-section-grid">
                                {[
                                    { icon: <Briefcase size={20} />, title: "Expérience", desc: "Stages, alternances, CDD/CDI..." },
                                    { icon: <GraduationCap size={20} />, title: "Formation", desc: "Écoles, universités, bootcamps..." },
                                    { icon: <Award size={20} />, title: "Certifications", desc: "Diplômes, badges, accréditations..." },
                                    { icon: <Code size={20} />, title: "Compétences", desc: "Langages, outils, soft skills..." },
                                    { icon: <Globe size={20} />, title: "Langues", desc: "Niveaux de langues parlées..." },
                                    { icon: <FolderPlus size={20} />, title: "Projets", desc: "Réalisations personnelles ou pro..." }
                                ].map((item, i) => (
                                    <button
                                        key={i}
                                        className="add-section-btn-card"
                                        onClick={() => {
                                            alert(`L'ajout de la section "${item.title}" sera bientôt disponible !`);
                                            setShowAddSectionModal(false);
                                        }}
                                    >
                                        <div className="icon-box-section">{item.icon}</div>
                                        <div className="text-box-section">
                                            <strong>{item.title}</strong>
                                            <span>{item.desc}</span>
                                        </div>
                                        <ArrowRight size={16} className="arrow-go" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default SocialPage;
