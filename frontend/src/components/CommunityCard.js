import React from 'react';
import { Users, UserPlus, ArrowRight, Eye, Clock, Image as ImageLucide } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import './CommunityCard.css';

const CommunityCard = ({ 
    community, 
    latestPost, 
    onJoin, 
    onView, 
    isJoined 
}) => {
    // Calculer si le post est récent (moins de 24h)
    const isRecentPost = latestPost && 
        (new Date() - new Date(latestPost.created_at)) < 24 * 60 * 60 * 1000;
    
    // Formater la date du dernier post
    const formatPostDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return "À l'instant";
        if (diffMins < 60) return `Il y a ${diffMins} min`;
        if (diffHours < 24) return `Il y a ${diffHours}h`;
        if (diffDays < 7) return `Il y a ${diffDays}j`;
        return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    };
    
    return (
        <div className={`community-card-pro ${isRecentPost ? 'has-recent-activity' : ''}`}>
            {isRecentPost && (
                <div className="recent-activity-badge">
                    <span className="recent-activity-dot" aria-hidden />
                    <Clock size={12} />
                    <span>Activité récente</span>
                </div>
            )}
            
            {/* Header avec avatar et infos */}
            <div className="community-card-header">
                <div className="community-avatar-large">
                    {community.avatar_url ? (
                        <img 
                            src={getAvatarUrl(community.avatar_url)} 
                            alt={community.name}
                        />
                    ) : (
                        <Users size={32} />
                    )}
                </div>
                <div className="community-info-main">
                    <h3 className="community-name">{community.name}</h3>
                    <p className="community-meta">
                        {community.members_count || 0} membres • {community.posts_count || 0} posts
                    </p>
                </div>
            </div>

            {/* Description */}
            {community.description && (
                <p className="community-description">
                    {community.description}
                </p>
            )}

            {/* Aperçu du dernier post */}
            {latestPost ? (
                <div className="community-latest-post">
                    <div className="latest-post-label">
                        <Eye size={14} />
                        <span>Dernier post • {formatPostDate(latestPost.created_at)}</span>
                    </div>
                    <div className="latest-post-preview">
                        <div className="post-author-mini">
                            {latestPost.author?.avatar_url ? (
                                <img 
                                    src={getAvatarUrl(latestPost.author.avatar_url)} 
                                    alt={latestPost.author.first_name}
                                />
                            ) : (
                                <div className="author-placeholder">
                                    {(latestPost.author?.first_name || 'U')[0]}
                                </div>
                            )}
                            <span className="author-name-mini">
                                {latestPost.author?.first_name} {latestPost.author?.last_name}
                            </span>
                        </div>
                        <p className="post-content-preview">
                            {latestPost.content?.substring(0, 120)}
                            {latestPost.content?.length > 120 && '...'}
                        </p>
                        {latestPost.media_url && (
                            <div className="post-has-media">
                                <ImageLucide size={14} strokeWidth={2} aria-hidden />
                                <span>Médias joints</span>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="community-no-activity">
                    <div className="no-activity-icon">
                        <Users size={20} />
                    </div>
                    <p className="no-activity-text">Aucune activité récente</p>
                </div>
            )}

            {/* Actions */}
            <div className="community-card-actions">
                <button
                    type="button"
                    className={`community-btn-primary ${isJoined ? 'joined' : ''}`}
                    onClick={() => isJoined ? onView(community.id) : onJoin(community.id)}
                >
                    {isJoined ? (
                        <>
                            <ArrowRight size={18} />
                            <span>Accéder</span>
                        </>
                    ) : (
                        <>
                            <UserPlus size={18} />
                            <span>Rejoindre</span>
                        </>
                    )}
                </button>
                {!isJoined && (
                    <button
                        type="button"
                        className="community-btn-secondary"
                        onClick={() => onView(community.id)}
                    >
                        <Eye size={18} />
                        <span>Aperçu</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default CommunityCard;
