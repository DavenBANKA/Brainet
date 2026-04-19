import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, AtSign, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAvatarUrl } from '../utils/imageUtils';
import { appendMentionTokens, generateMentionUsername, sanitizeMentionHandle } from '../utils/socialMentions';
import './CreatePostPage.css';
import './CreatePostMentionsPage.css';

function mapSearchHitToRow(item) {
    const type = item.type || 'student';
    const key = `${type}:${item.id}`;
    if (type === 'student') {
        const display = item.first_name
            ? `${item.first_name} ${item.last_name || ''}`.trim()
            : item.name || 'Membre';
        return {
            key,
            type,
            display,
            username: generateMentionUsername(item),
            avatar: item.avatar_url || null,
            badgeLabel: 'Compte membre'
        };
    }
    if (type === 'organization') {
        const display = item.name || 'Organisation';
        return {
            key,
            type,
            display,
            username: sanitizeMentionHandle(item.name),
            avatar: item.avatar_url || null,
            badgeLabel: 'Organisation'
        };
    }
    if (type === 'community') {
        const display = item.name || 'Communauté';
        return {
            key,
            type,
            display,
            username: sanitizeMentionHandle(item.name),
            avatar: null,
            badgeLabel: 'Communauté'
        };
    }
    return {
        key,
        type: 'student',
        display: item.name || 'Profil',
        username: generateMentionUsername(item),
        avatar: item.avatar_url || null,
        badgeLabel: 'Compte'
    };
}

/**
 * Sélection de mentions pour la page « Créer un post ».
 * Entrée : location.state.draftPostContent (obligatoire pour une entrée « normale » depuis le compositeur).
 */
const CreatePostMentionsPage = () => {
    const { user, role } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const groupId = searchParams.get('group');

    const createPostPath = useMemo(() => {
        const q = groupId ? `?group=${encodeURIComponent(groupId)}` : '';
        return `/dashboard/create-post${q}`;
    }, [groupId]);

    const [baseDraft] = useState(() =>
        location.state?.draftPostContent !== undefined ? String(location.state.draftPostContent) : null
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState([]);

    useEffect(() => {
        if (baseDraft === null) {
            navigate(createPostPath, { replace: true });
        }
    }, [baseDraft, navigate, createPostPath]);

    const fetchTargets = useCallback(async (q) => {
        setLoading(true);
        try {
            const response = await axios.get(
                `/social/search/users?q=${encodeURIComponent(q || '')}&limit=28`
            );
            const raw = Array.isArray(response.data) ? response.data : [];
            setSuggestions(raw.map(mapSearchHitToRow));
        } catch {
            setSuggestions([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (baseDraft === null) return;
        const t = setTimeout(() => {
            fetchTargets(searchQuery.trim());
        }, 260);
        return () => clearTimeout(t);
    }, [searchQuery, fetchTargets, baseDraft]);

    const selectedKeys = useMemo(() => new Set(selected.map((s) => s.key)), [selected]);

    const visibleSuggestions = useMemo(
        () => suggestions.filter((s) => !selectedKeys.has(s.key)),
        [suggestions, selectedKeys]
    );

    const goBackToComposer = (postContent) => {
        navigate(createPostPath, {
            state: { fromMentionPicker: { postContent } }
        });
    };

    const handlePick = (row) => {
        setSelected((prev) => {
            if (prev.some((p) => p.key === row.key)) return prev;
            return [...prev, row];
        });
    };

    const handleRemoveSelected = (key) => {
        setSelected((prev) => prev.filter((p) => p.key !== key));
    };

    const handleCancel = () => {
        goBackToComposer(baseDraft);
    };

    const handleContinue = () => {
        const merged = appendMentionTokens(
            baseDraft,
            selected.map((s) => s.username)
        );
        goBackToComposer(merged);
    };

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (role === 'organization') {
        return <Navigate to={createPostPath} replace />;
    }

    if (baseDraft === null) {
        return null;
    }

    return (
        <div className="create-post-mentions-page">
            <div className="create-post-mentions-page__inner">
                <div className="create-post-mentions-page__topbar">
                    <button
                        type="button"
                        className="create-post-mentions-page__back"
                        onClick={handleCancel}
                        aria-label="Retour au brouillon"
                    >
                        <ArrowLeft size={20} strokeWidth={2} />
                    </button>
                </div>

                <div className="create-post-mentions-page__search">
                    <label className="create-post-mentions-page__search-label visually-hidden" htmlFor="mention-search-input">
                        Rechercher un profil ou une communauté
                    </label>
                    <div className="create-post-mentions-page__search-field">
                        <AtSign size={16} className="create-post-mentions-page__search-icon" aria-hidden />
                        <input
                            id="mention-search-input"
                            type="search"
                            className="create-post-mentions-page__search-input"
                            placeholder="Rechercher…"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoComplete="off"
                            enterKeyHint="search"
                            aria-label="Recherche de personnes et communautés à mentionner"
                        />
                    </div>
                </div>

                <section className="create-post-mentions-page__list-wrap" aria-label="Résultats">
                    {loading && (
                        <p className="create-post-mentions-page__status" role="status">
                            …
                        </p>
                    )}
                    {!loading && visibleSuggestions.length === 0 && (
                        <p className="create-post-mentions-page__status">Aucun résultat.</p>
                    )}
                    {!loading && visibleSuggestions.length > 0 && (
                        <ul className="create-post-mentions-page__list">
                            {visibleSuggestions.map((row) => (
                                <li key={row.key}>
                                    <button
                                        type="button"
                                        className="create-post-mentions-page__row"
                                        onClick={() => handlePick(row)}
                                    >
                                        <span className="create-post-mentions-page__avatar">
                                            {row.avatar ? (
                                                <img src={getAvatarUrl(row.avatar)} alt="" />
                                            ) : (
                                                <span aria-hidden>{row.display.charAt(0).toUpperCase()}</span>
                                            )}
                                        </span>
                                        <span className="create-post-mentions-page__row-main">
                                            <span className="create-post-mentions-page__row-title">{row.display}</span>
                                            <span className="create-post-mentions-page__row-meta">
                                                <span className="create-post-mentions-page__handle">@{row.username}</span>
                                                <span className="create-post-mentions-page__badge">{row.badgeLabel}</span>
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <footer className="create-post-mentions-page__footer">
                    <div className="create-post-mentions-page__picked-section">
                        {selected.length === 0 ? (
                            <p className="create-post-mentions-page__picked-empty">Aucune sélection.</p>
                        ) : (
                            <div className="create-post-mentions-page__picked-flow">
                                {selected.map((row) => (
                                    <span key={row.key} className="create-post-mentions-page__picked-node">
                                        <span className="create-post-mentions-page__picked-text">@{row.username}</span>
                                        <button
                                            type="button"
                                            className="create-post-mentions-page__picked-dismiss"
                                            onClick={() => handleRemoveSelected(row.key)}
                                            aria-label={`Retirer ${row.display}`}
                                        >
                                            <X size={13} strokeWidth={2.25} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="create-post-mentions-page__actions">
                        <button type="button" className="create-post-page__btn-cancel" onClick={handleCancel}>
                            Annuler
                        </button>
                        <button type="button" className="create-post-page__btn-publish" onClick={handleContinue}>
                            Continuer
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default CreatePostMentionsPage;
