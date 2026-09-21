import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UserPlus, Users, Sparkles, Loader2, Compass, Check } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import { getUserAliasSlug } from '../utils/userDisplay';
import BadgeIcon from './BadgeIcon';
import './FollowSuggestions.css';

const FollowSuggestions = ({ userId, userType = 'student' }) => {
    const navigate = useNavigate();
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [followingIds, setFollowingIds] = useState(new Set());
    const [loadingFollow, setLoadingFollow] = useState(new Set());

    useEffect(() => {
        loadSuggestions();
    }, [userId]);

    const loadSuggestions = async () => {
        try {
            setLoading(true);

            const [usersRes, followingRes] = await Promise.all([
                axios.get('/students/popular'),
                axios.get(`/social/profile/${userId}/following`)
            ]);

            const followingSet = new Set(followingRes.data.map(f => f.id));
            setFollowingIds(followingSet);

            const filtered = usersRes.data
                .filter(u => String(u.id) !== String(userId) && !followingSet.has(u.id))
                .slice(0, 20);

            setSuggestions(filtered);
        } catch (error) {
            console.error('Erreur chargement suggestions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleFollow = async (targetId, targetType = 'student') => {
        const isFollowing = followingIds.has(targetId);

        setFollowingIds(prev => {
            const newSet = new Set(prev);
            if (isFollowing) {
                newSet.delete(targetId);
            } else {
                newSet.add(targetId);
            }
            return newSet;
        });

        setLoadingFollow(prev => new Set(prev).add(targetId));

        try {
            await axios.post('/social/follow', {
                followerId: userId,
                followerType: userType,
                followingId: targetId,
                followingType: targetType
            });
        } catch (error) {
            console.error('Erreur follow:', error);
            setFollowingIds(prev => {
                const newSet = new Set(prev);
                if (isFollowing) {
                    newSet.add(targetId);
                } else {
                    newSet.delete(targetId);
                }
                return newSet;
            });
        } finally {
            setLoadingFollow(prev => {
                const newSet = new Set(prev);
                newSet.delete(targetId);
                return newSet;
            });
        }
    };

    if (loading) {
        return (
            <div className="follow-suggestions-root follow-suggestions-root--loading">
                <header className="following-view-hero following-view-hero--muted">
                    <div className="following-view-hero-icon" aria-hidden>
                        <Sparkles size={22} strokeWidth={2} />
                    </div>
                    <div className="following-view-hero-text">
                        <span className="following-view-kicker">Réseau</span>
                        <h2 className="following-view-title">Personnes à suivre</h2>
                    </div>
                </header>
                <div className="follow-suggestions-loading">
                    <Loader2 className="spinner-large" size={40} />
                    <p>Préparation de vos suggestions…</p>
                </div>
            </div>
        );
    }

    if (suggestions.length === 0) {
        return (
            <div className="follow-suggestions-root">
                <header className="following-view-hero">
                    <div className="following-view-hero-icon" aria-hidden>
                        <Sparkles size={22} strokeWidth={2} />
                    </div>
                    <div className="following-view-hero-text">
                        <span className="following-view-kicker">Réseau</span>
                        <h2 className="following-view-title">Personnes à suivre</h2>
                    </div>
                </header>
                <div className="follow-suggestions-empty">
                    <div className="following-empty-icon">
                        <Users size={32} strokeWidth={1.5} />
                    </div>
                    <h3>Aucune suggestion pour le moment</h3>
                    <p>Revenez bientôt : nous vous proposerons des profils alignés avec votre activité sur Brainet.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="follow-suggestions-root">
            <header className="following-view-hero">
                <div className="following-view-hero-icon" aria-hidden>
                    <Sparkles size={22} strokeWidth={2} />
                </div>
                <div className="following-view-hero-text">
                    <span className="following-view-kicker">Réseau</span>
                    <h2 className="following-view-title">Personnes à suivre</h2>
                    <p className="following-view-sub">
                        Profils actifs à découvrir — enrichissez votre fil en un clic.
                    </p>
                </div>
            </header>

            <div className="following-stats-strip">
                <Compass size={16} strokeWidth={2} />
                <span>{suggestions.length} profil{suggestions.length > 1 ? 's' : ''} suggéré{suggestions.length > 1 ? 's' : ''}</span>
            </div>

            <ul className="following-suggestions-grid" role="list">
                {suggestions.map((u) => {
                    const isFollowing = followingIds.has(u.id);
                    const isLoading = loadingFollow.has(u.id);
                    const alias = getUserAliasSlug(u);

                    return (
                        <li key={u.id} className="suggestion-card-pro">
                            <button
                                type="button"
                                className="suggestion-card-main"
                                onClick={() => navigate(`/dashboard/social?user=${u.id}`)}
                            >
                                <div className="suggestion-avatar-pro">
                                    {u.avatar_url ? (
                                        <img
                                            src={getAvatarUrl(u.avatar_url)}
                                            alt=""
                                        />
                                    ) : (
                                        <span className="suggestion-avatar-initial">
                                            {(u.first_name || 'U')[0]}
                                        </span>
                                    )}
                                </div>
                                <div className="suggestion-body">
                                    <div className="suggestion-name-row">
                                        <span className="suggestion-display-name">
                                            {u.first_name} {u.last_name}
                                        </span>
                                        {u.badge_type && (
                                            <BadgeIcon type={u.badge_type} size={36} />
                                        )}
                                    </div>
                                    <span className="suggestion-handle">@{alias}</span>
                                    {u.bio && (
                                        <p className="suggestion-bio-pro">{u.bio}</p>
                                    )}
                                </div>
                            </button>
                            <button
                                type="button"
                                className={`follow-btn-pro ${isFollowing ? 'is-following' : ''}`}
                                onClick={() => handleToggleFollow(u.id)}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <Loader2 size={16} className="spinner-mini" />
                                ) : isFollowing ? (
                                    <>
                                        <Check size={16} strokeWidth={2.5} />
                                        Suivi(e)
                                    </>
                                ) : (
                                    <>
                                        <UserPlus size={16} strokeWidth={2} />
                                        Suivre
                                    </>
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default FollowSuggestions;
