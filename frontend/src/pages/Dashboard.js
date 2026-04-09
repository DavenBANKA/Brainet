import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { feedbackService } from '../services/feedbackService';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams, NavLink } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  TrendingUp,
  Award,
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
  Loader2
} from 'lucide-react';
import SocialFeed from '../components/SocialFeed';
import NotificationCenter from '../components/NotificationCenter';
import BadgeIcon from '../components/BadgeIcon';
import EliteLoading from '../components/EliteLoading';
import AppInstallModal from '../components/AppInstallModal';
import { getAvatarUrl } from '../utils/imageUtils';
import './Dashboard.css';

// Fonction pour générer l'alias automatiquement
const generateAlias = (user) => {
  if (!user) return 'utilisateur';
  
  const firstName = user.firstName || user.first_name || '';
  const lastName = user.lastName || user.last_name || '';
  const name = user.name || '';
  
  let fullName = '';
  if (firstName && lastName) {
    fullName = `${firstName}${lastName}`;
  } else if (name) {
    fullName = name.replace(/\s+/g, ''); // Supprimer les espaces
  } else {
    fullName = 'utilisateur';
  }
  
  return fullName.toLowerCase();
};

const Dashboard = () => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState({ xp_points: 0, level: 1, streak: 0, activity_history: [] });
  const [leaderboard, setLeaderboard] = useState([]);
  const [followedIds, setFollowedIds] = useState(new Set());
  const [loadingFollow, setLoadingFollow] = useState(new Set());
  const [groups, setGroups] = useState([]);
  const [trendingGroups, setTrendingGroups] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [matches, setMatches] = useState([]);
  const [reviewItems, setReviewItems] = useState([]);
  const [feedTab, setFeedTab] = useState(0); // 0: Feed, 1: Groups
  const [isChangingTab, setIsChangingTab] = useState(false); // Pour masquer le contenu pendant le changement
  const [heroIndex, setHeroIndex] = useState(0);
  const [dailyModules, setDailyModules] = useState({});
  const [predictions, setPredictions] = useState({});
  const [showDigest, setShowDigest] = useState(true);
  const [smartDigest, setSmartDigest] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({ notifications: 0, messages: 0 });
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showLeftMore, setShowLeftMore] = useState(false);

  const leftSidebarRef = useRef(null);
  const rightSidebarRef = useRef(null);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const groupsUrl = `/students/${user.id}/groups`;
      const statsUrl = role === 'organization' ? `/organization/${user.id}/stats` : `/gamification/stats/${user.id}/student`;
      const rankIdField = role === 'organization' ? 'organization_id' : 'student_id';

      const [enrollRes, statsRes, leaderRes, groupsRes, trendingRes, recoRes, matchRes, reviewRes, notificationsRes, followRes] = await Promise.all([
        axios.get(`/students/${user.id}/enrollments`).catch(err => { console.error("Enrollments fail", err); return { data: [] }; }),
        axios.get(statsUrl).catch(err => ({ data: { xp_points: 0, level: 1, streak: 0, activity_history: [] } })),
        axios.get('/gamification/leaderboard').catch(err => ({ data: [] })),
        axios.get(groupsUrl).catch(err => ({ data: [] })),
        axios.get('/students/groups/trending').catch(err => ({ data: [] })),
        axios.get('/social/recommendations/courses').catch(err => ({ data: [] })),
        axios.get(`/social/matchmaking/${user.id}`).catch(err => ({ data: [] })),
        axios.get(`/evaluations/review/${user.id}`).catch(err => ({ data: [] })),
        axios.get(`/students/${user.id}/notifications`).catch(err => ({ data: [] })),
        axios.get(`/social/profile/${user.id}/following`).catch(err => ({ data: [] }))
      ]);

      const followData = followRes?.data || [];
      const followedSet = new Set(followData.map(f => String(f.following_id)));
      setFollowedIds(followedSet);

      const allNotifications = notificationsRes.data || [];
      const unreadNotifications = allNotifications.filter(n => !n.read && n.type !== 'direct_message').length;
      const unreadMessages = allNotifications.filter(n => !n.read && n.type === 'direct_message').length;

      setUnreadCounts({ notifications: unreadNotifications, messages: unreadMessages });

      setEnrollments(enrollRes.data || []);
      setUserStats(statsRes.data || { xp_points: 0, level: 1, streak: 0, activity_history: [] });
      setLeaderboard(leaderRes.data || []);
      setGroups(groupsRes.data || []);
      setTrendingGroups(trendingRes.data || []);
      setRecommendations(recoRes.data || []);
      setMatches(matchRes.data || []);
      setReviewItems(reviewRes.data || []);

      // Fetch daily modules and predictions for enrollments
      const dailyData = {};
      const predictData = {};

      const activeEnrolled = enrollRes.data.filter(e => e.status === 'active');

      await Promise.all(activeEnrolled.map(async (e) => {
        try {
          const [dRes, pRes] = await Promise.all([
            axios.get(`/modules/enrollment/${e.id}/daily`),
            axios.get(`/analytics/enrollment/${e.id}/prediction`)
          ]);
          dailyData[e.id] = dRes.data;
          predictData[e.id] = pRes.data;
        } catch (err) {
          console.error(`Error for enrollment ${e.id}:`, err);
        }
      }));

      setDailyModules(dailyData);
      setPredictions(predictData);

      // Dynamic Smart Digest Logic
      if (activeEnrolled.length > 0) {
        const userName = user.firstName || user.name || 'Ami';
        const greetings = [
          `Prêt pour votre ascension, ${userName} ?`,
          `Le futur appartient à ceux qui apprennent, ${userName}.`,
          `Une nouvelle journée, un nouveau sommet à franchir.`,
          `Votre potentiel est illimité. Exploitez-le aujourd'hui.`,
          `L'excellence n'est pas un acte, c'est une habitude captivante.`,
          `Focus maximal activé pour votre session, ${userName}.`,
          `Chaque minute d'étude est un investissement pro, ${userName}.`,
          `Bienvenue dans votre cockpit de performance.`,
          `Prêt à repousser vos limites intellectuelles ?`,
          `Votre ascension vers l'élite continue ici.`
        ];
        const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];

        setSmartDigest({
          message: randomGreeting,
          highlights: [
            `Jour ${activeEnrolled[0].current_day} de votre formation`,
            `Vous êtes dans le Top ${leaderRes.data?.findIndex(l => l.student_id === user.id) + 1 || 10} du classement`,
            `${reviewRes.data?.length || 0} concepts à réviser aujourd'hui`
          ]
        });
      }

    } catch (error) {
      console.error('Dashboard Data Error:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);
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

  if (loading) {
    return <EliteLoading />;
  }

  const activeEnrollments = enrollments.filter(e => e?.status === 'active');
  const currentHero = activeEnrollments[heroIndex] || null;
  const overallProgress = activeEnrollments.length > 0
    ? (activeEnrollments.reduce((acc, curr) => acc + (curr.current_day / (curr.courses?.duration_days || 1)), 0) / activeEnrollments.length * 100).toFixed(0)
    : 0;

  const calculateHeroProgress = (enrollment) => {
    if (!enrollment || !enrollment.courses) return 0;
    return Math.round((enrollment.current_day / enrollment.courses.duration_days) * 100);
  };

  return (
    <>
      <div className="fb-dashboard-container">
        <div className="fb-main-grid-executive">

        {/* 1st COLUMN: ELITE PROFILE & STREAK */}
        <aside className="fb-left-column">
          <div className="sticky-wrapper" ref={leftSidebarRef}>

            <div className="elite-profile-card shadow-pro">
              <div className="elite-profile-header">
                <div className={`elite-avatar-box ${user?.avatar_url ? 'no-bg' : ''}`}>
                  {user?.avatar_url ? (
                    <img src={getAvatarUrl(user.avatar_url)} alt="Profil" className="elite-avatar-img" />
                  ) : (
                    <>{(user?.firstName || user?.first_name || user?.name || user?.email || '?')[0].toUpperCase()}{(user?.lastName || user?.last_name || '')[0]?.toUpperCase()}</>
                  )}
                </div>
                <div className="elite-id-stack">
                  <strong className="name-with-badge">
                    {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : (user?.first_name ? `${user.first_name} ${user.last_name || ''}` : (user?.name || 'Utilisateur'))}
                    {user?.badge_type && (
                      <BadgeIcon type={user.badge_type} size={43} />
                    )}
                  </strong>
                  <span className="elite-alias-tag">@{generateAlias(user)}</span>
                </div>
              </div>

              <nav className="elite-quick-actions">
                {/* Actions rapides récentes : messages, groupes privés, éléments critiques */}
                <div className="elite-action-item" onClick={() => navigate('/dashboard/messages')}>
                  <div className="action-icon-circle blue"><MessageSquare size={18} /></div>
                  <span>Messages</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/private-groups')}>
                  <div className="action-icon-circle purple"><Users size={18} /></div>
                  <span>Groupes privés</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/notifications')}>
                  <div className="action-icon-circle orange"><Bell size={18} /></div>
                  <span>Alertes</span>
                </div>
                {/* Menu “Autre” avec les trois points qui ouvre un popup centré */}
                <div className="elite-action-item more-options-elite-left" onClick={() => setShowLeftMore(true)}>
                  <div className="action-icon-circle grey">
                    <MoreHorizontal size={18} />
                  </div>
                  <span>Autre</span>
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

        {/* 2nd COLUMN: CENTER FEED & HERO */}
        <main className="fb-center-column">
          {activeEnrollments.length > 0 && currentHero && (
            <section className="training-hero-elite shadow-pro">
              {showDigest && smartDigest && (
                <div className="smart-digest-comic-overlay" onClick={() => setShowDigest(false)}>
                  <div className="comic-cloud-bubble">
                    <div className="bubble-arrow-comic"></div>
                    <h3 className="digest-main-text">{smartDigest.message}</h3>
                    <div className="digest-highlights">
                      {smartDigest.highlights.map((h, i) => (
                        <div key={i} className="h-item">
                          <div className="h-dot"></div>
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="hero-visual-layer"></div>
              <div className="hero-content-elite-inner fadeInFast" key={currentHero.id}>
                <div className="hero-badge-elite">MODULES EN COURS • {heroIndex + 1}/{activeEnrollments.length}</div>
                <h2 className="hero-course-title">{dailyModules[currentHero.id]?.module?.title || currentHero.courses?.title}</h2>
                <p className="hero-course-desc">{dailyModules[currentHero.id]?.module?.description || currentHero.courses?.description}</p>

                <div className="hero-progress-engine">
                  <div className="engine-labels">
                    <span>Progression du parcours</span>
                    <strong>{calculateHeroProgress(currentHero)}% complet</strong>
                  </div>
                  <div className="engine-bar-outer">
                    <div className="engine-bar-fill" style={{ width: `${calculateHeroProgress(currentHero)}%` }}></div>
                  </div>
                </div>

                <div className="hero-controls-row">
                  <button className="hero-resume-btn" onClick={() => {
                    const dailyMod = dailyModules[currentHero.id];
                    if (dailyMod) {
                      if (dailyMod.is_evaluation_day) {
                        navigate(`/dashboard/evaluation/${currentHero.id}`, { state: { type: 'evaluation', dayNumber: dailyMod.current_day } });
                      } else if (dailyMod.is_exam_day) {
                        navigate(`/dashboard/evaluation/${currentHero.id}`, { state: { type: 'exam' } });
                      } else if (dailyMod.module?.id) {
                        navigate(`/dashboard/module/${dailyMod.module.id}`);
                      } else {
                        navigate('/dashboard/courses');
                      }
                    } else {
                      navigate('/dashboard/courses');
                    }
                  }}>
                    {dailyModules[currentHero.id]?.is_evaluation_day ? "COMMENCER L'ÉVALUATION" : dailyModules[currentHero.id]?.is_exam_day ? "PASSER L'EXAMEN FINAL" : "CONTINUER L'APPRENTISSAGE"}
                    <ArrowRight size={18} />
                  </button>

                  {activeEnrollments.length > 1 && (
                    <div className="hero-carousel-dots">
                      {activeEnrollments.map((_, idx) => (
                        <div key={idx} className={`hero-dot ${heroIndex === idx ? 'active' : ''}`} onClick={() => setHeroIndex(idx)}></div>
                      ))}
                    </div>
                  )}
                </div>

                {predictions[currentHero.id] && (
                  <div className="elite-prediction-widget">
                    <div className="p-header"><Zap size={10} /><span>IA FORECAST</span></div>
                    <div className="p-grid">
                      <div className="p-item">
                        <label>FIN ESTIMÉE</label>
                        <strong>{new Date(predictions[currentHero.id].projected_finish_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</strong>
                      </div>
                      <div className="p-item">
                        <label>NOTE PROJETÉE</label>
                        <strong className="p-grade">{Math.round(predictions[currentHero.id].projected_final_grade)}%</strong>
                      </div>
                      <div className="p-item">
                        <label>VÉLOCITÉ</label>
                        <strong>{predictions[currentHero.id].completion_velocity.toFixed(1)}j/m</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          <div className="elite-center-feed-frame">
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
                  {feedTab === 0 && <div className="tab-indicator" />}
                </button>
                <button
                  className={`feed-tab-item ${feedTab === 1 ? 'active' : ''}`}
                  onClick={() => {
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
                  {feedTab === 1 && <div className="tab-indicator" />}
                </button>
                <button
                  className={`feed-tab-item ${feedTab === 2 ? 'active' : ''}`}
                  onClick={() => {
                    if (feedTab !== 2) {
                      setIsChangingTab(true);
                      setTimeout(() => {
                        setFeedTab(2);
                        setIsChangingTab(false);
                      }, 50);
                    }
                  }}
                >
                  Tendances
                  {feedTab === 2 && <div className="tab-indicator" />}
                </button>
              </div>
            </div>

            {!isChangingTab && (
              <SocialFeed
                user={user}
                role={role}
                filterMode={feedTab === 0 ? 'global' : feedTab === 1 ? 'groups' : 'trending'}
                groups={groups}
                onRefreshGroups={fetchData}
                hideInternalProfileHeader={true}
              />
            )}
          </div>
        </main>

        {/* 3rd COLUMN: X-STYLE WIDGETS */}
        <aside className="fb-right-column">
          <div className="sticky-wrapper" ref={rightSidebarRef}>

            {/* Subscribe to Premium (X Style) */}
            <div className="x-widget-card subscribe-premium">
              <h3>S'abonner à Premium</h3>
              <p>Abonnez-vous pour débloquer de nouvelles fonctionnalités et profiter de l'expérience IA complète.</p>
              <button className="x-premium-btn">S'abonner</button>
            </div>

            {/* Who to follow (Qui suivre) */}
            <div className="x-widget-card who-to-follow">
              <h3>Qui suivre</h3>
              <div className="follow-list">
                {leaderboard
                  .filter(entry => String(entry.user_id) !== String(user?.id))
                  .slice(0, 3)
                  .map((entry, idx) => {
                    const isFollowed = followedIds.has(String(entry.user_id));
                    const isLoading = loadingFollow.has(String(entry.user_id));

                    return (
                      <div key={entry.user_id || idx} className="follow-item" onClick={() => navigate(`/dashboard/profile?user=${entry.user_id}`)}>
                        <div className="follow-avatar">
                          {entry.student?.avatar_url ? (
                            <img src={getAvatarUrl(entry.student.avatar_url)} alt={entry.student.first_name} />
                          ) : (
                            <div className="avatar-placeholder">{entry.student.first_name?.[0] || 'U'}</div>
                          )}
                        </div>
                        <div className="follow-info">
                          <strong>{entry.student.first_name} {entry.student.last_name || ''}</strong>
                          <span>@{entry.student.first_name?.toLowerCase()}{entry.student.last_name?.substring(0, 1).toLowerCase()}</span>
                        </div>
                        <button
                          className={`x-follow-btn ${isFollowed ? 'following' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFollow(entry.user_id);
                          }}
                          disabled={isLoading}
                        >
                          {isLoading ? '...' : isFollowed ? 'Suivi(e)' : 'Suivre'}
                        </button>
                      </div>
                    );
                  })}
              </div>
              <button className="show-more-link" onClick={() => navigate('/dashboard/communities')}>Afficher plus</button>
            </div>

            {/* Today's News (Tendances) */}
            <div className="x-widget-card trending-topics">
              <h3>Tendances pour vous</h3>
              <div className="trending-list">
                {trendingGroups.slice(0, 5).map((group, idx) => (
                  <div key={idx} className="trending-item" onClick={() => navigate(`/dashboard/group/${group.id}`)}>
                    <span className="trending-meta">Tendance dans {group.category || 'Formation'}</span>
                    <strong>#{group.name.replace(/\s+/g, '')}</strong>
                    <span className="trending-stats">{group.member_count} membres participent</span>
                  </div>
                ))}
              </div>
              <button className="show-more-link" onClick={() => navigate('/dashboard/communities')}>Afficher plus</button>
            </div>

            {/* Footer Links (X style) */}
            <div className="x-footer-links">
              <nav>
                <a href="#">Conditions d'utilisation</a>
                <a href="#">Politique de Confidentialité</a>
                <a href="#">Accessibilité</a>
                <p>© 2026 Brainet Corp.</p>
              </nav>
            </div>

          </div>
        </aside>

        </div>
      </div>
      
      <AppInstallModal 
        isOpen={showInstallModal} 
        onClose={() => setShowInstallModal(false)} 
      />

      {showLeftMore && (
        <div className="elite-overlay" onClick={() => setShowLeftMore(false)}>
          <div className="elite-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="elite-modal-title">Navigation rapide</h3>
            <div className="elite-modal-actions">
              <NavLink to="/dashboard/courses" className="more-popup-item" onClick={() => setShowLeftMore(false)}>
                <BookOpen size={18} />
                <span>Mes formations</span>
              </NavLink>
              <NavLink to="/dashboard/rewards" className="more-popup-item" onClick={() => setShowLeftMore(false)}>
                <Award size={18} />
                <span>Boutique Élite</span>
              </NavLink>
              <NavLink to="/dashboard/favorites" className="more-popup-item" onClick={() => setShowLeftMore(false)}>
                <Bookmark size={18} />
                <span>Mes favoris</span>
              </NavLink>
              <NavLink to="/dashboard/settings" className="more-popup-item" onClick={() => setShowLeftMore(false)}>
                <Settings size={18} />
                <span>Paramètres</span>
              </NavLink>
              <button
                type="button"
                className="more-popup-item more-popup-logout"
                onClick={() => {
                  setShowLeftMore(false);
                  logout();
                }}
              >
                <LogOut size={18} />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Dashboard;
