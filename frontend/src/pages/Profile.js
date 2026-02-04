import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
    Camera,
    MapPin,
    Briefcase,
    Edit2,
    Users,
    Award,
    Zap,
    Trophy,
    TrendingUp,
    Info,
    Check,
    X,
    MessageSquare,
    Eye
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SocialFeed from '../components/SocialFeed';

import './Profile.css';

const Profile = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const targetUserIdFromQuery = searchParams.get('user');
    const isOwnProfile = !targetUserIdFromQuery || targetUserIdFromQuery === user.id;
    const profileUserId = targetUserIdFromQuery || user.id;

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [targetUser, setTargetUser] = useState(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [stats, setStats] = useState({
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        xp: 0,
        level: 1,
        streak: 0
    });
    const [leaderboard, setLeaderboard] = useState([]);

    const [profileData, setProfileData] = useState({
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        headline: user?.headline || 'Apprenant passionné sur Brainet',
        location: user?.location || 'France',
        bio: user?.bio || 'Pas encore de bio. Partagez votre parcours et vos objectifs !'
    });

    useEffect(() => {
        fetchProfileStats();
    }, [profileUserId]);

    const fetchProfileStats = async () => {
        if (!profileUserId) return;

        try {
            const [socialRes, gamificationRes, leaderboardRes] = await Promise.all([
                axios.get(`/social/profile/${profileUserId}${!isOwnProfile ? `?viewerId=${user.id}` : ''}`),
                axios.get(`/gamification/stats/${profileUserId}/student`),
                axios.get('/gamification/leaderboard')
            ]);

            if (socialRes.data) {
                setTargetUser(socialRes.data);
                setIsFollowing(socialRes.data.isFollowing);
                setProfileData({
                    firstName: socialRes.data.first_name || socialRes.data.firstName || '',
                    lastName: socialRes.data.last_name || socialRes.data.lastName || '',
                    headline: socialRes.data.headline || 'Apprenant passionné sur Brainet',
                    location: socialRes.data.location || 'France',
                    bio: socialRes.data.bio || 'Pas encore de bio. Partagez votre parcours et vos objectifs !'
                });
            }

            setStats({
                ...socialRes.data.stats,
                xp: gamificationRes.data?.xp_points || 0,
                level: gamificationRes.data?.level || 1,
                streak: gamificationRes.data?.streak || 0
            });

            if (leaderboardRes.data) {
                setLeaderboard(leaderboardRes.data);
            }
        } catch (error) {
            console.error('Error fetching profile stats:', error);
        }
    };

    const handleToggleFollow = async () => {
        try {
            const { data } = await axios.post('/social/follow', {
                followerId: user.id,
                followerType: 'student',
                followingId: profileUserId,
                followingType: 'student'
            });
            setIsFollowing(data.followed);
            setStats(prev => ({
                ...prev,
                followersCount: data.followed ? prev.followersCount + 1 : prev.followersCount - 1
            }));
        } catch (error) {
            console.error('Error following:', error);
        }
    };

    const handleFollowSuggestion = async (e, targetId) => {
        e.stopPropagation(); // Prevent navigation
        try {
            await axios.post('/social/follow', {
                followerId: user.id,
                followerType: 'student',
                followingId: targetId,
                followingType: 'student'
            });
            // Update suggestion list to indicate followed or remove
            setLeaderboard(prev => prev.map(l =>
                String(l.student_id) === String(targetId)
                    ? { ...l, isFollowed: true }
                    : l
            ));
        } catch (error) {
            console.error('Error following suggestion:', error);
        }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('userId', user.id);
        formData.append('userType', 'student');
        formData.append('avatar', file);

        try {
            setLoading(true);
            const res = await axios.post('/upload/avatar', formData);
            const updatedUser = { ...user, avatar_url: res.data.url };
            updateUser(updatedUser);
            alert("Photo de profil mise à jour !");
        } catch (error) {
            console.error('Avatar upload failed', error);
            alert('Erreur lors de la mise à jour de la photo');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveProfile = async () => {
        try {
            setLoading(true);
            await axios.post('/social/profile/update', {
                userId: user.id,
                userType: 'student',
                first_name: profileData.firstName,
                last_name: profileData.lastName,
                bio: profileData.bio,
                headline: profileData.headline,
                location: profileData.location
            });

            const updatedUser = {
                ...user,
                firstName: profileData.firstName,
                lastName: profileData.lastName,
                bio: profileData.bio,
                headline: profileData.headline,
                location: profileData.location
            };
            updateUser(updatedUser);
            setIsEditing(false);
            alert("Profil mis à jour avec succès !");
        } catch (error) {
            console.error('Profile update failed', error);
            alert('Erreur lors de la mise à jour du profil');
        } finally {
            setLoading(false);
        }
    };

    const getInitials = () => {
        return `${profileData.firstName?.[0] || 'U'}${profileData.lastName?.[0] || ''}`.toUpperCase();
    };

    return (
        <div className="linkedin-profile-container fadeIn">
            <div className="profile-main-layout">
                {/* LEFT COLUMN: PROFILE INFO */}
                <div className="profile-left-col">
                    {/* TOP CARD: COVER & BASIC INFO */}
                    <section className="profile-card shadow-pro">
                        <div className="profile-cover">
                            <div className="cover-gradient"></div>
                            {/* In a real app, we'd have a cover update button here */}
                        </div>

                        <div className="profile-top-content">
                            <div className="avatar-section">
                                <div className="profile-avatar-nexus">
                                    {(isOwnProfile ? user : targetUser)?.avatar_url ? (
                                        <img src={(isOwnProfile ? user : targetUser).avatar_url.startsWith('http') ? (isOwnProfile ? user : targetUser).avatar_url : `http://localhost:3000${(isOwnProfile ? user : targetUser).avatar_url}`} alt="Avatar" />
                                    ) : (
                                        <div className="avatar-placeholder">{getInitials()}</div>
                                    )}
                                    {isOwnProfile && (
                                        <>
                                            <label htmlFor="avatar-upload" className="avatar-edit-icon" title="Changer la photo">
                                                <Camera size={18} />
                                            </label>
                                            <input type="file" id="avatar-upload" hidden accept="image/*" onChange={handleAvatarChange} />
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="profile-actions-header">
                                {isOwnProfile ? (
                                    <button className="edit-profile-btn" onClick={() => setIsEditing(true)}>
                                        <Edit2 size={16} />
                                        <span>Modifier le profil</span>
                                    </button>
                                ) : (
                                    <button
                                        className={`follow-profile-btn ${isFollowing ? 'following' : ''}`}
                                        onClick={handleToggleFollow}
                                    >
                                        {isFollowing ? 'Désabonné' : '+ Suivre'}
                                    </button>
                                )}
                            </div>

                            <div className="profile-identity">
                                <div className="name-row">
                                    <h1>{profileData.firstName} {profileData.lastName}</h1>
                                    <div className="elite-badge-pill">ÉLITE PLATINE</div>
                                </div>
                                <h2 className="profile-headline">{profileData.headline}</h2>
                                <div className="profile-location-meta">
                                    <div className="meta-item">
                                        <MapPin size={14} />
                                        <span>{profileData.location}</span>
                                    </div>
                                    <div className="meta-sep">•</div>
                                    <div className="meta-link-elite">Plus de 500 relations</div>
                                </div>
                                <div className="profile-visual-stats">
                                    <div className="v-stat-item">
                                        <Users size={16} />
                                        <strong>{stats.followersCount}</strong>
                                        <span>Abonnés</span>
                                    </div>
                                    <div className="v-stat-item">
                                        <Award size={16} />
                                        <strong>{stats.xp}</strong>
                                        <span>XP</span>
                                    </div>
                                    <div className="v-stat-item">
                                        <Zap size={16} />
                                        <strong>{stats.streak}</strong>
                                        <span>Jours de série</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ANALYTICS CARD - ONLY FOR OWN PROFILE OR RELEVANT STATS */}
                    <section className="profile-card shadow-pro mt-4">
                        <div className="card-header-elite">
                            <div className="header-title-row">
                                <h3>{isOwnProfile ? 'Analyses' : 'Réussites'}</h3>
                                {isOwnProfile && <div className="private-badge"><Eye size={12} /> Privé pour vous</div>}
                            </div>
                        </div>
                        <div className="analytics-grid">
                            <div className="analytics-item">
                                <div className="a-icon-box blue"><Zap size={20} fill="#1e40af" /></div>
                                <div className="a-info">
                                    <strong>{stats.xp}</strong>
                                    <span>Points XP accumulés</span>
                                </div>
                            </div>
                            <div className="analytics-item">
                                <div className="a-icon-box orange"><Trophy size={20} fill="#f59e0b" /></div>
                                <div className="a-info">
                                    <strong>#--</strong>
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
                    </section>

                    {/* ABOUT CARD */}
                    <section className="profile-card shadow-pro mt-4">
                        <div className="card-header-elite">
                            <div className="header-title-row">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div className="a-icon-box blue" style={{ width: '28px', height: '28px' }}><Info size={16} /></div>
                                    <h3>Infos</h3>
                                </div>
                            </div>
                            {isOwnProfile && (
                                <button className="icon-btn-lite-elite" onClick={() => setIsEditing(true)}>
                                    <Edit2 size={14} />
                                    <span>Modifier</span>
                                </button>
                            )}
                        </div>
                        <div className="about-content-pro">
                            <p className="bio-text-elite">{profileData.bio}</p>
                        </div>
                    </section>

                    {/* ACTIVITY SECTION */}
                    <section className="profile-card shadow-pro mt-4">
                        <div className="card-header-elite">
                            <h3>Activité</h3>
                            {isOwnProfile && <button className="post-trigger-btn">Créer un post</button>}
                        </div>
                        <div className="activity-tabs">
                            <div className="activity-tab-item active">Tous les posts</div>
                            <div className="activity-tab-item">Images</div>
                            <div className="activity-tab-item">Commentaires</div>
                        </div>
                        <div className="profile-feed-wrapper">
                            <SocialFeed
                                user={user}
                                filterMode="global"
                                hideInternalProfileHeader={true}
                                targetUserId={profileUserId}
                            />
                        </div>
                    </section>
                </div>

                {/* RIGHT COLUMN: EXTRAS */}
                <div className="profile-right-col">
                    <div className="sticky-sidebar">
                        <div className="profile-card shadow-pro p-4">
                            <div className="sidebar-header-elite">
                                <h4>Langue du profil</h4>
                                <Edit2 size={14} />
                            </div>
                            <p className="sidebar-text">Français</p>
                            <div className="divider-lite"></div>
                            <div className="sidebar-header-elite">
                                <h4>Profil public et URL</h4>
                                <Edit2 size={14} />
                            </div>
                            <p className="sidebar-text">www.brainet.io/in/{user.id.substring(0, 8)}</p>
                        </div>

                        <div className="profile-card shadow-pro mt-4 boutique-elite-card">
                            <div className="card-header-elite" style={{ padding: '20px 20px 10px' }}>
                                <div className="header-title-row">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div className="a-icon-box purple" style={{ width: '24px', height: '24px' }}><Zap size={14} fill="#8b5cf6" /></div>
                                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>BOUTIQUE ÉLITE</h4>
                                    </div>
                                </div>
                            </div>
                            <div className="sidebar-content-elite" style={{ padding: '15px 20px 25px', textAlign: 'center' }}>
                                <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '20px', fontWeight: 500 }}>Échangez vos XP maintenant</p>
                                <div className="boutique-visual-elite">
                                    <div className="xp-badge-giant">
                                        <Zap size={32} fill="white" />
                                        <span>{stats.xp} XP</span>
                                    </div>
                                </div>
                                <button className="boutique-action-btn-elite" onClick={() => navigate('/rewards')}>
                                    Accéder à la Boutique
                                </button>
                            </div>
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
                                {leaderboard.filter(l => String(l.student_id) !== String(profileUserId)).slice(0, 3).map((l, i) => (
                                    <div key={i} className="person-recommendation-elite" onClick={() => navigate(`/dashboard/profile?user=${l.student_id}`)}>
                                        <div className="person-avatar-elite">
                                            {l.student?.avatar_url ? (
                                                <img src={l.student.avatar_url.startsWith('http') ? l.student.avatar_url : `http://localhost:3000${l.student.avatar_url}`} alt="avatar" style={{ width: '100%', height: '100%', borderRadius: '12px', objectFit: 'cover' }} />
                                            ) : (
                                                <span>{l.student?.firstName?.[0] || 'U'}</span>
                                            )}
                                        </div>
                                        <div className="person-info-elite">
                                            <strong>{l.student?.firstName} {l.student?.lastName}</strong>
                                            <span>{l.xp_points} XP • Membre Élite</span>
                                            {l.isFollowed ? (
                                                <button className="follow-btn-mini-elite" style={{ background: '#f0fdf4', color: '#16a34a', borderColor: '#16a34a' }}>
                                                    <Check size={12} /> Suivi
                                                </button>
                                            ) : (
                                                <button className="follow-btn-mini-elite" onClick={(e) => handleFollowSuggestion(e, l.student_id)}>+ Suivre</button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="sidebar-footer-elite">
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
            {isEditing && (
                <div className="fb-modal-overlay" onClick={() => setIsEditing(false)}>
                    <div className="fb-modal-content edit-modal fadeIn" onClick={e => e.stopPropagation()}>
                        <div className="modal-header-fb">
                            <h3>Modifier le profil</h3>
                            <button className="modal-close-btn" onClick={() => setIsEditing(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body-fb profile-edit-form">
                            <div className="form-row">
                                <div className="form-group-elite">
                                    <label>Prénom</label>
                                    <input
                                        type="text"
                                        className="elite-input"
                                        value={profileData.firstName}
                                        onChange={e => setProfileData({ ...profileData, firstName: e.target.value })}
                                    />
                                </div>
                                <div className="form-group-elite">
                                    <label>Nom</label>
                                    <input
                                        type="text"
                                        className="elite-input"
                                        value={profileData.lastName}
                                        onChange={e => setProfileData({ ...profileData, lastName: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="form-group-elite">
                                <label>Titre (Headline)</label>
                                <input
                                    type="text"
                                    className="elite-input"
                                    placeholder="Ex: Apprenant passionné par l'IA"
                                    value={profileData.headline}
                                    onChange={e => setProfileData({ ...profileData, headline: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Lieu</label>
                                <input
                                    type="text"
                                    className="elite-input"
                                    placeholder="Ex: Paris, France"
                                    value={profileData.location}
                                    onChange={e => setProfileData({ ...profileData, location: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Infos / Bio</label>
                                <textarea
                                    className="elite-textarea"
                                    rows="5"
                                    value={profileData.bio}
                                    onChange={e => setProfileData({ ...profileData, bio: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="modal-footer-fb">
                            <button className="cancel-btn-elite" onClick={() => setIsEditing(false)}>Annuler</button>
                            <button className="save-btn-elite" onClick={handleSaveProfile} disabled={loading}>
                                {loading ? 'Enregistrement...' : 'Enregistrer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Profile;
