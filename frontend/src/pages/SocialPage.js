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
    Star,
    ShieldCheck,
    ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SocialFeed from '../components/SocialFeed';
import './Profile.css'; // Utilise les mêmes styles que Profile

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
    const [relationships, setRelationships] = useState([]);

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
            const endpoint = type === 'following' 
                ? `/social/following/${userIdToFetch}/student`
                : `/social/followers/${userIdToFetch}/student`;
            console.log('Fetching relationships from:', endpoint);
            const { data } = await axios.get(endpoint);
            console.log('Relationships data:', data);
            setRelationships(data || []);
        } catch (error) {
            console.error("Error fetching relationships", error);
            setRelationships([]);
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
                followingType: 'student'
            });
            setIsFollowing(data.followed);
        } catch (error) {
            console.error("Follow error", error);
        }
    };

    const handleStartChat = async () => {
        if (!authorId) return navigate('/login');
        const targetType = profileData?.author_type || 'student';
        try {
            const { data } = await axios.post('/messages/conversations/init', {
                userId1: authorId,
                type1: authorType,
                userId2: userIdToFetch,
                type2: targetType
            });
            navigate(`/dashboard/messages?userId=${userIdToFetch}&userType=${targetType}`);
        } catch (error) {
            console.error("Chat init error", error);
        }
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setUpdating(true);
        try {
            await axios.post('/social/profile/update', {
                userId: authorId,
                userType: authorType,
                ...editForm
            });

            if (isOwnProfile) {
                updateUser({
                    ...user,
                    firstName: editForm.first_name,
                    lastName: editForm.last_name,
                    headline: editForm.headline
                });
            }

            setShowEditModal(false);
            fetchData();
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
            setProfileData(prev => ({ ...prev, cover_url: res.data.url }));
        } catch (error) {
            alert('Erreur lors de la mise à jour de la bannière');
        } finally {
            setLoading(false);
        }
    };

    if (!profileData && loading) {
        return (
            <div className="profile-loading-screen" style={{ padding: '80px', textAlign: 'center' }}>
                <div className="pulse-loader"></div>
                <p style={{ marginTop: '20px', color: 'var(--text-muted)', fontWeight: '600' }}>Chargement...</p>
            </div>
        );
    }

    if (!profileData) return <div style={{ padding: '40px', textAlign: 'center' }}>Profil introuvable.</div>;

    const displayName = profileData.displayName || (profileData.first_name ? `${profileData.first_name} ${profileData.last_name || ''}` : profileData.name || 'Étudiant Anonyme');
    const avatarUrl = profileData.avatar_url
        ? (profileData.avatar_url.startsWith('http') ? profileData.avatar_url : `http://localhost:5000${profileData.avatar_url}`)
        : null;

    const profileIndex = leaderboard.findIndex(l => String(l.student_id) === String(profileData.id));
    const stats = profileData.stats || { followersCount: 0, followingCount: 0, postsCount: 0 };

    return (
        <div className="linkedin-profile-container">
            <div className="profile-main-layout">
                {/* LEFT COLUMN */}
                <div className="profile-left-col">
                    <section className="profile-card profile-intro-card">
                        <div className="profile-cover" style={
                            profileData.cover_url
                                ? { backgroundImage: `url(${profileData.cover_url.startsWith('http') ? profileData.cover_url : `http://localhost:5000${profileData.cover_url}`})`, backgroundSize: 'cover' }
                                : {}
                        }>
                            <div className="cover-overlay"></div>
                            {isOwnProfile && (
                                <>
                                    <input type="file" id="cover-upload" hidden onChange={handleCoverChange} accept="image/*" />
                                    <button className="cover-edit-btn" onClick={() => document.getElementById('cover-upload').click()}>
                                        <Camera size={16} />
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="profile-intro-content">
                            <div className="avatar-section">
                                <div className="profile-avatar-nexus">
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt={displayName} />
                                    ) : (
                                        <div className="avatar-placeholder">{displayName[0]}</div>
                                    )}
                                    {isOwnProfile && (
                                        <>
                                            <input type="file" id="avatar-upload" hidden onChange={handleAvatarChange} accept="image/*" />
                                            <label htmlFor="avatar-upload" className="avatar-edit-icon">
                                                <Camera size={18} />
                                            </label>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="profile-header-actions">
                                {isOwnProfile ? (
                                    <button className="btn-primary-pill" onClick={() => setShowEditModal(true)}>
                                        <Edit3 size={16} />
                                        <span>Modifier le profil</span>
                                    </button>
                                ) : (
                                    <div className="visitor-actions">
                                        <button className={`btn-primary-pill ${isFollowing ? 'btn-outline' : ''}`} onClick={handleToggleFollow}>
                                            {isFollowing ? 'Abonné' : '+ Suivre'}
                                        </button>
                                        <button className="btn-outline-pill" onClick={handleStartChat}>
                                            <MessageSquare size={16} />
                                            <span>Message</span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="profile-identity-info">
                                <div className="name-row">
                                    <h1>{displayName}</h1>
                                    <span className="verified-badge" title="Compte Élite">
                                        <Star size={18} fill="#0a66c2" color="white" />
                                    </span>
                                </div>
                                <div className="profile-sub-info">
                                    <span className="location"><MapPin size={14} /> {profileData.location || "Togo"}</span>
                                    <span className="separator">•</span>
                                    <span className="connections-link" onClick={() => handleTabChange('followers')}>
                                        {stats.followersCount} abonnés
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ANALYTICS */}
                    <section className="profile-card mt-3">
                        <div className="card-header">
                            <div className="header-title">
                                <h3>Analyses</h3>
                                <p className="private-info"><Eye size={12} /> Privé pour vous</p>
                            </div>
                        </div>
                        <div className="analytics-grid-premium">
                            <div className="analytics-item-pro">
                                <div className="a-icon"><Zap size={20} /></div>
                                <div className="a-content">
                                    <strong>{userStats.xp_points} XP</strong>
                                    <span>Points accumulés</span>
                                </div>
                            </div>
                            <div className="analytics-item-pro">
                                <div className="a-icon"><Trophy size={20} /></div>
                                <div className="a-content">
                                    <strong>#{profileIndex !== -1 ? profileIndex + 1 : '--'}</strong>
                                    <span>Classement Global</span>
                                </div>
                            </div>
                            <div className="analytics-item-pro">
                                <div className="a-icon"><MessageSquare size={20} /></div>
                                <div className="a-content">
                                    <strong>{stats.postsCount} posts</strong>
                                    <span>Activités sociales</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ABOUT */}
                    <section className="profile-card mt-3">
                        <div className="card-header">
                            <h3>Infos</h3>
                            {isOwnProfile && (
                                <button className="icon-btn-round" onClick={() => setShowEditModal(true)}>
                                    <Edit2 size={16} />
                                </button>
                            )}
                        </div>
                        <div className="card-body">
                            <p className="about-text-pro">{profileData.bio || "Pas de description pour le moment."}</p>
                        </div>
                    </section>

                    {/* ACTIVITY */}
                    <section className="profile-card mt-3">
                        <div className="card-header">
                            <h3>Activité</h3>
                        </div>
                        <div className="activity-filters">
                            <button className={`filter-chip ${activeTab === 'posts' ? 'active' : ''}`} onClick={() => handleTabChange('posts')}>Posts</button>
                            <button className={`filter-chip ${activeTab === 'followers' ? 'active' : ''}`} onClick={() => handleTabChange('followers')}>Abonnés</button>
                            <button className={`filter-chip ${activeTab === 'following' ? 'active' : ''}`} onClick={() => handleTabChange('following')}>Abonnements</button>
                        </div>
                        <div className="activity-feed-container">
                            {activeTab === 'posts' ? (
                                <SocialFeed
                                    user={user}
                                    role={role}
                                    organization={organization}
                                    filterMode="global"
                                    hideInternalProfileHeader={true}
                                    targetUserId={userIdToFetch}
                                />
                            ) : (
                                <div className="relationships-container-pro">
                                    {loading ? (
                                        <div className="loading-relationships">
                                            <div className="spinner-pro"></div>
                                            <p>Chargement...</p>
                                        </div>
                                    ) : relationships.length === 0 ? (
                                        <div className="empty-relationships">
                                            <Users size={48} color="#cbd5e1" />
                                            <h4>Aucun {activeTab === 'followers' ? 'abonné' : 'abonnement'}</h4>
                                            <p>
                                                {activeTab === 'followers' 
                                                    ? 'Personne ne suit ce profil pour le moment.'
                                                    : 'Ce profil ne suit personne pour le moment.'}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="relationships-grid-pro">
                                            {relationships.reduce((rows, rel, i) => {
                                                if (i % 2 === 0) rows.push([]);
                                                rows[rows.length - 1].push(rel);
                                                return rows;
                                            }, []).map((row, rowIndex) => (
                                                <div key={rowIndex} className="relationship-card-pro">
                                                    {row.map((rel, i) => {
                                                        const profile = rel.profile || {};
                                                        const isFollowingThis = rel.isFollowing || false;
                                                        const isSelf = String(profile.id) === String(authorId);
                                                        
                                                        return (
                                                            <div 
                                                                key={i} 
                                                                className="rel-card-item"
                                                                onClick={() => navigate(`/dashboard/social?user=${profile.id}`)}
                                                            >
                                                                <div className="rel-avatar-pro">
                                                                    {profile.avatar_url ? (
                                                                        <img 
                                                                            src={profile.avatar_url.startsWith('http') 
                                                                                ? profile.avatar_url 
                                                                                : `http://localhost:5000${profile.avatar_url}`} 
                                                                            alt={profile.name || 'Avatar'} 
                                                                        />
                                                                    ) : (
                                                                        <div className="rel-avatar-placeholder">
                                                                            {(profile.name || profile.first_name || 'U')[0].toUpperCase()}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="rel-info-pro">
                                                                    <h4>{profile.name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Utilisateur'}</h4>
                                                                    <p className="rel-headline">{profile.headline || 'Membre Brainet'}</p>
                                                                    {profile.location && (
                                                                        <p className="rel-location">
                                                                            <MapPin size={10} />
                                                                            {profile.location}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <div className="rel-actions" onClick={(e) => e.stopPropagation()}>
                                                                    {!isSelf && (
                                                                        <button 
                                                                            className={`btn-follow-pro ${isFollowingThis ? 'following' : ''}`}
                                                                            onClick={async (e) => {
                                                                                e.stopPropagation();
                                                                                try {
                                                                                    await axios.post('/social/follow', {
                                                                                        followerId: authorId,
                                                                                        followerType: authorType,
                                                                                        followingId: profile.id,
                                                                                        followingType: profile.type || 'student'
                                                                                    });
                                                                                    fetchRelationships(activeTab === 'following' ? 'following' : 'followers');
                                                                                } catch (error) {
                                                                                    console.error('Error following:', error);
                                                                                }
                                                                            }}
                                                                        >
                                                                            {isFollowingThis ? (
                                                                                <>
                                                                                    <Check size={14} />
                                                                                    <span>Abonné</span>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <Plus size={14} />
                                                                                    <span>Suivre</span>
                                                                                </>
                                                                            )}
                                                                        </button>
                                                                    )}
                                                                    <button 
                                                                        className="btn-message-pro"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            navigate(`/dashboard/messages?userId=${profile.id}&userType=${profile.type || 'student'}`);
                                                                        }}
                                                                    >
                                                                        <MessageSquare size={14} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* RIGHT COLUMN */}
                <div className="profile-right-col">
                    <section className="profile-card p-3">
                        <div className="sidebar-section">
                            <div className="section-header">
                                <h3>Modifier le profil public</h3>
                                <Info size={14} />
                            </div>
                            <p className="sidebar-hint">www.brainet.io/in/{profileData.id?.substring(0, 8) || 'user'}</p>
                        </div>
                        {isOwnProfile && role === 'organization' && (
                            <div className="sidebar-section admin-link-section" onClick={() => navigate('/dashboard/admin')} style={{ cursor: 'pointer', marginTop: '16px', borderTop: '1px solid var(--li-border)', paddingTop: '16px' }}>
                                <div className="section-header">
                                    <h3 style={{ color: 'var(--li-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <ShieldCheck size={18} /> Espace Admin
                                    </h3>
                                    <ExternalLink size={14} color="var(--li-primary)" />
                                </div>
                                <p className="sidebar-hint">Gérer votre organisation et vos cours</p>
                            </div>
                        )}
                    </section>

                    <section className="profile-card mt-3 boutique-promo">
                        <div className="promo-content">
                            <div className="promo-badge">BOUTIQUE ÉLITE</div>
                            <h4>Boostez votre parcours</h4>
                            <p>Utilisez vos {userStats.xp_points} XP pour des bonus exclusifs.</p>
                            <button className="btn-premium-full" onClick={() => navigate('/dashboard/rewards')}>
                                Boutique
                            </button>
                        </div>
                    </section>

                    <section className="profile-card mt-3 suggestions-card">
                        <div className="card-header">
                            <h3>Suggestions</h3>
                        </div>
                        <div className="suggestions-list-pro">
                            {leaderboard.filter(l => String(l.student_id) !== String(userIdToFetch)).slice(0, 3).map((l, i) => (
                                <div key={i} className="suggestion-item-pro" onClick={() => navigate(`/dashboard/social?user=${l.student_id}`)}>
                                    <div className="s-avatar">
                                        {l.student.avatar_url ? (
                                            <img src={l.student.avatar_url.startsWith('http') ? l.student.avatar_url : `http://localhost:5000${l.student.avatar_url}`} alt="" />
                                        ) : (
                                            <div className="s-placeholder">{l.student.firstName?.[0]}</div>
                                        )}
                                    </div>
                                    <div className="s-info">
                                        <strong>{l.student.firstName}</strong>
                                        <p>{l.xp_points} XP</p>
                                        <button className="btn-connect-mini">+ Suivre</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>

            {/* EDIT MODAL */}
            {showEditModal && (
                <div className="linkedin-modal-overlay" onClick={() => setShowEditModal(false)}>
                    <div className="linkedin-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Modifier l'introduction</h3>
                            <button className="close-btn" onClick={() => setShowEditModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Prénom</label>
                                    <input type="text" value={editForm.first_name} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Nom</label>
                                    <input type="text" value={editForm.last_name} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Titre</label>
                                <input type="text" value={editForm.headline} onChange={e => setEditForm({ ...editForm, headline: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label>Localisation</label>
                                <input type="text" value={editForm.location} onChange={e => setEditForm({ ...editForm, location: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label>Bio</label>
                                <textarea rows="4" value={editForm.bio} onChange={e => setEditForm({ ...editForm, bio: e.target.value })} />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-save-linkedin" onClick={handleUpdateProfile}>Enregistrer</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SocialPage;
