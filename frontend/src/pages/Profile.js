import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
    Camera,
    MapPin,
    Edit2,
    Users,
    Info,
    X,
    MessageSquare,
    Eye,
    Globe,
    ShieldCheck,
    ExternalLink,
    Plus,
    UserCircle,
    BarChart3,
    Zap
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SocialFeed from '../components/SocialFeed';
import BadgeIcon from '../components/BadgeIcon';
import { getImageUrl } from '../utils/imageUtils';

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
        postsCount: 0
    });
    const [suggestedProfiles, setSuggestedProfiles] = useState([]);
    const [activeTab, setActiveTab] = useState('posts');
    const [relationships, setRelationships] = useState([]);
    const [loadingRelationships, setLoadingRelationships] = useState(false);
    const [showSuggestionsModal, setShowSuggestionsModal] = useState(false);
    const [allSuggestions, setAllSuggestions] = useState([]);
    const [pageNotice, setPageNotice] = useState(null);
    const pageNoticeTimerRef = useRef(null);

    const showPageNotice = (message, tone = 'success') => {
        if (pageNoticeTimerRef.current) clearTimeout(pageNoticeTimerRef.current);
        setPageNotice({ message, tone });
        pageNoticeTimerRef.current = setTimeout(() => setPageNotice(null), 3500);
    };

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
    }, [activeTab, profileUserId, user?.id]);

    const fetchProfileStats = async () => {
        if (!profileUserId) return;

        try {
            const [socialRes, popularRes] = await Promise.all([
                axios.get(`/social/profile/${profileUserId}${!isOwnProfile ? `?viewerId=${user?.id}` : ''}`),
                axios.get('/students/popular').catch(() => ({ data: [] }))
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
                postsCount: socialRes.data?.stats?.postsCount || 0
            });

            const popular = Array.isArray(popularRes.data) ? popularRes.data : [];
            setSuggestedProfiles(
                popular.filter((s) => String(s.id) !== String(profileUserId))
            );
        } catch (error) {
            console.error('Error fetching profile stats:', error);
        }
    };

    const fetchRelationships = async () => {
        if (!profileUserId) return;
        setLoadingRelationships(true);
        try {
            const viewerQ = user?.id ? `?viewerId=${encodeURIComponent(user.id)}` : '';
            const endpoint =
                activeTab === 'followers'
                    ? `/social/followers/${profileUserId}/student${viewerQ}`
                    : `/social/following/${profileUserId}/student${viewerQ}`;

            const { data } = await axios.get(endpoint);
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
            const { data } = await axios.get('/students/popular');
            const list = Array.isArray(data) ? data : [];
            setAllSuggestions(list.filter((s) => String(s.id) !== String(profileUserId)));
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
            await axios.post('/social/follow', {
                followerId: user.id,
                followerType: 'student',
                followingId: targetId,
                followingType: targetType || 'student'
            });
            fetchRelationships();
            fetchProfileStats();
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
            if (data.stats) {
                setStats((prev) => ({
                    ...prev,
                    followersCount: data.stats.followersCount,
                    followingCount: data.stats.followingCount,
                    postsCount: data.stats.postsCount
                }));
            } else {
                fetchProfileStats();
            }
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
            showPageNotice('Photo de profil mise à jour.', 'success');
        } catch (error) {
            console.error('Avatar upload failed', error);
            const msg =
                error.response?.data?.error ||
                'Erreur lors de la mise à jour de la photo.';
            showPageNotice(msg, 'error');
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
            showPageNotice('Image de couverture mise à jour.', 'success');
        } catch (error) {
            console.error('Cover upload failed', error);
            const msg =
                error.response?.data?.error ||
                "Erreur lors de la mise à jour de l'image de couverture.";
            showPageNotice(msg, 'error');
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
            showPageNotice('Profil mis à jour.', 'success');
        } catch (error) {
            console.error('Profile update failed', error);
            showPageNotice('Erreur lors de la mise à jour du profil.', 'error');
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

    const coverSubject = isOwnProfile ? user : targetUser;
    const coverUrl = coverSubject?.cover_url ? getImageUrl(coverSubject.cover_url) : null;
    const avatarSubject = isOwnProfile ? user : targetUser;
    const avatarUrlResolved = avatarSubject?.avatar_url ? getImageUrl(avatarSubject.avatar_url) : null;

    return (
        <div className="linkedin-profile-container profile-page-brainet">
            {pageNotice && (
                <div className={`profile-page-notice profile-page-notice--${pageNotice.tone}`} role="status">
                    {pageNotice.message}
                </div>
            )}
            <div className="profile-main-layout">
                <div className="profile-left-col">
                    <section className="profile-card profile-intro-card profile-intro-card--ig">
                        <div
                            className="profile-cover"
                            style={{
                                backgroundImage: coverUrl
                                    ? `url(${coverUrl})`
                                    : 'linear-gradient(135deg, #e8eef5 0%, #c9d6e8 45%, #bac8db 100%)',
                                backgroundSize: 'cover',
                                backgroundPosition: 'center'
                            }}
                        >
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
                            <div className="profile-ig-mobile-header">
                            <div className="avatar-section">
                                <div className="profile-avatar-nexus">
                                    {avatarUrlResolved ? (
                                        <img src={avatarUrlResolved} alt="" />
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

                            <div className="profile-ig-stats-row" aria-label="Statistiques du profil">
                                <button
                                    type="button"
                                    className="profile-ig-stat"
                                    onClick={() => handleTabChange('posts')}
                                >
                                    <strong>{stats.postsCount}</strong>
                                    <span>publications</span>
                                </button>
                                <button
                                    type="button"
                                    className="profile-ig-stat"
                                    onClick={() => handleTabChange('followers')}
                                >
                                    <strong>{stats.followersCount}</strong>
                                    <span>abonnés</span>
                                </button>
                                <button
                                    type="button"
                                    className="profile-ig-stat"
                                    onClick={() => handleTabChange('following')}
                                >
                                    <strong>{stats.followingCount}</strong>
                                    <span>Suivis</span>
                                </button>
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
                                            {isFollowing ? 'Abonné' : '+ Suivre'}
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

                            <div className="profile-identity-info profile-identity-info--ig">
                                <div className="name-row">
                                    <h2 className="profile-person-name">{profileData.firstName} {profileData.lastName}</h2>
                                    {profileData.badge_type && (
                                        <BadgeIcon type={profileData.badge_type} size={50} />
                                    )}
                                </div>
                                <p className="profile-alias-ig" translate="no">
                                    {generateAlias()}
                                </p>
                                {profileData.headline?.trim() ? (
                                    <p className="profile-bio-ig">{profileData.headline}</p>
                                ) : null}
                                {profileData.location?.trim() ? (
                                    <div className="profile-location-ig">
                                        <MapPin size={12} strokeWidth={2} className="profile-location-ig__pin" aria-hidden />
                                        <span>{profileData.location}</span>
                                    </div>
                                ) : null}

                                <div className="profile-quick-stats profile-quick-stats--desktop">
                                    <button type="button" className="q-stat" onClick={() => handleTabChange('posts')}>
                                        <strong>{stats.postsCount}</strong>
                                        <span>publications</span>
                                    </button>
                                    <button type="button" className="q-stat" onClick={() => handleTabChange('followers')}>
                                        <strong>{stats.followersCount}</strong>
                                        <span>abonnés</span>
                                    </button>
                                    <button type="button" className="q-stat" onClick={() => handleTabChange('following')}>
                                        <strong>{stats.followingCount}</strong>
                                        <span>Suivis</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ANALYTICS CARD */}
                    <section className="profile-card mt-3 profile-analytics-overview">
                        <div className="card-header">
                            <div className="header-title">
                                <h3><BarChart3 size={18} strokeWidth={2} className="card-header-inline-icon" aria-hidden /> Aperçu</h3>
                                <p className="private-info"><Eye size={12} /> {isOwnProfile ? 'Visible par vous' : 'Indicateurs publics'}</p>
                            </div>
                        </div>
                        <div className="analytics-grid-premium">
                            <div className="analytics-item-pro" onClick={() => navigate('/dashboard/social')} role="button">
                                <div className="a-icon blue"><Users size={20} /></div>
                                <div className="a-content">
                                    <strong>{stats.followersCount}</strong>
                                    <span>Personnes qui suivent ce profil</span>
                                </div>
                            </div>
                            <div className="analytics-item-pro" onClick={() => navigate('/dashboard/social')} role="button">
                                <div className="a-icon orange"><UserCircle size={20} /></div>
                                <div className="a-content">
                                    <strong>{stats.followingCount}</strong>
                                    <span>Profils suivis depuis ce compte</span>
                                </div>
                            </div>
                            <div className="analytics-item-pro" onClick={() => navigate('/dashboard/social')} role="button">
                                <div className="a-icon purple"><MessageSquare size={20} /></div>
                                <div className="a-content">
                                    <strong>{stats.postsCount}</strong>
                                    <span>Publications sur le fil social</span>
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
                    <section className="profile-card mt-3 profile-activity-section">
                        <div className="card-header profile-activity-header">
                            <div className="header-title">
                                <h3 className="profile-activity-heading">Contenu</h3>
                            </div>
                            {isOwnProfile && (
                                <button className="btn-outline-pill profile-activity-create" onClick={() => navigate('/dashboard/create-post')}>
                                    Nouvelle publication
                                </button>
                            )}
                        </div>
                        <div className="activity-filters activity-filters--ig" role="tablist" aria-label="Sections du profil">
                            <button 
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'posts'}
                                className={`filter-chip filter-chip--ig ${activeTab === 'posts' ? 'active' : ''}`}
                                onClick={() => handleTabChange('posts')}
                            >
                                Publications
                            </button>
                            <button 
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'followers'}
                                className={`filter-chip filter-chip--ig ${activeTab === 'followers' ? 'active' : ''}`}
                                onClick={() => handleTabChange('followers')}
                            >
                                Abonnés
                            </button>
                            <button 
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'following'}
                                className={`filter-chip filter-chip--ig ${activeTab === 'following' ? 'active' : ''}`}
                                onClick={() => handleTabChange('following')}
                            >
                                Suivis
                            </button>
                        </div>
                        <div className="activity-feed-container">
                            {activeTab === 'posts' ? (
                                <SocialFeed
                                    user={user}
                                    filterMode="global"
                                    hideInternalProfileHeader={true}
                                    targetUserId={profileUserId}
                                    profilePostsLayout="grid"
                                />
                            ) : (
                                <div className="relationships-container-pro">
                                    {loadingRelationships ? (
                                        <div className="loading-relationships">
                                            <div className="spinner-pro"></div>
                                            <p>Chargement...</p>
                                        </div>
                                    ) : relationships.length === 0 ? (
                                        <div className="empty-relationships empty-relationships--ig">
                                            <p className="empty-relationships__title">
                                                {activeTab === 'followers' ? 'Aucun abonné pour l’instant' : 'Aucun compte suivi'}
                                            </p>
                                            <p className="empty-relationships__hint">
                                                {activeTab === 'followers'
                                                    ? 'Lorsque des personnes suivront ce profil, elles apparaîtront ici.'
                                                    : 'Les comptes suivis par ce profil s’affichent ici.'}
                                            </p>
                                        </div>
                                    ) : (
                                        <ul className="relationships-list-ig" aria-label={activeTab === 'followers' ? 'Abonnés' : 'Comptes suivis'}>
                                            {relationships.map((rel, idx) => {
                                                const profile = rel.profile || {};
                                                const isFollowingThis = rel.isFollowing || false;
                                                const isSelf = String(profile.id) === String(user?.id);
                                                const displayName =
                                                    profile.name ||
                                                    `${profile.first_name || ''} ${profile.last_name || ''}`.trim() ||
                                                    'Membre';
                                                const subline = profile.headline?.trim() || null;

                                                return (
                                                    <li key={`${profile.id || idx}-${activeTab}`} className="rel-row-ig">
                                                        <button
                                                            type="button"
                                                            className="rel-row-ig__main"
                                                            onClick={() => navigate(`/dashboard/profile?user=${profile.id}`)}
                                                        >
                                                            <span className="rel-row-ig__avatar">
                                                                {profile.avatar_url ? (
                                                                    <img src={getImageUrl(profile.avatar_url)} alt="" />
                                                                ) : (
                                                                    <span className="rel-row-ig__placeholder" aria-hidden>
                                                                        {(displayName[0] || 'U').toUpperCase()}
                                                                    </span>
                                                                )}
                                                            </span>
                                                            <span className="rel-row-ig__text">
                                                                <span className="rel-row-ig__name">{displayName}</span>
                                                                {subline ? (
                                                                    <span className="rel-row-ig__sub">{subline}</span>
                                                                ) : null}
                                                            </span>
                                                        </button>
                                                        {!isSelf ? (
                                                            <div className="rel-row-ig__actions">
                                                                <button
                                                                    type="button"
                                                                    className={
                                                                        isFollowingThis
                                                                            ? 'rel-btn-ig rel-btn-ig--following'
                                                                            : 'rel-btn-ig rel-btn-ig--follow'
                                                                    }
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleFollowFromList(profile.id, profile.type || 'student');
                                                                    }}
                                                                >
                                                                    {isFollowingThis ? 'Abonné' : 'Suivre'}
                                                                </button>
                                                            </div>
                                                        ) : null}
                                                    </li>
                                                );
                                            })}
                                        </ul>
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
                        <div className="resource-item" onClick={() => navigate('/dashboard/settings')}>
                            <div className="resource-icon">
                                <Globe size={16} />
                            </div>
                            <div className="resource-text">
                                <h4>Préférences</h4>
                                <p>Langue, thème, notifications</p>
                            </div>
                        </div>
                        <div className="divider-thin"></div>
                        <div className="resource-item" onClick={() => navigate('/dashboard/profile')}>
                            <div className="resource-icon">
                                <Users size={16} />
                            </div>
                            <div className="resource-text">
                                <h4>Voir le profil public</h4>
                                <p>Aperçu tel qu&apos;affiché aux autres</p>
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

                    <section className="profile-card mt-3 profile-network-cta">
                        <div className="profile-network-cta-inner">
                            <div className="profile-network-icon">
                                <Zap size={22} strokeWidth={2} aria-hidden />
                            </div>
                            <div>
                                <h3 className="profile-network-title">Fil social</h3>
                                <p className="profile-network-desc">
                                    Publiez, commentez et échangez avec la communauté Brainet.
                                </p>
                                <button
                                    type="button"
                                    className="profile-network-btn"
                                    onClick={() => navigate('/dashboard/social')}
                                >
                                    Ouvrir le fil
                                </button>
                            </div>
                        </div>
                    </section>

                    {/* Suggestions */}
                    <section className="profile-card mt-3">
                        <div className="card-header-simple">
                            <h3>Suggestions</h3>
                            <button className="btn-text-link" onClick={handleShowAllSuggestions}>Voir tout</button>
                        </div>
                        <div className="suggestions-list-modern">
                            {suggestedProfiles.slice(0, 3).map((s) => (
                                <div
                                    key={s.id}
                                    className="suggestion-item-modern"
                                    onClick={() => navigate(`/dashboard/profile?user=${s.id}`)}
                                >
                                    <div className="suggestion-avatar">
                                        {s.avatar_url ? (
                                            <img src={getImageUrl(s.avatar_url)} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder-small">
                                                {(s.first_name || s.name || 'U')[0].toUpperCase()}
                                            </div>
                                        )}
                                    </div>
                                    <div className="suggestion-info">
                                        <h4>{s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim()}</h4>
                                        {s.headline ? <p>{s.headline}</p> : null}
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-follow-small"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/dashboard/profile?user=${s.id}`);
                                        }}
                                        aria-label="Voir le profil"
                                    >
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
                                    {allSuggestions.map((s) => (
                                        <div
                                            key={s.id}
                                            className="suggestion-card-modal"
                                            onClick={() => {
                                                navigate(`/dashboard/profile?user=${s.id}`);
                                                setShowSuggestionsModal(false);
                                            }}
                                        >
                                            <div className="suggestion-avatar-modal">
                                                {s.avatar_url ? (
                                                    <img src={getImageUrl(s.avatar_url)} alt="" />
                                                ) : (
                                                    <div className="avatar-placeholder-modal">
                                                        {(s.first_name || s.name || 'U')[0].toUpperCase()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="suggestion-info-modal">
                                                <h4>{s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim()}</h4>
                                                {s.headline ? (
                                                    <p className="suggestion-headline">{s.headline}</p>
                                                ) : null}
                                            </div>
                                            <div className="suggestion-actions-modal">
                                                <button
                                                    type="button"
                                                    className="btn-follow-modal"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`/dashboard/profile?user=${s.id}`);
                                                        setShowSuggestionsModal(false);
                                                    }}
                                                >
                                                    Voir le profil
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
