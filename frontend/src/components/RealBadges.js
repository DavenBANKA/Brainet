import React from 'react';

/**
 * BadgeIcon Component
 * Uses real images from /public/images/ instead of SVGs
 */
export const BadgeIcon = ({ type, size = 22, style = {} }) => {
    // Map internal types to image paths
    const badgeMap = {
        verified: '/images/badge-blue.png',
        blue: '/images/badge-blue.png',
        gold: '/images/badge-gold.png',
        enterprise: '/images/badge-gold.png',
        government: '/images/badge-gray.png',
        gray: '/images/badge-gray.png'
    };

    const imagePath = badgeMap[type] || '/images/badge-blue.png';

    return (
        <img
            src={imagePath}
            alt={`${type} badge`}
            style={{
                width: size,
                height: size,
                objectFit: 'contain',
                marginLeft: '4px',
                verticalAlign: 'middle',
                ...style
            }}
            className={`real-badge-img-${type}`}
        />
    );
};

// Legacy SVGs (now using the image-based BadgeIcon)
export const VerifiedBadge = ({ size = 22 }) => <BadgeIcon type="verified" size={size} />;
export const GoldBadge = ({ size = 22 }) => <BadgeIcon type="gold" size={size} />;
export const GovernmentBadge = ({ size = 22 }) => <BadgeIcon type="government" size={size} />;

export default { VerifiedBadge, GoldBadge, GovernmentBadge, BadgeIcon };
