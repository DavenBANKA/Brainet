import React from 'react';
import { CheckCircle, Building2, ShieldCheck } from 'lucide-react';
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
            icon: CheckCircle,
            color: '#2563eb', // Blue
            label: 'Abonné Vérifié',
            className: 'badge-verified'
        },
        enterprise: {
            icon: Building2,
            color: '#f59e0b', // Gold/Amber
            label: 'Entreprise Certifiée',
            className: 'badge-enterprise'
        },
        government: {
            icon: ShieldCheck,
            color: '#6b7280', // Gray
            label: 'Entité Gouvernementale',
            className: 'badge-government'
        }
    };

    const badge = badges[type];
    if (!badge) return null;

    const Icon = badge.icon;

    return (
        <span
            className={`badge-icon ${badge.className}`}
            title={showTooltip ? badge.label : ''}
            aria-label={badge.label}
        >
            <Icon
                size={size}
                fill={badge.color}
                stroke="white"
                strokeWidth={1.5}
            />
        </span>
    );
};

export default BadgeIcon;
