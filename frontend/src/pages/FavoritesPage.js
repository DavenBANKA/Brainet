import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Bookmark, Newspaper, Search, Trash2, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { getAvatarUrl } from '../utils/imageUtils';
import './FavoritesPage.css';

const FavoritesPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchFavorites = async () => {
            if (!user) return;
            try {
                const userType = user.role === 'organization' ? 'organization' : 'student';
                const response = await axios.get(`/favorites/${user.id}/${userType}`);

                const transformedFavorites = response.data
                    .map((fav) => {
                        const { item_id, item_type, details } = fav;
                        if (item_type !== 'post' || !details) return null;

                        const avatarPath = details.author?.avatar_url || details.author?.logo_url;
                        const avatarUrl = avatarPath ? getAvatarUrl(avatarPath) : null;

                        return {
                            id: item_id,
                            db_id: fav.id,
                            type: 'post',
                            author: details.author?.first_name
                                ? `${details.author.first_name} ${details.author.last_name || ''}`.trim()
                                : details.author?.name || 'Utilisateur',
                            title:
                                details.content?.length > 48
                                    ? `${details.content.substring(0, 48)}…`
                                    : details.content || 'Publication',
                            description: details.content || '',
                            avatar: avatarUrl,
                            date: fav.created_at.split('T')[0]
                        };
                    })
                    .filter(Boolean);

                setFavorites(transformedFavorites);
            } catch (error) {
                console.error('Error fetching favorites:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchFavorites();
    }, [user]);

    const handleRemove = async (fav) => {
        try {
            const userType = user.role === 'organization' ? 'organization' : 'student';
            await axios.post('/favorites/toggle', {
                userId: user.id,
                userType,
                itemId: fav.id,
                itemType: fav.type
            });
            setFavorites((prev) => prev.filter((f) => f.db_id !== fav.db_id));
        } catch (error) {
            console.error('Error removing favorite:', error);
        }
    };

    const filteredFavorites = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return favorites;
        return favorites.filter(
            (fav) =>
                fav.title?.toLowerCase().includes(q) ||
                fav.description?.toLowerCase().includes(q) ||
                fav.author?.toLowerCase().includes(q)
        );
    }, [favorites, searchQuery]);

    if (loading) {
        return (
            <div className="favorites-pro favorites-pro--loading">
                <Loader2 className="favorites-pro-spinner" size={36} aria-hidden />
                <p className="favorites-pro-loading-text">Chargement de vos favoris…</p>
            </div>
        );
    }

    return (
        <div className="favorites-pro fadeIn">
            <header className="favorites-pro-header">
                <div className="favorites-pro-header-main">
                    <span className="favorites-pro-kicker">Enregistrés</span>
                    <h1 className="favorites-pro-title">Favoris</h1>
                    <p className="favorites-pro-lead">
                        Publications du fil social que vous avez mises de côté. Retrouvez-les et ouvrez le fil en un clic.
                    </p>
                    <p className="favorites-pro-meta">
                        {favorites.length} publication{favorites.length !== 1 ? 's' : ''}
                    </p>
                </div>
                <div className="favorites-pro-search">
                    <Search size={18} strokeWidth={2} aria-hidden />
                    <input
                        type="search"
                        placeholder="Rechercher par auteur ou contenu…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Rechercher dans les favoris"
                    />
                </div>
            </header>

            <main className="favorites-pro-grid">
                {filteredFavorites.length > 0 ? (
                    filteredFavorites.map((fav) => (
                        <article key={fav.db_id} className="favorites-pro-card">
                            <div className="favorites-pro-card-tag">
                                <Newspaper size={14} strokeWidth={2} aria-hidden />
                                <span>Publication</span>
                            </div>
                            <div className="favorites-pro-card-visual">
                                <div className="favorites-pro-avatar-wrap">
                                    {fav.avatar ? (
                                        <img src={fav.avatar} alt="" className="favorites-pro-avatar-img" />
                                    ) : (
                                        <span className="favorites-pro-avatar-fallback" aria-hidden>
                                            {fav.author?.charAt(0)?.toUpperCase() || '?'}
                                        </span>
                                    )}
                                </div>
                                <span className="favorites-pro-author">{fav.author}</span>
                            </div>
                            <div className="favorites-pro-card-body">
                                <p className="favorites-pro-excerpt">{fav.description}</p>
                                <time className="favorites-pro-date" dateTime={fav.date}>
                                    {fav.date}
                                </time>
                            </div>
                            <div className="favorites-pro-card-actions">
                                <button
                                    type="button"
                                    className="favorites-pro-btn-open"
                                    onClick={() => navigate('/dashboard/social')}
                                >
                                    Ouvrir le fil
                                    <ArrowRight size={16} strokeWidth={2} aria-hidden />
                                </button>
                                <button
                                    type="button"
                                    className="favorites-pro-btn-remove"
                                    onClick={() => handleRemove(fav)}
                                    title="Retirer des favoris"
                                    aria-label="Retirer des favoris"
                                >
                                    <Trash2 size={17} strokeWidth={2} />
                                </button>
                            </div>
                        </article>
                    ))
                ) : (
                    <div className="favorites-pro-empty">
                        <div className="favorites-pro-empty-icon">
                            <Bookmark size={32} strokeWidth={1.5} aria-hidden />
                        </div>
                        <h2 className="favorites-pro-empty-title">
                            {favorites.length === 0 ? 'Aucun favori pour le moment' : 'Aucun résultat'}
                        </h2>
                        <p className="favorites-pro-empty-text">
                            {favorites.length === 0
                                ? 'Ajoutez des publications depuis le fil social pour les retrouver ici.'
                                : 'Essayez d’autres mots-clés dans la recherche.'}
                        </p>
                        <button type="button" className="favorites-pro-btn-primary" onClick={() => navigate('/dashboard/social')}>
                            Aller au fil social
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
};

export default FavoritesPage;
