import React from 'react';
import { getAvatarUrl } from '../utils/imageUtils';

const SpaceCard = ({ space, onClick }) => {
    const extra = typeof space.extra === 'string' ? JSON.parse(space.extra) : space.extra;
    const author = space.author || {};
    const authorName = author.first_name ? `${author.first_name} ${author.last_name || ''}`.trim() : (author.name || 'Membre');
    const avatarUrl = getAvatarUrl(author.avatar_url);

    const isLive = extra.status === 'live';
    const isScheduled = extra.status === 'scheduled';

    return (
        <div className="space-card-feed" onClick={() => onClick(space)}>
            {/* Header: Author info like a normal post */}
            <div className="space-card-header">
                <img 
                    src={avatarUrl || '/images/default-avatar.png'} 
                    alt={authorName} 
                    className="space-author-avatar" 
                />
                <div className="space-author-info-box">
                    <span className="space-author-name-pro">{authorName}</span>
                    <span className="space-post-time">
                        {new Date(space.created_at).toLocaleDateString()}
                    </span>
                </div>
            </div>

            {/* Media Area: Vast Vocal Icon on White King Background */}
            <div className="space-card-media">
                <img 
                    src="/images/voice.png" 
                    alt="Voice icon" 
                    className="space-vocal-icon-vast"
                    onError={(e) => {
                        e.target.src = '/images/audio.png';
                    }}
                />

                {/* Status Badges: Bottom Left of the image area */}
                <div className="space-status-overlay-pro">
                    {isLive && (
                        <div className="space-badge-pro live">
                            EN DIRECT
                        </div>
                    )}
                    {isScheduled && (
                        <div className="space-badge-pro scheduled">
                            PROGRAMMÉ SUR LE {new Date(extra.scheduledAt).toLocaleDateString()}
                        </div>
                    )}
                </div>
            </div>

            {/* Footer: Title and Description */}
            <div className="space-card-footer">
                <h3 className="space-title-pro">{extra.title}</h3>
                {extra.description && (
                    <p className="space-desc-pro">{extra.description}</p>
                )}
            </div>
        </div>
    );
};

export default SpaceCard;
