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
    Eye,
    Globe,
    ShieldCheck,
    Calendar,
    ExternalLink,
    Plus
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SocialFeed from '../components/SocialFeed';
import BadgeIcon from '../components/BadgeIcon';

import './Profile.css';

const Profile = () => {
    const { user, updateUser, refreshUserProfile } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const targetUserIdFromQuery = searchParams.get('user');
    const isOwnProfile = !targetUserIdFromQuery || targetUserIdFromQuery === user?.id;
    const profileUserId = targetUserIdFromQuery || user?.id;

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
    const [activeTab, setActiveTab] = useState('posts');
    const [relationships, setRelationships] = useState([]);
    const [loadingRelationships, setLoadingRelationships] = useState(false);
    const [showSuggestionsModal, setShowSuggestionsModal] = useState(false);
    const [allSuggestions, setAllSuggestions] = useState([]);

    const [profileData, setProfileData] = useState({
        firstName: '',
        lastName: '',
        headline: '',
        location: 'Togo',
        bio: '',
        badge_type: null,
        cover_url: null
    });

    useEffect(() => {
        if (user && isOwnProfile) {
            setProfileData({
                firstName: user.first_name || user.firstName || '',
                lastName: user.last_name || user.lastName || '',
                headline: user.headline || '',
                location: user.location || 'Togo',
                bio: user.bio || '',
                badge_type: user.badge_type || null,
                cover_url: user.cover_url || null
            });
        }
    }, [user, isOwnProfile]);

    useEffect(() => {
        fetchProfileStats();
    }, [profileUserId]);

    useEffect(() => {
        if (activeTab !== 'posts') {
            fetchRelationships();
        }
    }, [activeTab, profileUserId]);

    const fetchProfileStats = async () => {
        if (!profileUserId) return;

        try {
            const [socialRes, gamificationRes, leaderboardRes] = await Promise.all([
                axios.get(`/social/profile/${profileUserId}${!isOwnProfile ? `?viewerId=${user?.id}` : ''}`),
                axios.get(`/gamification/stats/${profileUserId}/student`),
                axios.get('/gamification/leaderboard')
            ]);

            if (socialRes.data) {
                setTargetUser(socialRes.data);
                setIsFollowing(socialRes.data.isFollowing);
                if (!isOwnProfile) {
                    setProfileData({
                        firstName: socialRes.data.first_name || socialRes.data.firstName || '',
                        lastName: socialRes.data.last_name || socialRes.data.lastName || '',
                        headline: socialRes.data.headline || '',
                        location: socialRes.data.location || 'Togo',
                        bio: socialRes.data.bio || '',
                        badge_type: socialRes.data.badge_type || null,
                        cover_url: socialRes.data.cover_url || null
                    });
                }
            }

            setStats({
                followersCount: socialRes.data?.stats?.followersCount || 0,
                followingCount: socialRes.data?.stats?.followingCount || 0,
                postsCount: socialRes.data?.stats?.postsCount || 0,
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

    const fetchRelationships = async () => {
        if (!profileUserId) return;
        setLoadingRelationships(true);
        try {
            const endpoint = activeTab === 'followers' 
                ? `/social/followers/${profileUserId}/student`
                : `/social/following/${profileUserId}/student`;
            
            console.log('Fetching relationships from:', endpoint);
            const { data } = await axios.get(endpoint);
            console.log('Relationships data:', data);
            setRelationships(data || []);
        } catch (error) {
            console.error('Error fetching relationships:', error);
            setRelationships([]);
        } finally {
            setLoadingRelationships(false);
        }
    };

    const fetchAllSuggestions = async () => {
        try {
            const { data } = await axios.get('/gamification/leaderboard?limit=50');
            const filtered = data.filter(l => String(l.student_id) !== String(profileUserId));
            setAllSuggestions(filtered);
        } catch (error) {
            console.error('Error fetching all suggestions:', error);
            setAllSuggestions([]);
        }
    };

    const handleShowAllSuggestions = () => {
        setShowSuggestionsModal(true);
        fetchAllSuggestions();
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
    };

    const handleFollowFromList = async (targetId, targetType) => {
        try {
            const { data } = await axios.post('/social/follow', {
                followerId: user.id,
                followerType: 'student',
                followingId: targetId,
                followingType: targetType || 'student'
            });
            
            // Refresh relationships
            fetchRelationships();
        } catch (error) {
            console.error('Error following:', error);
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

    const handleCoverChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('userId', user.id);
        formData.append('userType', 'student');
        formData.append('cover', file);

        try {
            setLoading(true);
            const res = await axios.post('/upload/cover', formData);
            const updatedUser = { ...user, cover_url: res.data.url };
            updateUser(updatedUser);
            alert("Image de couverture mise à jour !");
        } catch (error) {
            console.error('Cover upload failed', error);
            alert('Erreur lors de la mise à jour de l\'image de couverture');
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

            // Rafraîchir le profil depuis le serveur pour s'assurer que les données sont à jour
            const refreshedProfile = await refreshUserProfile();
            
            // Mettre à jour les données locales avec les données fraîches du serveur
            if (refreshedProfile) {
                setProfileData({
                    firstName: refreshedProfile.first_name || refreshedProfile.firstName || '',
                    lastName: refreshedProfile.last_name || refreshedProfile.lastName || '',
                    bio: refreshedProfile.bio || '',
                    headline: refreshedProfile.headline || '',
                    location: refreshedProfile.location || ''
                });
            }
            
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

    const generateAlias = () => {
        const firstName = profileData.firstName?.toLowerCase() || '';
        const lastName = profileData.lastName?.toLowerCase() || '';
        return `@${firstName}${lastName}`;
    };

    return (
        <div className="linkedin-profile-container">
            <div className="profile-main-layout">
                {/* LEFT COLUMN: MAIN CONTENT */}
                <div className="profile-left-col">
                    {/* TOP CARD: HEADER, AVATAR, IDENTITY */}
                    <section className="profile-card profile-intro-card">
                        <div className="profile-cover" style={{
                            backgroundImage: (isOwnProfile ? user : targetUser)?.cover_url 
                                ? `url(${(isOwnProfile ? user : targetUser).cover_url.startsWith('http') 
                                    ? (isOwnProfile ? user : targetUser).cover_url 
                                    : `http://localhost:5000${(isOwnProfile ? user : targetUser).cover_url}`})` 
                                : 'linear-gradient(135deg, #a0b4b7 0%, #b3cdd1 100%)',
                            backgroundSize: 'cover',
                            backgroundPosition: 'center'
                        }}>
                            <div className="cover-overlay"></div>
                            {isOwnProfile && (
                                <>
                                    <label htmlFor="cover-upload" className="cover-edit-btn" title="Modifier la couverture">
                                        <Camera size={16} />
                                    </label>
                                    <input 
                                        type="file" 
                                        id="cover-upload" 
                                        hidden 
                                        accept="image/*" 
                                        onChange={handleCoverChange} 
                                    />
                                </>
                            )}
                        </div>

                        <div className="profile-intro-content">
                            <div className="avatar-section">
                                <div className="profile-avatar-nexus">
                                    {(isOwnProfile ? user : targetUser)?.avatar_url ? (
                                        <img
                                            src={(isOwnProfile ? user : targetUser).avatar_url.startsWith('http')
                                                ? (isOwnProfile ? user : targetUser).avatar_url
                                                : `http://localhost:5000${(isOwnProfile ? user : targetUser).avatar_url}`}
                                            alt="Avatar"
                                        />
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

                            <div className="profile-header-actions">
                                {isOwnProfile ? (
                                    <button className="btn-primary-pill" onClick={() => setIsEditing(true)}>
                                        <Edit2 size={16} />
                                        <span>Modifier le profil</span>
                                    </button>
                                ) : (
                                    <div className="visitor-actions">
                                        <button
                                            className={`btn-primary-pill ${isFollowing ? 'btn-outline' : ''}`}
                                            onClick={handleToggleFollow}
                                        >
                                            {isFollowing ? 'Désabonné' : '+ Suivre'}
                                        </button>
                                        <button
                                            className="btn-outline-pill"
                                            onClick={() => navigate(`/dashboard/messages?userId=${targetUser?.id}&userType=${targetUser?.author_type || 'student'}`)}
                                        >
                                            <MessageSquare size={16} />
                                            <span>Message</span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="profile-identity-info">
                                <div className="name-row">
                                    <h1>{profileData.firstName} {profileData.lastName}</h1>
                                    {profileData.badge_type && (
                                        <BadgeIcon type={profileData.badge_type} size={50} />
                                    )}
                                </div>
                                <div className="profile-alias">
                                    {generateAlias()}
                                </div>
                                <p className="profile-headline">{profileData.headline}</p>
                                <div className="profile-sub-info">
                                    <span className="location"><MapPin size={14} /> {profileData.location}</span>
                                    <span className="separator">•</span>
                                    <span className="connections-link">
                                        {stats.followingCount > 500 ? 'Plus de 500' : stats.followingCount} relation{stats.followingCount > 1 ? 's' : ''}
                                    </span>
                                </div>

                                <div className="profile-quick-stats">
                                    <div className="q-stat" onClick={() => navigate('/dashboard/social')}>
                                        <strong>{stats.followersCount}</strong>
                                        <span>abonnés</span>
                                    </div>
                                    <div className="q-stat">
                                        <strong>{stats.xp}</strong>
                                        <span>XP</span>
                                    </div>
                                    <div className="q-stat">
                                        <strong>{stats.level}</strong>
                                        <span>Niveau</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ANALYTICS CARD */}
                    <section className="profile-card mt-3">
                        <div className="card-header">
                            <div className="header-title">
                                <h3>Analyses</h3>
                                <p className="private-info"><Eye size={12} /> Privé pour vous</p>
                            </div>
                        </div>
                        <div className="analytics-grid-premium">
                            <div className="analytics-item-pro">
                                <div className="a-icon blue"><Zap size={20} /></div>
                                <div className="a-content">
                                    <strong>{stats.xp} XP</strong>
                                    <span>Points accumulés cette période</span>
                                </div>
                            </div>
                            <div className="analytics-item-pro">
                                <div className="a-icon orange"><Trophy size={20} /></div>
                                <div className="a-content">
                                    <strong>Top 5%</strong>
                                    <span>Dans le classement mondial</span>
                                </div>
                            </div>
                            <div className="analytics-item-pro">
                                <div className="a-icon purple"><MessageSquare size={20} /></div>
                                <div className="a-content">
                                    <strong>{stats.postsCount} posts</strong>
                                    <span>Partages avec la communauté</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* INFOS / ABOUT CARD */}
                    <section className="profile-card mt-3">
                        <div className="card-header">
                            <h3>Infos</h3>
                            {isOwnProfile && (
                                <button className="icon-btn-round" onClick={() => setIsEditing(true)}>
                                    <Edit2 size={16} />
                                </button>
                            )}
                        </div>
                        <div className="card-body">
                            {profileData.bio ? (
                                <p className="about-text-pro">{profileData.bio}</p>
                            ) : (
                                <div className="empty-bio-pro">
                                    <Info size={16} />
                                    <p>Pas de description pour le moment. {isOwnProfile && "Ajoutez un résumé pour vous faire connaître."}</p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* ACTIVITY SECTION */}
                    <section className="profile-card mt-3">
                        <div className="card-header">
                            <div className="header-title">
                                <h3>Activité</h3>
                                <p className="follower-count">{stats.followersCount} abonnés</p>
                            </div>
                            {isOwnProfile && (
                                <button className="btn-outline-pill" onClick={() => navigate('/dashboard/social')}>
                                    Créer un post
                                </button>
                            )}
                        </div>
                        <div className="activity-filters">
                            <button 
                                className={`filter-chip ${activeTab === 'posts' ? 'active' : ''}`}
                                onClick={() => handleTabChange('posts')}
                            >
                                Posts
                            </button>
                            <button 
                                className={`filter-chip ${activeTab === 'followers' ? 'active' : ''}`}
                                onClick={() => handleTabChange('followers')}
                            >
                                Abonnés
                            </button>
                            <button 
                                className={`filter-chip ${activeTab === 'following' ? 'active' : ''}`}
                                onClick={() => handleTabChange('following')}
                            >
                                Abonnements
                            </button>
                        </div>
                        <div className="activity-feed-container">
                            {activeTab === 'posts' ? (
                                <SocialFeed
                                    user={user}
                                    filterMode="global"
                                    hideInternalProfileHeader={true}
                                    targetUserId={profileUserId}
                                />
                            ) : (
                                <div className="relationships-container-pro" style={{ background: '#f9fafb', minHeight: '400px' }}>
                                    <div style={{ padding: '20px', background: '#fff', margin: '10px', borderRadius: '8px' }}>
                                        <p><strong>Debug Info:</strong></p>
                                        <p>Active Tab: {activeTab}</p>
                                        <p>Loading: {loadingRelationships ? 'Yes' : 'No'}</p>
                                        <p>Relationships Count: {relationships.length}</p>
                                    </div>
                                    {loadingRelationships ? (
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
                                                        const isSelf = String(profile.id) === String(user?.id);
                                                        
                                                        return (
                                                            <div 
                                                                key={i} 
                                                                className="rel-card-item"
                                                                onClick={() => navigate(`/dashboard/profile?user=${profile.id}`)}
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
                                                                            onClick={() => handleFollowFromList(profile.id, profile.type || 'student')}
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
                                                                        onClick={() => navigate(`/dashboard/messages?userId=${profile.id}&userType=${profile.type || 'student'}`)}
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

                {/* RIGHT COLUMN: SIDEBAR */}
                <div className="profile-right-col">
                    {/* Resources Section */}
                    <section className="profile-card sidebar-resources">
                        <div className="resource-item" onClick={() => navigate('/dashboard/profile')}>
                            <div className="resource-icon">
                                <Users size={16} />
                            </div>
                            <div className="resource-text">
                                <h4>Profil public</h4>
                                <p>Gérer votre visibilité</p>
                            </div>
                        </div>
                        <div className="divider-thin"></div>
                        <div className="resource-item">
                            <div className="resource-icon">
                                <Globe size={16} />
                            </div>
                            <div className="resource-text">
                                <h4>Langue</h4>
                                <p>Français</p>
                            </div>
                        </div>
                        {isOwnProfile && user?.role === 'organization' && (
                            <>
                                <div className="divider-thin"></div>
                                <div className="resource-item resource-highlight" onClick={() => navigate('/dashboard/admin')}>
                                    <div className="resource-icon primary">
                                        <ShieldCheck size={16} />
                                    </div>
                                    <div className="resource-text">
                                        <h4>Espace Admin</h4>
                                        <p>Gérer votre organisation</p>
                                    </div>
                                    <ExternalLink size={14} color="var(--li-primary)" />
                                </div>
                            </>
                        )}
                    </section>

                    {/* Premium Card */}
                    <section className="profile-card mt-3 premium-card-modern">
                        <div className="premium-header">
                            <div className="premium-icon">
                                <Award size={20} />
                            </div>
                            <div className="premium-badge">PREMIUM</div>
                        </div>
                        <h3>Accélérez votre progression</h3>
                        <p>Débloquez des avantages exclusifs avec vos points XP</p>
                        <div className="premium-stats">
                            <div className="premium-stat-item">
                                <span className="stat-value">{stats.xp}</span>
                                <span className="stat-label">Points XP</span>
                            </div>
                            <div className="premium-stat-divider"></div>
                            <div className="premium-stat-item">
                                <span className="stat-value">{stats.level}</span>
                                <span className="stat-label">Niveau</span>
                            </div>
                        </div>
                        <button className="btn-premium-modern" onClick={() => navigate('/dashboard/rewards')}>
                            Voir la boutique
                        </button>
                    </section>

                    {/* Suggestions */}
                    <section className="profile-card mt-3">
                        <div className="card-header-simple">
                            <h3>Suggestions</h3>
                            <button className="btn-text-link" onClick={handleShowAllSuggestions}>Voir tout</button>
                        </div>
                        <div className="suggestions-list-modern">
                            {leaderboard.filter(l => String(l.student_id) !== String(profileUserId)).slice(0, 3).map((l, i) => (
                                <div key={i} className="suggestion-item-modern" onClick={() => navigate(`/dashboard/profile?user=${l.student_id}`)}>
                                    <div className="suggestion-avatar">
                                        {l.student?.avatar_url ? (
                                            <img src={l.student.avatar_url.startsWith('http') ? l.student.avatar_url : `http://localhost:5000${l.student.avatar_url}`} alt="avatar" />
                                        ) : (
                                            <div className="avatar-placeholder-small">{l.student?.firstName?.[0]}</div>
                                        )}
                                    </div>
                                    <div className="suggestion-info">
                                        <h4>{l.student?.firstName} {l.student?.lastName}</h4>
                                        <p>Niveau {l.level} • {l.xp_points} XP</p>
                                    </div>
                                    <button className="btn-follow-small" onClick={(e) => {
                                        e.stopPropagation();
                                        // Handle follow
                                    }}>
                                        <Plus size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Footer */}
                    <footer className="sidebar-footer">
                        <div className="footer-links-compact">
                            <a href="/about">À propos</a>
                            <a href="/accessibility">Accessibilité</a>
                            <a href="/help-center">Aide</a>
                            <a href="/privacy">Confidentialité</a>
                            <a href="/terms">Conditions</a>
                        </div>
                        <div className="footer-copyright">
                            <span>Brainet © 2026</span>
                        </div>
                    </footer>
                </div>
            </div>

            {/* MODAL EDIT */}
            {isEditing && (
                <div className="linkedin-modal-overlay" onClick={() => setIsEditing(false)}>
                    <div className="linkedin-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Modifier l'introduction</h3>
                            <button className="close-btn" onClick={() => setIsEditing(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="mandatory-fields">
                                Les champs marqués d'un astérisque (*) sont obligatoires
                            </p>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Prénom</label>
                                    <input
                                        type="text"
                                        placeholder="Votre prénom"
                                        value={profileData.firstName}
                                        onChange={e => setProfileData({ ...profileData, firstName: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Nom</label>
                                    <input
                                        type="text"
                                        placeholder="Votre nom de famille"
                                        value={profileData.lastName}
                                        onChange={e => setProfileData({ ...profileData, lastName: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Titre professionnel</label>
                                <input
                                    type="text"
                                    placeholder="Ex: Développeur Full Stack, Designer UX/UI..."
                                    value={profileData.headline}
                                    onChange={e => setProfileData({ ...profileData, headline: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Localisation</label>
                                <input
                                    type="text"
                                    placeholder="Ex: Paris, France"
                                    value={profileData.location}
                                    onChange={e => setProfileData({ ...profileData, location: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Résumé professionnel</label>
                                <textarea
                                    rows="5"
                                    placeholder="Décrivez votre parcours, vos compétences et vos objectifs professionnels..."
                                    value={profileData.bio}
                                    onChange={e => setProfileData({ ...profileData, bio: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-cancel-modern" onClick={() => setIsEditing(false)}>
                                Annuler
                            </button>
                            <button className="btn-save-linkedin" onClick={handleSaveProfile} disabled={loading}>
                                {loading ? 'Enregistrement...' : 'Enregistrer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL SUGGESTIONS */}
            {showSuggestionsModal && (
                <div className="suggestions-modal-overlay" onClick={() => setShowSuggestionsModal(false)}>
                    <div className="suggestions-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="suggestions-modal-header">
                            <h3>Comptes suggérés</h3>
                            <button className="close-btn" onClick={() => setShowSuggestionsModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="suggestions-modal-body">
                            {allSuggestions.length === 0 ? (
                                <div className="suggestions-loading">
                                    <div className="spinner-pro"></div>
                                    <p>Chargement des suggestions...</p>
                                </div>
                            ) : (
                                <div className="suggestions-grid-modal">
                                    {allSuggestions.map((suggestion, index) => (
                                        <div 
                                            key={index} 
                                            className="suggestion-card-modal"
                                            onClick={() => {
                                                navigate(`/dashboard/profile?user=${suggestion.student_id}`);
                                                setShowSuggestionsModal(false);
                                            }}
                                        >
                                            <div className="suggestion-avatar-modal">
                                                {suggestion.student?.avatar_url ? (
                                                    <img 
                                                        src={suggestion.student.avatar_url.startsWith('http') 
                                                            ? suggestion.student.avatar_url 
                                                            : `http://localhost:5000${suggestion.student.avatar_url}`} 
                                                        alt="avatar" 
                                                    />
                                                ) : (
                                                    <div className="avatar-placeholder-modal">
                                                        {suggestion.student?.firstName?.[0] || suggestion.student?.first_name?.[0] || 'U'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="suggestion-info-modal">
                                                <h4>{suggestion.student?.firstName || suggestion.student?.first_name} {suggestion.student?.lastName || suggestion.student?.last_name}</h4>
                                                <p className="suggestion-stats">Niveau {suggestion.level} • {suggestion.xp_points} XP</p>
                                                <p className="suggestion-headline">{suggestion.student?.headline || 'Membre Brainet'}</p>
                                            </div>
                                            <div className="suggestion-actions-modal">
                                                <button 
                                                    className="btn-follow-modal"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        // Handle follow logic here
                                                    }}
                                                >
                                                    <Plus size={16} />
                                                    Suivre
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Profile;
