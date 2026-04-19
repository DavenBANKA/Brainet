import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { feedbackService } from '../services/feedbackService';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams, NavLink, useLocation } from 'react-router-dom';
import {
  Calendar,
  TrendingUp,
  Zap,
  Users,
  Trophy,
  PlayCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  ArrowRight,
  Sparkles,
  MessageSquare,
  Bell,
  MessageCircle,
  Bookmark,
  LifeBuoy,
  BarChart3,
  Search,
  PlusCircle,
  Home,
  Compass,
  Settings,
  Activity,
  LogOut,
  Target,
  ShieldCheck,
  Smartphone,
  ChevronDown,
  Crown,
  Hash,
  Globe,
  Network
} from 'lucide-react';
import SocialFeed from '../components/SocialFeed';
import BadgeIcon from '../components/BadgeIcon';
import NavBadge from '../components/NavBadge';
import { useNavUnread } from '../context/NavUnreadContext';
import AppInstallModal from '../components/AppInstallModal';
import { getAvatarUrl } from '../utils/imageUtils';
import { getUserDisplayName, getUserAliasSlug, getUserInitials } from '../utils/userDisplay';
import './Dashboard.css';

const Dashboard = () => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get('user');
  const hashtagFromQuery = searchParams.get('hashtag');
  const [userStats, setUserStats] = useState({ xp_points: 0, level: 1, streak: 0, activity_history: [] });
  const [leaderboard, setLeaderboard] = useState([]);
  const [followedIds, setFollowedIds] = useState(new Set());
  const [loadingFollow, setLoadingFollow] = useState(new Set());
  const [groups, setGroups] = useState([]);
  const [trendingGroups, setTrendingGroups] = useState([]);
  const [feedTab, setFeedTab] = useState(0); // 0: Feed, 1: Groups
  const [isChangingTab, setIsChangingTab] = useState(false); // Pour masquer le contenu pendant le changement
  const { buckets } = useNavUnread();
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showLeftMore, setShowLeftMore] = useState(false);

  const leftSidebarRef = useRef(null);
  const rightSidebarRef = useRef(null);
  const leftMoreMenuRef = useRef(null);

  useEffect(() => {
    if (!showLeftMore) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowLeftMore(false);
    };
    const onPointer = (e) => {
      if (leftMoreMenuRef.current && !leftMoreMenuRef.current.contains(e.target)) {
        setShowLeftMore(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [showLeftMore]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const groupsUrl = `/students/${user.id}/groups`;
      const statsUrl = role === 'organization' ? `/organization/${user.id}/stats` : `/gamification/stats/${user.id}/student`;
      const rankIdField = role === 'organization' ? 'organization_id' : 'student_id';

      const [statsRes, leaderRes, groupsRes, trendingRes, followRes] = await Promise.all([
        axios.get(statsUrl).catch(err => ({ data: { xp_points: 0, level: 1, streak: 0, activity_history: [] } })),
        axios.get('/gamification/leaderboard').catch(err => ({ data: [] })),
        axios.get(groupsUrl).catch(err => ({ data: [] })),
        axios.get('/students/groups/trending').catch(err => ({ data: [] })),
        axios.get(`/social/profile/${user.id}/following`).catch(err => ({ data: [] }))
      ]);

      const followData = followRes?.data || [];
      const followedSet = new Set(followData.map(f => String(f.following_id)));
      setFollowedIds(followedSet);

      setUserStats(statsRes.data || { xp_points: 0, level: 1, streak: 0, activity_history: [] });
      setLeaderboard(leaderRes.data || []);
      setGroups(groupsRes.data || []);
      setTrendingGroups(trendingRes.data || []);

    } catch (error) {
      console.error('Dashboard Data Error:', error);
    }
  }, [user, role]);
  const handleToggleFollow = useCallback(async (targetId) => {
    if (!user?.id || loadingFollow.has(String(targetId))) {
      console.log('Skipping follow: no user ID or already loading', { userId: user?.id, targetId, loading: loadingFollow.has(String(targetId)) });
      return;
    }
    
    console.log(`Attempting to toggle follow for user: ${targetId}`);
    setLoadingFollow(prev => new Set(prev).add(String(targetId)));
    
    try {
      const { data } = await axios.post('/social/follow', {
        followerId: user.id,
        followerType: role || 'student',
        followingId: targetId,
        followingType: 'student'
      });
      
      console.log('Follow response:', data);
      
      setFollowedIds(prev => {
        const next = new Set(prev);
        if (data.followed) {
          next.add(String(targetId));
          console.log(`Successfully followed: ${targetId}`);
        } else {
          next.delete(String(targetId));
          console.log(`Successfully unfollowed: ${targetId}`);
        }
        return next;
      });
    } catch (err) {
      console.error('Follow error:', err);
      alert("Erreur lors de l'action de suivi.");
    } finally {
      setLoadingFollow(prev => {
        const next = new Set(prev);
        next.delete(String(targetId));
        return next;
      });
    }
  }, [user, role, loadingFollow]);

  useEffect(() => {
    fetchData();

    // Real-time polling
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchData();
      }
    }, 10000); // 10 seconds

    return () => clearInterval(interval);
  }, [fetchData]);

  const redirectToLogin = useCallback(() => {
    const r = `${location.pathname}${location.search || ''}`;
    navigate(`/login?redirect=${encodeURIComponent(r)}`);
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    if (targetUserId) {
      navigate(`/dashboard/profile?user=${targetUserId}`, { replace: true });
    }
  }, [targetUserId, navigate]);

  /* Retour depuis /dashboard/create-post : ouvrir l’onglet « Pour vous » (ou autre) */
  useEffect(() => {
    const tab = location.state?.feedTab;
    if (typeof tab !== 'number' || tab < 0 || tab > 2) return;
    setIsChangingTab(true);
    const t = window.setTimeout(() => {
      setFeedTab(tab);
      setIsChangingTab(false);
      navigate(`${location.pathname}${location.search || ''}`, { replace: true, state: {} });
    }, 50);
    return () => window.clearTimeout(t);
  }, [location.key, location.pathname, location.search, location.state, navigate]);

  if (targetUserId) {
    return null;
  }

  return (
    <>
      <div className="fb-dashboard-container">
        <div className="fb-main-grid-executive">

        {/* 1st COLUMN: ELITE PROFILE & STREAK */}
        <aside className="fb-left-column">
          <div className="sticky-wrapper" ref={leftSidebarRef}>

            {!user ? (
            <div className="elite-profile-card shadow-pro dashboard-guest-card">
              <p className="dashboard-guest-card__lead">Même fil que les membres. Connectez-vous pour publier, message et personnaliser votre espace.</p>
              <div className="dashboard-guest-card__actions">
                <button type="button" className="dashboard-guest-btn dashboard-guest-btn--primary" onClick={redirectToLogin}>
                  Se connecter
                </button>
                <button
                  type="button"
                  className="dashboard-guest-btn dashboard-guest-btn--ghost"
                  onClick={() => navigate(`/register?redirect=${encodeURIComponent(`${location.pathname}${location.search || ''}`)}`)}
                >
                  Créer un compte
                </button>
              </div>
            </div>
            ) : (
            <div className="elite-profile-card shadow-pro">
              <div className="elite-profile-header">
                <div className={`elite-avatar-box ${user?.avatar_url ? 'no-bg' : ''}`}>
                  {user?.avatar_url ? (
                    <img src={getAvatarUrl(user.avatar_url)} alt="Profil" className="elite-avatar-img" />
                  ) : (
                    <>{getUserInitials(user)}</>
                  )}
                </div>
                <div className="elite-id-stack">
                  <strong className="name-with-badge">
                    {getUserDisplayName(user)}
                    {user?.badge_type && (
                      <BadgeIcon type={user.badge_type} size={43} />
                    )}
                  </strong>
                  <span className="elite-alias-tag">@{getUserAliasSlug(user)}</span>
                </div>
              </div>

              <nav className="elite-quick-actions">
                {/* Actions rapides : messages, constellation, communautés */}
                <div className="elite-action-item" onClick={() => navigate('/dashboard/messages')}>
                  <div className="action-icon-circle blue">
                    <MessageSquare size={18} />
                    <NavBadge count={buckets.messages} className="nav-unread-badge--quick" />
                  </div>
                  <span>Messages</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/constellation')}>
                  <div className="action-icon-circle purple">
                    <Network size={18} strokeWidth={2} />
                  </div>
                  <span>Constellation</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/communities')}>
                  <div className="action-icon-circle teal">
                    <Globe size={18} />
                    <NavBadge count={buckets.communities} className="nav-unread-badge--quick" />
                  </div>
                  <span>Communautés</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/notifications')}>
                  <div className="action-icon-circle orange">
                    <Bell size={18} />
                    <NavBadge count={buckets.alerts} className="nav-unread-badge--quick" />
                  </div>
                  <span>Alertes</span>
                </div>
                <div className="elite-more-stack" ref={leftMoreMenuRef}>
                  <button
                    type="button"
                    className={`elite-action-item elite-more-trigger ${showLeftMore ? 'is-expanded' : ''}`}
                    onClick={() => setShowLeftMore((v) => !v)}
                    aria-expanded={showLeftMore}
                    aria-controls="dashboard-left-more-panel"
                    id="dashboard-left-more-btn"
                    aria-label={showLeftMore ? 'Fermer le menu Autre' : 'Autre — raccourcis et déconnexion'}
                    title="Autre"
                  >
                    <div className="action-icon-circle grey">
                      <MoreHorizontal size={18} />
                    </div>
                    <span>Autre</span>
                    <ChevronDown size={16} className="elite-more-chevron" aria-hidden />
                  </button>
                  <div
                    id="dashboard-left-more-panel"
                    className={`elite-more-panel ${showLeftMore ? 'is-open' : ''}`}
                    role="region"
                    aria-labelledby="dashboard-left-more-btn"
                    aria-hidden={!showLeftMore}
                  >
                    <div className="elite-more-panel-inner">
                      <p className="elite-more-panel-kicker">Raccourcis</p>
                      <NavLink to="/dashboard/feedback" className="elite-more-link" onClick={() => setShowLeftMore(false)}>
                        <MessageSquare size={18} strokeWidth={2} />
                        <span>Feedback</span>
                      </NavLink>
                      <NavLink to="/dashboard/help" className="elite-more-link" onClick={() => setShowLeftMore(false)}>
                        <LifeBuoy size={18} strokeWidth={2} />
                        <span>Aide Ceritox</span>
                      </NavLink>
                      <NavLink to="/dashboard/calendar" className="elite-more-link" onClick={() => setShowLeftMore(false)}>
                        <Calendar size={18} strokeWidth={2} />
                        <span>Planning</span>
                      </NavLink>
                      <div className="elite-more-divider" role="presentation" />
                      <NavLink to="/dashboard/favorites" className="elite-more-link" onClick={() => setShowLeftMore(false)}>
                        <Bookmark size={18} strokeWidth={2} />
                        <span>Mes favoris</span>
                      </NavLink>
                      <NavLink to="/dashboard/settings" className="elite-more-link" onClick={() => setShowLeftMore(false)}>
                        <Settings size={18} strokeWidth={2} />
                        <span>Paramètres</span>
                      </NavLink>
                      <div className="elite-more-divider" role="presentation" />
                      <button
                        type="button"
                        className="elite-more-link elite-more-link--danger"
                        onClick={() => {
                          setShowLeftMore(false);
                          logout();
                        }}
                      >
                        <LogOut size={18} strokeWidth={2} />
                        <span>Déconnexion</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div className="elite-action-item" onClick={() => setShowInstallModal(true)}>
                  <div className="action-icon-circle blue"><Smartphone size={18} /></div>
                  <span>Installer l'App</span>
                </div>
                {role === 'organization' && (
                  <div className="elite-action-item" onClick={() => navigate('/dashboard/admin')}>
                    <div className="action-icon-circle admin"><ShieldCheck size={18} /></div>
                    <span>Espace Institution</span>
                  </div>
                )}
                {(user?.role === 'super_admin' || user?.is_super_admin) && (
                  <div className="elite-action-item" onClick={() => navigate('/dashboard/admin')}>
                    <div className="action-icon-circle admin"><Zap size={18} /></div>
                    <span>Espace Admin</span>
                  </div>
                )}
              </nav>
            </div>
            )}

            {user && (
            <div className="elite-sidebar-widget">
              <h4 className="elite-widget-title">ACTIVITÉ RÉCENTE</h4>
              <div className="elite-streak-plate">
                <div className="streak-hero-cell">
                  <div className="streak-icon-pro">
                    <Activity size={24} />
                  </div>
                  <div className="streak-digits">
                    <strong>{userStats.streak || 0}</strong>
                    <span>JOURS ACTIFS</span>
                  </div>
                </div>
                <div className="streak-dots-row">
                  {(() => {
                    const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
                    const today = new Date();
                    const weekDayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;
                    const monday = new Date(today); monday.setDate(today.getDate() - weekDayIndex);
                    return days.map((d, i) => {
                      const dayDate = new Date(monday); dayDate.setDate(monday.getDate() + i);
                      const dayStr = dayDate.toISOString().split('T')[0];
                      return <div key={i} className={`streak-dot ${userStats.activity_history?.includes(dayStr) ? 'active' : ''} ${i > weekDayIndex ? 'future' : ''}`} title={`${d} - ${dayStr}`}></div>;
                    });
                  })()}
                </div>
              </div>
            </div>
            )}

            <div className="linkedin-footer">
              <div className="lnk-links">
                <span onClick={() => navigate('/vision')}>Vision</span>
                <span onClick={() => navigate('/help-center')}>Aide</span>
                <span onClick={() => navigate('/terms')}>Conditions</span>
                <span onClick={() => navigate('/privacy')}>Confidentialité</span>
                <span onClick={() => navigate('/accessibility')}>Accessibilité</span>
                <span onClick={() => navigate('/customer-support')}>Assistance</span>
                <span onClick={() => navigate('/about')}>Infos</span>
                <span onClick={() => navigate('/ad-preferences')}>Préférences Pubs</span>
                <span onClick={() => navigate('/advertising')}>Publicité</span>
              </div>
              <p className="lnk-copyright">Brainet Corporation © 2026</p>
            </div>
          </div>
        </aside>

        {/* 2nd COLUMN: CENTER FEED */}
        <main className="fb-center-column">
          <div
            className={`elite-center-feed-frame${feedTab > 0 ? ' feed-frame-focused-view' : ''}${
              feedTab === 1 ? ' feed-frame-communities-hub' : ''
            }`}
          >
            <div className="feed-header-elite">
              <div className="feed-tabs-container">
                <button
                  className={`feed-tab-item ${feedTab === 0 ? 'active' : ''}`}
                  onClick={() => {
                    if (feedTab !== 0) {
                      setIsChangingTab(true);
                      setTimeout(() => {
                        setFeedTab(0);
                        setIsChangingTab(false);
                      }, 50);
                    }
                  }}
                >
                  Pour vous
                </button>
                <button
                  className={`feed-tab-item ${feedTab === 1 ? 'active' : ''}`}
                  onClick={() => {
                    if (!user) {
                      redirectToLogin();
                      return;
                    }
                    if (feedTab !== 1) {
                      setIsChangingTab(true);
                      setTimeout(() => {
                        setFeedTab(1);
                        setIsChangingTab(false);
                      }, 50);
                    }
                  }}
                >
                  Communautés
                </button>
                <button
                  className={`feed-tab-item ${feedTab === 2 ? 'active' : ''}`}
                  onClick={() => {
                    if (!user) {
                      redirectToLogin();
                      return;
                    }
                    if (feedTab !== 2) {
                      setIsChangingTab(true);
                      setTimeout(() => {
                        setFeedTab(2);
                        setIsChangingTab(false);
                      }, 50);
                    }
                  }}
                >
                  Following
                </button>
              </div>
            </div>

            {!isChangingTab && (
              <SocialFeed
                user={user}
                role={role}
                filterMode={feedTab === 0 ? 'global' : feedTab === 1 ? 'groups' : 'following'}
                groups={groups}
                onRefreshGroups={fetchData}
                hideInternalProfileHeader={true}
                hashtagFilter={hashtagFromQuery || undefined}
                isPublicView={!user}
                onActionClick={!user ? redirectToLogin : undefined}
              />
            )}
          </div>
        </main>

        {/* 3rd COLUMN: WIDGETS */}
        <aside className="fb-right-column">
          <div className="sticky-wrapper fb-right-widgets" ref={rightSidebarRef}>
            <section className="right-widget-card right-widget-premium" aria-labelledby="right-premium-title">
              <div className="right-widget-premium-glow" aria-hidden />
              <div className="right-widget-premium-head">
                <span className="right-widget-premium-icon" aria-hidden>
                  <Crown size={18} strokeWidth={2} />
                </span>
                <h3 id="right-premium-title">Premium Brainet</h3>
              </div>
              <p className="right-widget-premium-text">
                Débloquez l’expérience IA complète, les badges vérifiés et une visibilité renforcée sur le réseau.
              </p>
              <button
                type="button"
                className="right-widget-cta-premium"
                onClick={() => navigate('/dashboard/badges')}
              >
                <Sparkles size={16} strokeWidth={2} />
                S’abonner
              </button>
            </section>

            <section className="right-widget-card right-widget-follow" aria-labelledby="right-follow-title">
              <div className="right-widget-card-heading">
                <Users size={16} strokeWidth={2} aria-hidden />
                <h3 id="right-follow-title">Qui suivre</h3>
              </div>
              <div className="follow-list-pro">
                {leaderboard
                  .filter(entry => String(entry.user_id) !== String(user?.id))
                  .slice(0, 3)
                  .map((entry, idx) => {
                    const isFollowed = followedIds.has(String(entry.user_id));
                    const isLoading = loadingFollow.has(String(entry.user_id));
                    const st = entry.student;
                    const handle = st ? getUserAliasSlug(st) : '';

                    return (
                      <div
                        key={entry.user_id || idx}
                        className="follow-row-pro"
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/dashboard/profile?user=${entry.user_id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/dashboard/profile?user=${entry.user_id}`);
                          }
                        }}
                      >
                        <div className="follow-avatar-pro">
                          {st?.avatar_url ? (
                            <img src={getAvatarUrl(st.avatar_url)} alt="" />
                          ) : (
                            <div className="avatar-placeholder-pro">{st?.first_name?.[0] || 'U'}</div>
                          )}
                        </div>
                        <div className="follow-info-pro">
                          <strong>{st?.first_name} {st?.last_name || ''}</strong>
                          <span>@{handle}</span>
                        </div>
                        <button
                          type="button"
                          className={`follow-pill-btn ${isFollowed ? 'is-following' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFollow(entry.user_id);
                          }}
                          disabled={isLoading}
                        >
                          {isLoading ? '…' : isFollowed ? 'Suivi(e)' : 'Suivre'}
                        </button>
                      </div>
                    );
                  })}
              </div>
              <button type="button" className="right-widget-more" onClick={() => navigate('/dashboard/social')}>
                Afficher plus
              </button>
            </section>

            <section className="right-widget-card right-widget-trends" aria-labelledby="right-trends-title">
              <div className="right-widget-card-heading">
                <Hash size={16} strokeWidth={2} aria-hidden />
                <h3 id="right-trends-title">Tendances pour vous</h3>
              </div>
              <div className="trending-list-pro">
                {trendingGroups.slice(0, 5).map((group, idx) => (
                  <button
                    key={group.id || idx}
                    type="button"
                    className="trending-row-pro"
                    onClick={() => navigate(`/dashboard/group/${group.id}`)}
                  >
                    <span className="trending-row-meta">Tendance · {group.category || 'Formation'}</span>
                    <span className="trending-row-tag">#{group.name.replace(/\s+/g, '')}</span>
                    <span className="trending-row-stat">{group.member_count} membres</span>
                  </button>
                ))}
              </div>
              <button type="button" className="right-widget-more" onClick={() => navigate('/dashboard/communities')}>
                Afficher plus
              </button>
            </section>

            <footer className="right-widget-footer">
              <nav className="right-widget-footer-nav" aria-label="Liens légaux">
                <button type="button" onClick={() => navigate('/terms')}>Conditions</button>
                <span className="right-widget-footer-dot" aria-hidden>·</span>
                <button type="button" onClick={() => navigate('/privacy')}>Confidentialité</button>
                <span className="right-widget-footer-dot" aria-hidden>·</span>
                <button type="button" onClick={() => navigate('/accessibility')}>Accessibilité</button>
              </nav>
              <p className="right-widget-copyright">© 2026 Brainet</p>
            </footer>
          </div>
        </aside>

        </div>
      </div>
      
      <AppInstallModal 
        isOpen={showInstallModal} 
        onClose={() => setShowInstallModal(false)} 
      />

    </>
  );
};

export default Dashboard;
