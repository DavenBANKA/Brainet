import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { feedbackService } from '../services/feedbackService';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams, NavLink } from 'react-router-dom';
import { resolveMediaUrl } from '../utils/mediaUrl';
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
  Smartphone
} from 'lucide-react';
import SocialFeed from '../components/SocialFeed';
import NotificationCenter from '../components/NotificationCenter';
import BadgeIcon from '../components/BadgeIcon';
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
  const [groups, setGroups] = useState([]);
  const [trendingGroups, setTrendingGroups] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [matches, setMatches] = useState([]);
  const [reviewItems, setReviewItems] = useState([]);
  const [feedTab, setFeedTab] = useState(0); // 0: Feed, 1: Groups
  const [heroIndex, setHeroIndex] = useState(0);
  const [dailyModules, setDailyModules] = useState({});
  const [predictions, setPredictions] = useState({});
  const [showDigest, setShowDigest] = useState(true);
  const [smartDigest, setSmartDigest] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({ notifications: 0, messages: 0 });
  const [showInstallModal, setShowInstallModal] = useState(false);

  const leftSidebarRef = useRef(null);
  const rightSidebarRef = useRef(null);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const groupsUrl = `/students/${user.id}/groups`;
      const statsUrl = role === 'organization' ? `/organization/${user.id}/stats` : `/gamification/stats/${user.id}/student`;
      const rankIdField = role === 'organization' ? 'organization_id' : 'student_id';

      const [enrollRes, statsRes, leaderRes, groupsRes, trendingRes, recoRes, matchRes, reviewRes, notificationsRes] = await Promise.all([
        axios.get(`/students/${user.id}/enrollments`).catch(err => { console.error("Enrollments fail", err); return { data: [] }; }),
        axios.get(statsUrl).catch(err => ({ data: { xp_points: 0, level: 1, streak: 0, activity_history: [] } })),
        axios.get('/gamification/leaderboard').catch(err => ({ data: [] })),
        axios.get(groupsUrl).catch(err => ({ data: [] })),
        axios.get('/students/groups/trending').catch(err => ({ data: [] })),
        axios.get('/social/recommendations/courses').catch(err => ({ data: [] })),
        axios.get(`/social/matchmaking/${user.id}`).catch(err => ({ data: [] })),
        axios.get(`/evaluations/review/${user.id}`).catch(err => ({ data: [] })),
        axios.get(`/students/${user.id}/notifications`).catch(err => ({ data: [] }))
      ]);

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
    return (
      <div className="elite-loading-container">
        <div className="elite-loading-spinner"></div>
        <p>Synchronisation avec l'Espace Élite...</p>
      </div>
    );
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
<<<<<<< HEAD
                    <img src={resolveMediaUrl(user.avatar_url)} alt="Profil" className="elite-avatar-img" />
=======
                    <img src={getAvatarUrl(user.avatar_url)} alt="Profil" className="elite-avatar-img" />
