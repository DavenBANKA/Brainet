<<<<<<< HEAD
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
import { resolveMediaUrl } from '../utils/mediaUrl';
=======
import React, { useState, useEffect } from 'react';
>>>>>>> origin/main
import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SocialFeed from '../components/SocialFeed';
<<<<<<< HEAD
=======
import './Profile.css';
>>>>>>> origin/main

const SocialPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const targetUserId = searchParams.get('user');

    // Si il y a un paramètre user, rediriger vers la page Profile
    useEffect(() => {
<<<<<<< HEAD
        if (userIdToFetch) fetchData();
    }, [targetUserId, user?.id]);

    const fetchRelationships = async (type) => {
        try {
            const endpoint = type === 'following' ? 'following' : 'followers';
            const { data } = await axios.get(`/social/profile/${userIdToFetch}/${endpoint}`);
            setRelationships(data);
        } catch (error) {
            console.error("Error fetching relationships", error);
=======
        if (targetUserId) {
            navigate(`/dashboard/profile?user=${targetUserId}`, { replace: true });
>>>>>>> origin/main
        }
    }, [targetUserId, navigate]);

    // Si pas de paramètre user, afficher le fil social normal
    if (targetUserId) {
        return null; // Redirection en cours
    }

<<<<<<< HEAD
    if (!profileData) return <div style={{ padding: '40px', textAlign: 'center' }}>Profil introuvable.</div>;

    const displayName = profileData.displayName || (profileData.first_name ? `${profileData.first_name} ${profileData.last_name || ''}` : profileData.name || 'Étudiant Anonyme');
    const avatarUrl = profileData.avatar_url
        ? resolveMediaUrl(profileData.avatar_url)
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
                                ? { backgroundImage: `url(${resolveMediaUrl(profileData.cover_url)})`, backgroundSize: 'cover' }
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
                                <p className="profile-headline">{profileData.headline || "Étudiant passionné @ Brainet"}</p>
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
                                <div className="relationships-grid-elite">
                                    {relationships.map((rel, i) => (
                                        <div key={i} className="relationship-card-elite" onClick={() => navigate(`/dashboard/social?user=${rel.profile?.id}`)}>
                                            <div className="rel-avatar">
                                                {rel.profile?.avatar_url ? (
                                                    <img src={resolveMediaUrl(rel.profile.avatar_url)} alt="" />
                                                ) : (
                                                    <span>{rel.profile?.name?.[0]}</span>
                                                )}
                                            </div>
                                            <div className="rel-info">
                                                <strong>{rel.profile?.name}</strong>
                                                <p>{rel.profile?.headline || 'Membre Brainet'}</p>
                                            </div>
                                        </div>
                                    ))}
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
                                            <img src={resolveMediaUrl(l.student.avatar_url)} alt="" />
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
=======
    return (
        <div className="social-page-container">
            <SocialFeed 
                user={user}
                filterMode="global"
            />
>>>>>>> origin/main
        </div>
    );
};

export default SocialPage;