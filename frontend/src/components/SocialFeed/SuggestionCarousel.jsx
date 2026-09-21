// Carrousel de suggestions (utilisateurs / communautés) — extrait de SocialFeed.js.
import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import { getAvatarUrl } from '../../utils/imageUtils';

/** Carrousel suggestions — Instagram-grade */
const SuggestionCarousel = ({ title, items, type, onAction, navigate, followedIds, joinedGroupIds }) => {
    const [dismissed, setDismissed] = useState(() => new Set());

    const visible = useMemo(
        () => (items || []).filter((item) => {
            const id = String(item.id || item.student_id);
            return id && !dismissed.has(id);
        }),
        [items, dismissed]
    );

    if (visible.length === 0) return null;

    const seeAllPath = type === 'users' ? '/dashboard/following' : '/dashboard/communities';
    const defaultSub =
        type === 'users' ? 'Suggestions pour vous' : 'Communautés à découvrir';

    return (
        <section className="ig-suggest" aria-label={title || defaultSub}>
            <header className="ig-suggest__header">
                <h3 className="ig-suggest__title">{title || defaultSub}</h3>
                <button
                    type="button"
                    className="ig-suggest__see-all"
                    onClick={() => navigate(seeAllPath)}
                >
                    Voir tout
                </button>
            </header>

            <div className="ig-suggest__track">
                {visible.map((item) => {
                    const id = item.id || item.student_id;
                    const idStr = String(id);
                    const isFollowing = type === 'users' && followedIds?.has(idStr);
                    const isJoined = type === 'communities' && joinedGroupIds?.has(String(item.id));
                    const active = isFollowing || isJoined;

                    const name = type === 'users'
                        ? (item.first_name
                            ? `${item.first_name}${item.last_name ? ` ${item.last_name}` : ''}`
                            : (item.name || 'Utilisateur'))
                        : (item.name || 'Communauté');

                    const handle = type === 'users'
                        ? (item.username
                            ? `@${String(item.username).replace(/^@/, '')}`
                            : (item.headline || defaultSub))
                        : `${item.member_count || 0} membre${(item.member_count || 0) > 1 ? 's' : ''}`;

                    const profilePath = type === 'users'
                        ? `/dashboard/social?user=${id}`
                        : `/dashboard/group/${item.id}`;

                    return (
                        <article key={idStr} className="ig-suggest__card">
                            <button
                                type="button"
                                className="ig-suggest__dismiss"
                                aria-label="Masquer"
                                onClick={() => setDismissed((prev) => new Set(prev).add(idStr))}
                            >
                                <X size={14} strokeWidth={2.4} />
                            </button>

                            <button
                                type="button"
                                className="ig-suggest__avatar"
                                onClick={() => navigate(profilePath)}
                                aria-label={name}
                            >
                                {item.avatar_url ? (
                                    <img src={getAvatarUrl(item.avatar_url)} alt="" />
                                ) : (
                                    <span className="ig-suggest__initials" aria-hidden>
                                        {(name || '?').trim().charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                className="ig-suggest__name"
                                onClick={() => navigate(profilePath)}
                                title={name}
                            >
                                {name}
                            </button>
                            <p className="ig-suggest__meta" title={handle}>{handle}</p>

                            <button
                                type="button"
                                className={`ig-suggest__cta${active ? ' is-active' : ''}`}
                                onClick={() => onAction(id)}
                            >
                                {type === 'users'
                                    ? (isFollowing ? 'Suivi(e)' : 'Suivre')
                                    : (isJoined ? 'Rejoint' : 'Rejoindre')}
                            </button>
                        </article>
                    );
                })}
            </div>
        </section>
    );
};

export default SuggestionCarousel;
