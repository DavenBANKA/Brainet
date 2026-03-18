import React from 'react';
import './BadgeIcon.css';

/**
 * BadgeIcon Component
 * Displays verification badges for users and organizations
 * 
 * Badge Types:
 * - verified (blue): Verified subscriber
 * - enterprise (gold): Enterprise/Business account
 * - government (gray): Government entity
 */
const BadgeIcon = ({ type, size = 16, showTooltip = true }) => {
    if (!type) return null;

    const badges = {
        verified: {
            image: `${process.env.PUBLIC_URL}/images/badge-blue.png`,
            label: 'Abonné Vérifié',
            className: 'badge-verified'
        },
        enterprise: {
            image: `${process.env.PUBLIC_URL}/images/badge-gold.png`,
            label: 'Entreprise Certifiée',
            className: 'badge-enterprise'
        },
        government: {
            image: `${process.env.PUBLIC_URL}/images/badge-gray.png`,
            label: 'Entité Gouvernementale',
            className: 'badge-government'
        }
    };

    const badge = badges[type];
    if (!badge) return null;

    return (
        <span
            className={`badge-icon ${badge.className}`}
            title={showTooltip ? badge.label : ''}
            aria-label={badge.label}
        >
            <img
                src={badge.image}
                alt={badge.label}
                style={{ width: size, height: size, display: 'inline-block', verticalAlign: 'middle' }}
            />
        </span>
    );
};

export default BadgeIcon;
