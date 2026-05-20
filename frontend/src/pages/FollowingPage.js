import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
    Users, 
    UserPlus, 
    UserMinus, 
    Search, 
    ChevronLeft, 
    Sparkles,
    ArrowUpRight,
    MessageCircle,
    UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import EliteLoading from '../components/EliteLoading';
import { getAvatarUrl } from '../utils/imageUtils';
import { getUserAliasSlug } from '../utils/userDisplay';
import './FollowingPage.css';

const FollowingPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [following, setFollowing] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('following'); // 'following' or 'suggestions'
    const [processingId, setProcessingId] = useState(null);

    useEffect(() => {
        if (user?.id) {
            fetchData();
        }
    }, [user?.id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [followingRes, suggestionsRes] = await Promise.all([
                axios.get(`/social/profile/${user.id}/following`),
                axios.get('/gamification/leaderboard?limit=20')
            ]);
            
            setFollowing(followingRes.data || []);
            // Filtrer l'utilisateur actuel et ceux déjà suivis pour les suggestions
            const followedIds = new Set((followingRes.data || []).map(f => String(f.following_id)));
            const filteredSuggestions = (suggestionsRes.data || [])
                .filter(s => String(s.user_id) !== String(user.id) && !followedIds.has(String(s.user_id)));
            
            setSuggestions(filteredSuggestions);
        } catch (error) {
            console.error('Erreur lors du chargement des abonnements:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleFollow = async (targetId) => {
        if (processingId) return;
        setProcessingId(targetId);
        try {
            const { data } = await axios.post('/social/follow', {
                followerId: user.id,
                followerType: 'student',
                followingId: targetId,
                followingType: 'student'
            });
            
            // Recharger les données pour mettre à jour l'UI
            await fetchData();
        } catch (error) {
            console.error('Erreur follow/unfollow:', error);
        } finally {
            setProcessingId(null);
        }
    };

    const filteredFollowing = following.filter(f => {
        const name = `${f.student?.first_name || ''} ${f.student?.last_name || ''}`.toLowerCase();
        const handle = getUserAliasSlug(f.student).toLowerCase();
        return name.includes(searchTerm.toLowerCase()) || handle.includes(searchTerm.toLowerCase());
    });

    if (loading && following.length === 0) return <EliteLoading />;

    return (
        <div className="following-page-naked">
            <header className="following-header-naked">
                <button className="back-btn-naked" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <div className="header-title-naked">
                    <h1>Mon Réseau</h1>
                    <p>{following.length} abonnement{following.length > 1 ? 's' : ''}</p>
                </div>
            </header>

            <div className="following-search-naked">
                <div className="search-input-wrapper-naked">
                    <Search size={18} className="search-icon-naked" />
                    <input 
                        type="text" 
                        placeholder="Rechercher un membre..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <nav className="following-tabs-naked">
                <button 
                    className={`tab-item-naked ${activeTab === 'following' ? 'active' : ''}`}
                    onClick={() => setActiveTab('following')}
                >
                    Abonnements
                </button>
                <button 
                    className={`tab-item-naked ${activeTab === 'suggestions' ? 'active' : ''}`}
                    onClick={() => setActiveTab('suggestions')}
                >
                    Suggestions
                </button>
            </nav>

            <div className="following-content-naked">
                {activeTab === 'following' ? (
                    filteredFollowing.length > 0 ? (
                        <div className="user-grid-naked">
                            {filteredFollowing.map((item) => (
                                <div key={item.id} className="user-card-naked">
                                    <div className="user-info-naked" onClick={() => navigate(`/dashboard/profile?user=${item.following_id}`)}>
                                        <div className="user-avatar-naked">
                                            {item.student?.avatar_url ? (
                                                <img src={getAvatarUrl(item.student.avatar_url)} alt="" />
                                            ) : (
                                                <div className="avatar-placeholder-naked">
                                                    {(item.student?.first_name || 'U')[0]}
                                                </div>
                                            )}
                                        </div>
                                        <div className="user-details-naked">
                                            <h3>{item.student?.first_name} {item.student?.last_name}</h3>
                                            <span>@{getUserAliasSlug(item.student)}</span>
                                        </div>
                                    </div>
                                    <button 
                                        className="follow-btn-naked following"
                                        onClick={() => handleToggleFollow(item.following_id)}
                                        disabled={processingId === item.following_id}
                                    >
                                        {processingId === item.following_id ? '...' : <UserCheck size={18} />}
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state-naked">
                            <Users size={48} />
                            <p>{searchTerm ? 'Aucun membre trouvé' : 'Vous ne suivez personne pour le moment'}</p>
                        </div>
                    )
                ) : (
                    <div className="user-grid-naked">
                        {suggestions.map((item) => (
                            <div key={item.user_id} className="user-card-naked">
                                <div className="user-info-naked" onClick={() => navigate(`/dashboard/profile?user=${item.user_id}`)}>
                                    <div className="user-avatar-naked">
                                        {item.student?.avatar_url ? (
                                            <img src={getAvatarUrl(item.student.avatar_url)} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder-naked">
                                                {(item.student?.first_name || 'U')[0]}
                                            </div>
                                        )}
                                    </div>
                                    <div className="user-details-naked">
                                        <h3>{item.student?.first_name} {item.student?.last_name}</h3>
                                        <span>@{getUserAliasSlug(item.student)} • Niv. {item.level}</span>
                                    </div>
                                </div>
                                <button 
                                    className="follow-btn-naked"
                                    onClick={() => handleToggleFollow(item.user_id)}
                                    disabled={processingId === item.user_id}
                                >
                                    {processingId === item.user_id ? '...' : <UserPlus size={18} />}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FollowingPage;