>>>>>>> origin/main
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

              <div className="elite-xp-engine">
                <div className="xp-meta-row">
                  <span>NIVEAU {userStats.level}</span>
                  <strong>{userStats.xp_points} XP</strong>
                </div>
                <div className="elite-xp-bar">
                  <div className="elite-xp-fill" style={{ width: `${(userStats.xp_points % 1000) / 10}%` }}></div>
                </div>
              </div>

              <nav className="elite-quick-actions">
                <div className="elite-action-item" onClick={() => navigate('/dashboard/rewards')}>
                  <div className="action-icon-circle purple"><Award size={18} /></div>
                  <span>Boutique Élite</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/courses')}>
                  <div className="action-icon-circle blue"><BookOpen size={18} /></div>
                  <span>Mes Formations</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/favorites')}>
                  <div className="action-icon-circle orange"><Bookmark size={18} /></div>
                  <span>Mes Favoris</span>
                </div>
                <div className="elite-action-item" onClick={() => navigate('/dashboard/settings')}>
                  <div className="action-icon-circle grey"><MoreHorizontal size={18} /></div>
                  <span>Paramètres</span>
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

          <div className="feed-header-elite">
            <h3>{feedTab === 0 ? "FIL D'ACTUALITÉ ACADÉMIQUE" : "MES CERCLES D'EXPERTISE"}</h3>
            <div className="feed-nav-bundle">
              <button className={`feed-nav-arrow ${feedTab === 0 ? 'disabled' : ''}`} onClick={() => setFeedTab(0)}><ChevronLeft size={16} /></button>
              <div className="feed-filter-dots">
                <div className={`dot ${feedTab === 0 ? 'active' : ''}`} onClick={() => setFeedTab(0)}></div>
                <div className={`dot ${feedTab === 1 ? 'active' : ''}`} onClick={() => setFeedTab(1)}></div>
              </div>
              <button className={`feed-nav-arrow ${feedTab === 1 ? 'disabled' : ''}`} onClick={() => setFeedTab(1)}><ChevronRight size={16} /></button>
            </div>
          </div>

          <SocialFeed
            user={user}
            role={role}
            filterMode={feedTab === 0 ? 'global' : 'groups'}
            groups={groups}
            onRefreshGroups={fetchData}
            hideInternalProfileHeader={true}
          />
        </main>

        {/* 3rd COLUMN: ANALYTICS & RANKING */}
        <aside className="fb-right-column">
          <div className="sticky-wrapper" ref={rightSidebarRef}>

            <div className="elite-sidebar-widget analytics-clinical">
              <h4 className="elite-widget-title">METRICS DE PERFORMANCE</h4>
              <div className="clinical-stats-grid">
                <div className="clinical-item">
                  <span className="c-label">RANG</span>
                  <span className="c-value blue">#{leaderboard.findIndex(l => l[role === 'organization' ? 'organization_id' : 'student_id'] === user.id) + 1 || '--'}</span>
                </div>
                <div className="clinical-item">
                  <span className="c-label">COURS</span>
                  <span className="c-value">{enrollments.length}</span>
                </div>
                <div className="clinical-item">
                  <span className="c-label">SCORE IA</span>
                  <span className="c-value orange">{overallProgress}%</span>
                </div>
              </div>
              <div className="activity-graph-elite">
                <div className="graph-header">Activité Hebdomadaire</div>
                <div className="graph-bars-track">
                  {[40, 60, 35, 90, 75, 45, 20].map((h, i) => (
                    <div key={i} className="elite-bar-container">
                      <div className="elite-bar-fill" style={{ height: `${h}%` }}></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="elite-sidebar-widget ranking-system-elite">
              <h4 className="elite-widget-title">PIONNIERS DE LA CONNAISSANCE</h4>
              <div className="elite-leader-list">
                {leaderboard.slice(0, 4).map((entry, index) => (
                  <div key={index} className={`elite-leader-entry ${index === 0 ? 'top-one' : ''}`} onClick={() => navigate(`/dashboard/profile?user=${entry.student_id}`)} style={{ cursor: 'pointer' }}>
                    <div className="leader-rank-box">{index + 1}</div>
                    <div className="leader-profile-flow">
                      <div className={`leader-avatar-mini ${entry.student?.avatar_url ? 'has-img' : ''}`}>
                        {entry.student?.avatar_url ? (
<<<<<<< HEAD
                          <img src={resolveMediaUrl(entry.student.avatar_url)} alt="avatar" />
=======
                          <img src={getAvatarUrl(entry.student.avatar_url)} alt="avatar" />
>>>>>>> origin/main
                        ) : (
                          <>{entry.student.firstName?.[0]}</>
                        )}
                      </div>
                      <div className="leader-info-stack">
                        <span className="leader-name">{entry.student.firstName} {entry.student.lastName}</span>
                        <span className="leader-xp">{entry.xp_points} XP</span>
                      </div>
                    </div>
                    {index === 0 && <Trophy size={14} className="elite-trophy-icon" />}
                  </div>
                ))}
              </div>
            </div>

            {reviewItems.length > 0 && (
              <div className="elite-sidebar-widget memory-boost-engine">
                <div className="boost-header">
                  <h4 className="elite-widget-title">MEMORY FLOW</h4>
                  <span className="boost-badge">Review</span>
                </div>
                <p className="boost-desc">Optimisez votre mémorisation avec la répétition espacée.</p>
                <div className="review-stack">
                  {reviewItems.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="review-card-pro">
                      <div className="review-progress-mini">
                        <div className="progress-circle-inner" style={{ borderTopColor: '#f59e0b' }}></div>
                      </div>
                      <div className="review-body">
                        <strong>Concept à réviser</strong>
                        <p>{item.question_data?.question?.substring(0, 45) || "Question d'examen"}...</p>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="start-review-btn">Démarrer la session</button>
              </div>
            )}

            {recommendations.length > 0 && (
              <div className="elite-sidebar-widget suggestions-engine">
                <h4 className="elite-widget-title">SUGGÉRÉ POUR VOUS</h4>
                <div className="suggestions-stack">
                  {recommendations.slice(0, 2).map((reco, idx) => (
                    <div key={idx} className="suggestion-item-pro" onClick={() => navigate(`/choose-course?pref=${reco.title}`)}>
                      <div className="s-visual">
                        <div className="s-icon"><Zap size={14} /></div>
                      </div>
                      <div className="s-info">
                        <strong>{reco.title}</strong>
                        <span>Parcours recommandé</span>
                      </div>
                      <ArrowRight size={14} className="s-link-arrow" />
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </aside>

        {/* 4th COLUMN: PERSISTENT RIGHT NAV SIDEBAR */}
        <nav className="fb-right-nav-sidebar">
          <div className="sidebar-nav-inner">
            <NavLink to="/dashboard/private-groups" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <Users size={20} />
              <span className="premium-tooltip">Groupes Privés</span>
            </NavLink>


            <NavLink to="/dashboard/messages" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <MessageSquare size={20} />
              {unreadCounts.messages > 0 && <span className="nav-badge-elite">{unreadCounts.messages}</span>}
              <span className="premium-tooltip">Messages</span>
            </NavLink>

            <NavLink to="/dashboard/notifications" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <Bell size={20} />
              {unreadCounts.notifications > 0 && <span className="nav-badge-elite">{unreadCounts.notifications}</span>}
              <span className="premium-tooltip">Alertes</span>
            </NavLink>

            <NavLink to="/dashboard/favorites" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <Bookmark size={20} />
              <span className="premium-tooltip">Mes Favoris</span>
            </NavLink>

            <NavLink to="/dashboard/constellation" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <BarChart3 size={20} />
              <span className="premium-tooltip">Analytics</span>
            </NavLink>

            <NavLink to="/dashboard/calendar" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <Calendar size={20} />
              <span className="premium-tooltip">Mon Planning</span>
            </NavLink>

            <NavLink to="/dashboard/rewards" className={({ isActive }) => `nav-item-elite ${isActive ? 'active' : ''}`}>
              <Trophy size={20} />
              <span className="premium-tooltip">Succès & Badges</span>
            </NavLink>

            <NavLink to="/dashboard/feedback" className={({ isActive }) => `nav-item-elite feedback-item ${isActive ? 'active' : ''}`}>
              <MessageCircle size={20} />
              <span className="premium-tooltip">Feedback</span>
            </NavLink>

            <NavLink to="/dashboard/help" className={({ isActive }) => `nav-item-elite help-item ${isActive ? 'active' : ''}`}>
              <LifeBuoy size={20} />
              <span className="premium-tooltip">Aide Ceritox</span>
            </NavLink>

            <div className="more-options-elite">
              <div className="nav-item-elite">
                <MoreHorizontal size={20} />
                <span className="premium-tooltip">Plus</span>
              </div>
              <div className="more-popup-premium">
                <NavLink to="/dashboard/settings" className="more-popup-item">
                  <Settings size={16} />
                  <span>Paramètres</span>
                </NavLink>
                <div className="more-popup-item" onClick={() => logout()}>
                  <LogOut size={16} />
                  <span>Déconnexion</span>
                </div>
              </div>
            </div>
          </div>
        </nav>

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
