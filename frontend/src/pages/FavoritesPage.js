import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Bookmark,
    BookOpen,
    Layers,
    Newspaper,
    Search,
    Trash2,
    ArrowRight,
    ChevronRight,
    Filter
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './FavoritesPage.css';

const FavoritesPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchFavorites = async () => {
            if (!user) return;
            try {
                const userType = user.role === 'organization' ? 'organization' : 'student';
                const response = await axios.get(`/favorites/${user.id}/${userType}`);

                const transformedFavorites = response.data.map(fav => {
                    const { item_id, item_type, details } = fav;

                    if (item_type === 'course') {
                        return {
                            id: item_id,
                            db_id: fav.id,
                            type: 'course',
                            title: details.title,
                            description: details.description,
                            image: details.course_metadata?.[0]?.image_url || 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&q=80&w=400',
                            category: details.course_metadata?.[0]?.subject || 'Science',
                            date: fav.created_at.split('T')[0]
                        };
                    } else if (item_type === 'module') {
                        return {
                            id: item_id,
                            db_id: fav.id,
                            type: 'module',
                            title: details.title,
                            courseTitle: details.courses?.title,
                            description: 'Module quotidien de formation.',
                            category: 'Bio-Hacking',
                            date: fav.created_at.split('T')[0]
                        };
                    } else if (item_type === 'post') {
                        const avatarPath = details.author?.avatar_url || details.author?.logo_url;
                        const avatarUrl = avatarPath
                            ? (avatarPath.startsWith('http') ? avatarPath : `${process.env.REACT_APP_API_ORIGIN || 'http://localhost:5000'}${avatarPath}`)
                            : null;

                        return {
                            id: item_id,
                            db_id: fav.id,
                            type: 'post',
                            author: details.author?.first_name ? `${details.author.first_name} ${details.author.last_name}` : (details.author?.name || 'Utilisateur'),
                            title: details.content?.substring(0, 40) + '...',
                            description: details.content,
                            avatar: avatarUrl,
                            category: 'Recherche',
                            date: fav.created_at.split('T')[0]
                        };
                    }
                    return null;
                }).filter(f => f !== null);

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
                userType: userType,
                itemId: fav.id,
                itemType: fav.type
            });
            setFavorites(favorites.filter(f => f.db_id !== fav.db_id));
        } catch (error) {
            console.error('Error removing favorite:', error);
        }
    };

    const handleOpen = (fav) => {
        if (fav.type === 'course') navigate(`/dashboard/course-overview`);
        else if (fav.type === 'module') navigate(`/dashboard/module/${fav.id}`);
        else if (fav.type === 'post') navigate(`/dashboard/social`);
    };

    const filteredFavorites = favorites.filter(fav => {
        const query = searchQuery.toLowerCase();
        const matchesTab = activeTab === 'all' || fav.type === activeTab;

        const matchesSearch =
            (fav.title?.toLowerCase().includes(query)) ||
            (fav.description?.toLowerCase().includes(query)) ||
            (fav.author?.toLowerCase().includes(query)) ||
            (fav.courseTitle?.toLowerCase().includes(query)) ||
            (fav.category?.toLowerCase().includes(query));

        return matchesTab && matchesSearch;
    });

    const getIcon = (type) => {
        switch (type) {
            case 'course': return <BookOpen size={18} />;
            case 'module': return <Layers size={18} />;
            case 'post': return <Newspaper size={18} />;
            default: return <Bookmark size={18} />;
        }
    };

    if (loading) {
        return (
            <div className="elite-loader-container fadeIn">
                <div className="elite-spinner"></div>
                <p className="loading-text-elite">SYNCHRONISATION DE VOS FAVORIS...</p>
            </div>
        );
    }

    return (
        <div className="favorites-elite-container fadeIn">
            <header className="fav-header-elite">
                <div className="header-left">
                    <div className="fav-icon-circle">
                        <Bookmark size={24} fill="currentColor" />
                    </div>
                    <div>
                        <h1>Mes Favoris</h1>
                        <p className="subtitle">Retrouvez tous vos contenus enregistrés en un seul endroit.</p>
                    </div>
                </div>

                <div className="fav-search-bar">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Rechercher dans mes favoris..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </header>

            <nav className="fav-tabs-elite">
                {[
                    { id: 'all', label: 'Tous', count: favorites.length },
                    { id: 'course', label: 'Cours', count: favorites.filter(f => f.type === 'course').length },
                    { id: 'module', label: 'Modules', count: favorites.filter(f => f.type === 'module').length },
                    { id: 'post', label: 'Actualités', count: favorites.filter(f => f.type === 'post').length }
                ].map(tab => (
                    <button
                        key={tab.id}
                        className={`fav-tab-item ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        <span>{tab.label}</span>
                        <span className="tab-count">{tab.count}</span>
                    </button>
                ))}
            </nav>

            <main className="fav-grid-elite">
                {filteredFavorites.length > 0 ? (
                    filteredFavorites.map(fav => (
                        <div key={fav.id} className={`fav-card-elite shadow-pro ${fav.type}-type`}>
                            <div className="card-tag">
                                {getIcon(fav.type)}
                                <span>{fav.type.toUpperCase()}</span>
                            </div>

                            <div className="card-top">
                                {fav.image ? (
                                    <div className="card-image" style={{ backgroundImage: `url(${fav.image})` }}></div>
                                ) : (
                                    <div className="author-row">
                                        <div className="avatar-preview-wrapper">
                                            {fav.avatar ? (
                                                <img
                                                    src={fav.avatar}
                                                    alt={fav.author}
                                                    onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                                                />
                                            ) : null}
                                            <div className="avatar-fallback" style={{ display: fav.avatar ? 'none' : 'flex' }}>
                                                {fav.author?.substring(0, 1).toUpperCase()}
                                            </div>
                                        </div>
                                        <span className="author-name-tag">{fav.author}</span>
                                    </div>
                                )}
                            </div>

                            <div className="card-body">
                                <div className="category-label">{fav.category}</div>
                                <h3>{fav.title}</h3>
                                {fav.courseTitle && <div className="course-ref">Cours: {fav.courseTitle}</div>}
                                <p>{fav.description}</p>
                            </div>

                            <div className="card-footer">
                                <button className="btn-open" onClick={() => handleOpen(fav)}>
                                    Ouvrir <ArrowRight size={14} />
                                </button>
                                <button className="btn-remove" onClick={() => handleRemove(fav)} title="Retirer des favoris">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="empty-favorites-state">
                        <div className="empty-icon-box">
                            <Bookmark size={48} />
                        </div>
                        <h2>Aucun favori trouvé</h2>
                        <p>Commencez à explorer la plateforme et enregistrez les contenus qui vous intéressent.</p>
                        <button className="btn-explore" onClick={() => navigate('/dashboard')}>
                            Explorer le catalogue
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
};

export default FavoritesPage;
