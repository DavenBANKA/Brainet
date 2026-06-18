import React from 'react';
import './CommunityCard.css';
import { getAvatarUrl } from '../utils/imageUtils';

/** Signature Brainet : creux en bas à droite de l'icône communauté */
const BrainetBadge = () => (
    <span className="brainet-badge" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="7" cy="7" r="6.5" fill="white" stroke="white" strokeWidth="1"/>
            <circle cx="7" cy="7" r="5" fill="#0c3366"/>
            {/* Lettre B stylisée */}
            <text x="4.2" y="10.2" fontFamily="'Outfit',sans-serif" fontWeight="800" fontSize="7" fill="white">B</text>
        </svg>
    </span>
);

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
            <div className="community-avatar-wrap">
                <div className="community-avatar">
                    <img src={avatarUrl} alt={community.name} />
                </div>
                <BrainetBadge />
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
