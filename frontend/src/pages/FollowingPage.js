import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Users, UserPlus, UserCheck, Search, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import EliteLoading from '../components/EliteLoading';
import { getAvatarUrl } from '../utils/imageUtils';
import { getUserAliasSlug } from '../utils/userDisplay';
import { useLanguage } from '../context/LanguageContext';
import './FollowingPage.css';

const FollowingPage = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Lire le tab et le user depuis l'URL
    const tabFromUrl = searchParams.get('tab') || 'following';
    const targetUserId = searchParams.get('user') || user?.id;

    const [activeTab, setActiveTab] = useState(tabFromUrl);
    const [following, setFollowing] = useState([]);
    const [followers, setFollowers] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [processingId, setProcessingId] = useState(null);

    // Sync tab avec URL
    useEffect(() => {
        setActiveTab(tabFromUrl);
    }, [tabFromUrl]);

    // Modes selon le contexte d'arrivée
    const isFollowersOnly = tabFromUrl === 'followers' && searchParams.get('user');
    const isFollowingOnly = tabFromUrl === 'following' && searchParams.get('user');

    useEffect(() => {
        if (targetUserId) fetchData();
    }, [targetUserId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [followingRes, followersRes, suggestionsRes] = await Promise.all([
                axios.get(`/social/profile/${targetUserId}/following`),
                axios.get(`/social/profile/${targetUserId}/followers`),
                axios.get('/gamification/leaderboard?limit=20')
            ]);

            setFollowing(followingRes.data || []);
            setFollowers(followersRes.data || []);

            const followedIds = new Set((followingRes.data || []).map(f => String(f.following_id)));
            const filtered = (suggestionsRes.data || [])
                .filter(s => String(s.user_id) !== String(user?.id) && !followedIds.has(String(s.user_id)));
            setSuggestions(filtered);
        } catch (err) {
            console.error('Erreur chargement réseau:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleFollow = async (targetId) => {
        if (processingId) return;
        setProcessingId(targetId);
        try {
            await axios.post('/social/follow', {
                followerId: user.id,
                followerType: 'student',
                followingId: targetId,
                followingType: 'student'
            });
            await fetchData();
        } catch (err) {
            console.error('Follow error:', err);
        } finally {
            setProcessingId(null);
        }
    };

    const filterList = (list, keyFn) =>
        list.filter(item => keyFn(item).toLowerCase().includes(searchTerm.toLowerCase()));

    const filteredFollowing = filterList(following, item =>
        `${item.profile?.first_name || item.student?.first_name || ''} ${item.profile?.last_name || item.student?.last_name || ''} ${getUserAliasSlug(item.profile || item.student)}`
    );

    const filteredFollowers = filterList(followers, item =>
        `${item.profile?.first_name || item.student?.first_name || ''} ${item.profile?.last_name || item.student?.last_name || ''} ${getUserAliasSlug(item.profile || item.student)}`
    );

    const getProfile = (item) => item.profile || item.student || {};
    const getId = (item, type) => type === 'followers' ? item.follower_id : item.following_id;

    const renderUserCard = (item, type) => {
        const profile = getProfile(item);
        const id = getId(item, type);
        const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || '?';
        const handle = getUserAliasSlug(profile);
        const isMe = String(id) === String(user?.id);

        return (
            <div key={item.id || id} className="user-card-naked">
                <div className="user-info-naked" onClick={() => navigate(`/dashboard/profile?user=${id}`)}>
                    <div className="user-avatar-naked">
                        {profile.avatar_url ? (
                            <img src={getAvatarUrl(profile.avatar_url)} alt="" referrerPolicy="no-referrer" />
                        ) : (
                            <div className="avatar-placeholder-naked">{(profile.first_name || '?')[0]}</div>
                        )}
                    </div>
                    <div className="user-details-naked">
                        <h3>{name}</h3>
                        <span>@{handle}</span>
                    </div>
                </div>
                {!isMe && (
                    <button
                        className="follow-btn-naked"
                        onClick={() => handleToggleFollow(id)}
                        disabled={processingId === id}
                    >
                        {processingId === id ? '…' : <UserPlus size={18} />}
                    </button>
                )}
            </div>
        );
    };

    if (loading) return <EliteLoading />;

    const currentCount = activeTab === 'followers' ? followers.length : following.length;

    return (
        <div className="following-page-naked">
            <header className="following-header-naked">
                <button className="back-btn-naked" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <div className="header-title-naked">
                    <h1>
                        {isFollowersOnly ? 'Followers' : isFollowingOnly ? 'Following' : t('follow_title')}
                    </h1>
                    <p>
                        {isFollowersOnly ? followers.length : isFollowingOnly ? following.length : currentCount}
                        {' '}{activeTab === 'followers' ? 'followers' : activeTab === 'following' ? t('follow_subscriptions').toLowerCase() : 'suggestions'}
                    </p>
                </div>
            </header>

            <div className="following-search-naked">
                <div className="search-input-wrapper-naked">
                    <Search size={18} className="search-icon-naked" />
                    <input
                        type="text"
                        placeholder={t('follow_search')}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <nav className="following-tabs-naked">
                {/* Mode Followers only */}
                {isFollowersOnly && (
                    <button className="tab-item-naked active">
                        Followers <span className="tab-count">{followers.length}</span>
                    </button>
                )}

                {/* Mode Following + Suggestions */}
                {isFollowingOnly && (
                    <>
                        <button
                            className={`tab-item-naked ${activeTab === 'following' ? 'active' : ''}`}
                            onClick={() => setActiveTab('following')}
                        >
                            Following <span className="tab-count">{following.length}</span>
                        </button>
                        <button
                            className={`tab-item-naked ${activeTab === 'suggestions' ? 'active' : ''}`}
                            onClick={() => setActiveTab('suggestions')}
                        >
                            {t('follow_suggestions')}
                        </button>
                    </>
                )}

                {/* Mode complet (accès direct) */}
                {!isFollowersOnly && !isFollowingOnly && (
                    <>
                        <button
                            className={`tab-item-naked ${activeTab === 'followers' ? 'active' : ''}`}
                            onClick={() => setActiveTab('followers')}
                        >
                            Followers <span className="tab-count">{followers.length}</span>
                        </button>
                        <button
                            className={`tab-item-naked ${activeTab === 'following' ? 'active' : ''}`}
                            onClick={() => setActiveTab('following')}
                        >
                            Following <span className="tab-count">{following.length}</span>
                        </button>
                        <button
                            className={`tab-item-naked ${activeTab === 'suggestions' ? 'active' : ''}`}
                            onClick={() => setActiveTab('suggestions')}
                        >
                            {t('follow_suggestions')}
                        </button>
                    </>
                )}
            </nav>

            <div className="following-content-naked">
                {activeTab === 'followers' && (
                    filteredFollowers.length > 0 ? (
                        <div className="user-grid-naked">
                            {filteredFollowers.map(item => renderUserCard(item, 'followers'))}
                        </div>
                    ) : (
                        <div className="empty-state-naked">
                            <Users size={48} />
                            <p>{searchTerm ? t('follow_no_results') : 'Aucun follower pour le moment'}</p>
                        </div>
                    )
                )}

                {activeTab === 'following' && (
                    filteredFollowing.length > 0 ? (
                        <div className="user-grid-naked">
                            {filteredFollowing.map(item => renderUserCard(item, 'following'))}
                        </div>
                    ) : (
                        <div className="empty-state-naked">
                            <Users size={48} />
                            <p>{searchTerm ? t('follow_no_results') : t('follow_empty')}</p>
                        </div>
                    )
                )}

                {activeTab === 'suggestions' && (
                    <div className="user-grid-naked">
                        {suggestions.map(item => {
                            const profile = item.student || {};
                            const id = item.user_id;
                            return (
                                <div key={id} className="user-card-naked">
                                    <div className="user-info-naked" onClick={() => navigate(`/dashboard/profile?user=${id}`)}>
                                        <div className="user-avatar-naked">
                                            {profile.avatar_url ? (
                                                <img src={getAvatarUrl(profile.avatar_url)} alt="" />
                                            ) : (
                                                <div className="avatar-placeholder-naked">{(profile.first_name || 'U')[0]}</div>
                                            )}
                                        </div>
                                        <div className="user-details-naked">
                                            <h3>{profile.first_name} {profile.last_name}</h3>
                                            <span>@{getUserAliasSlug(profile)} · Niv. {item.level}</span>
                                        </div>
                                    </div>
                                    <button
                                        className="follow-btn-naked"
                                        onClick={() => handleToggleFollow(id)}
                                        disabled={processingId === id}
                                    >
                                        {processingId === id ? '…' : <UserPlus size={18} />}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FollowingPage;
