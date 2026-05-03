import React from 'react';
import './CommunityCard.css';
import { getAvatarUrl } from '../utils/imageUtils';

const CommunityCard = ({ community, onView }) => {
    const handleClick = () => {
        if (onView) {
            onView(community.id);
        }
    };

    const memberCount = community.members_count || community.member_count || 0;
    const avatarUrl = getAvatarUrl(community.avatar_url) || '/default-community-avatar.png';

    return (
        <div className="community-list-item" onClick={handleClick}>
            <div className="community-avatar">
                <img src={avatarUrl} alt={community.name} />
            </div>
            <div className="community-info">
                <h3 className="community-name">{community.name}</h3>
                <p className="community-members">
                    {memberCount} {memberCount === 1 ? 'membre' : 'membres'}
                </p>
            </div>
            <div className="community-arrow">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6" />
                </svg>
            </div>
        </div>
    );
};

export default CommunityCard;
