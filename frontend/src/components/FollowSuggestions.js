import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UserPlus, UserMinus, Users, Sparkles, Loader2 } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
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
            
            console.log('Loading suggestions for user:', userId);
            
            // Charger les suggestions et les comptes suivis
            const [usersRes, followingRes] = await Promise.all([
                axios.get('/students/popular'),
                axios.get(`/social/profile/${userId}/following`)
            ]);

            console.log('Users loaded:', usersRes.data?.length);
            console.log('Following loaded:', followingRes.data?.length);

            // Filtrer pour exclure l'utilisateur actuel et ceux déjà suivis
            const followingSet = new Set(followingRes.data.map(f => f.id));
            setFollowingIds(followingSet);

            const filtered = usersRes.data
                .filter(u => String(u.id) !== String(userId) && !followingSet.has(u.id))
                .slice(0, 20); // Limiter à 20 suggestions

            console.log('Filtered suggestions:', filtered.length);
            setSuggestions(filtered);
        } catch (error) {
            console.error('Erreur chargement suggestions:', error);
            console.error('Error details:', error.response?.data);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleFollow = async (targetId, targetType = 'student') => {
        const isFollowing = followingIds.has(targetId);
        
        // Optimistic update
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
            // Rollback on error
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
            <div className="follow-suggestions-loading">
                <Loader2 className="spinner-large" size={48} />
                <p>Chargement des suggestions...</p>
            </div>
        );
    }

    if (suggestions.length === 0) {
        return (
            <div className="follow-suggestions-empty">
                <Users size={48} />
                <h3>Aucune suggestion pour le moment</h3>
                <p>Revenez plus tard pour découvrir de nouveaux profils à suivre.</p>
            </div>
        );
    }

    return (
        <div className="follow-suggestions-container">
            <div className="suggestions-list">
                {suggestions.map((user) => {
                    const isFollowing = followingIds.has(user.id);
                    const isLoading = loadingFollow.has(user.id);

                    return (
                        <div key={user.id} className="suggestion-card">
                            <div 
                                className="suggestion-avatar"
                                onClick={() => navigate(`/dashboard/social?user=${user.id}`)}
                            >
                                {user.avatar_url ? (
                                    <img 
                                        src={getAvatarUrl(user.avatar_url)} 
                                        alt={`${user.first_name} ${user.last_name}`}
                                    />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {(user.first_name || 'U')[0]}
                                    </div>
                                )}
                            </div>

                            <div className="suggestion-info">
                                <div 
                                    className="suggestion-name"
                                    onClick={() => navigate(`/dashboard/social?user=${user.id}`)}
                                >
                                    <span className="name-text">
                                        {user.first_name} {user.last_name}
                                    </span>
                                    {user.badge_type && (
                                        <BadgeIcon type={user.badge_type} size={40} />
                                    )}
                                </div>
                                <div className="suggestion-username">
                                    @{(user.first_name + user.last_name).toLowerCase()}
                                </div>
                                {user.bio && (
                                    <div className="suggestion-bio">
                                        {user.bio.substring(0, 100)}
                                        {user.bio.length > 100 && '...'}
                                    </div>
                                )}
                            </div>

                            <button
                                className={`follow-btn-suggestion ${isFollowing ? 'following' : ''}`}
                                onClick={() => handleToggleFollow(user.id)}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <Loader2 size={14} className="spinner-mini" />
                                ) : isFollowing ? (
                                    <span>Suivi(e)</span>
                                ) : (
                                    <span>Suivre</span>
                                )}
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default FollowSuggestions;
