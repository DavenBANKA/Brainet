import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Activity,
    Award,
    TrendingUp,
    Zap,
    Clock,
    Target,
    BarChart2,
    Calendar,
    ArrowUp,
    Download,
    Users
} from 'lucide-react';
import EliteLoading from '../components/EliteLoading';
import './ConstellationPage.css';

const AnalyticsPage = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [enrollments, setEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [socialTimeFrame, setSocialTimeFrame] = useState('week');
    const [activityPeriod, setActivityPeriod] = useState('week');
    const [socialStats, setSocialStats] = useState({
        views: 0,
        likes: 0,
        comments: 0,
        newFollowers: 0,
        engagementHistory: [],
        followersCloud: []
    });

    const normalizeSocialStats = (payload) => {
        const source = payload && typeof payload === 'object' ? payload : {};
        const asNumber = (value) => {
            const n = Number(value);
            return Number.isFinite(n) ? n : 0;
        };

        return {
            views: asNumber(source.views),
            likes: asNumber(source.likes),
            comments: asNumber(source.comments),
            newFollowers: asNumber(source.newFollowers),
            engagementHistory: Array.isArray(source.engagementHistory)
                ? source.engagementHistory.map((h) => asNumber(h))
                : [],
            followersCloud: Array.isArray(source.followersCloud)
                ? source.followersCloud.map((pt) => ({
                    x: asNumber(pt?.x),
                    y: asNumber(pt?.y),
                    size: Math.max(2, asNumber(pt?.size) || 8)
                }))
                : []
        };
    };

    useEffect(() => {
        if (user?.id) fetchAnalytics();
    }, [user?.id]);

    useEffect(() => {
        if (user?.id) fetchSocialStats();
    }, [user?.id, socialTimeFrame]);

    const fetchAnalytics = async () => {
        try {
            const [statsRes, enrollRes] = await Promise.all([
                axios.get(`/gamification/stats/${user.id}/student`),
                axios.get(`/students/${user.id}/enrollments`)
            ]);
            setStats(statsRes.data);
            setEnrollments(enrollRes.data);
            setLoading(false);
        } catch (error) {
            console.error("Analytics fetch failed", error);
            setLoading(false);
        }
    };

    const fetchSocialStats = async () => {
        try {
            const res = await axios.get(`/social/analytics/${user.id}?period=${socialTimeFrame}`);
            setSocialStats(normalizeSocialStats(res.data));
        } catch (error) {
            console.error("Social stats fetch failed", error);
            setSocialStats(normalizeSocialStats(null));
        }
    };

    if (loading) return <EliteLoading />;

    // Safe Fallbacks for Charts
    const rawActivity = stats?.activityChart || { week: [], month: [] };
    const activityData = activityPeriod === 'week'
        ? (rawActivity.week || Array(7).fill({ label: '-', val: 0 }))
        : (rawActivity.month || Array(30).fill({ label: '-', val: 0 }));

    const skills = stats?.skillsRadar || [
        { name: 'Mémoire', val: 50 },
        { name: 'Vitesse', val: 50 },
        { name: 'Logique', val: 50 },
        { name: 'Focus', val: 50 },
        { name: 'Créativité', val: 50 }
    ];

    const handleExport = () => {
        // Simple print trigger which relies on @media print CSS for styling
        window.print();
    };

    return (
        <div className="analytics-page">
            {/* Print Only Header */}
            <div className="print-header" style={{ display: 'none' }}>
                <h1>Rapport de Performance Brainet</h1>
                <p>Généré le {new Date().toLocaleDateString()} pour {user?.first_name} {user?.last_name}</p>
                <hr />
            </div>

            <header className="analytics-header">
                <div className="ana-title">
                    <div className="ana-icon-box">
                        <BarChart2 size={24} />
                    </div>
                    <div>
                        <h1>Analytics & Performance</h1>
                        <p>Vue d'ensemble de votre progression académique</p>
                    </div>
                </div>
                <button className="ana-export-btn" onClick={handleExport}>
                    <Download size={16} /> Exporter le rapport
                </button>
            </header>

            <div className="ana-grid">
                {/* KPI ROW */}
                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">TOTAL XP</span>
                        <Zap size={18} className="kpi-icon yellow" />
                    </div>
                    <div className="kpi-val">{stats?.xp_points?.toLocaleString() || 0}</div>
                    <div className={`kpi-trend ${stats?.trends?.xp?.direction || 'neutral'}`}>
                        {stats?.trends?.xp?.direction === 'positive' ? <ArrowUp size={14} /> : null}
                        {stats?.trends?.xp?.label || "Données insuffisantes"}
                    </div>
                </div>

                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">SÉRIE ACTUELLE</span>
                        <Activity size={18} className="kpi-icon red" />
                    </div>
                    <div className="kpi-val">{stats?.streak || 0} Jours</div>
                    <div className="kpi-trend neutral">
                        {stats?.trends?.streakMsg || "Continuez ainsi !"}
                    </div>
                </div>

                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">NIVEAU ACTUEL</span>
                        <Award size={18} className="kpi-icon purple" />
                    </div>
                    <div className="kpi-val">Niv. {stats?.level || 1}</div>
                    <div className="kpi-trend">
                        Prochain niveau dans {stats?.nextLevelXp || 500} XP
                    </div>
                </div>

                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">TEMPS D'ÉTUDE</span>
                        <Clock size={18} className="kpi-icon blue" />
                    </div>
                    <div className="kpi-val">{stats?.studyTime || "0h 0m"}</div>
                    <div className={`kpi-trend ${stats?.trends?.study?.direction || 'neutral'}`}>
                        {stats?.trends?.study?.direction === 'positive' ? <ArrowUp size={14} /> : null}
                        {stats?.trends?.study?.label || "Calcul en cours..."}
                    </div>
                </div>

                {/* CHARTS ROW */}
                <div className="ana-chart-card large shadow-pro">
                    <div className="chart-header">
                        <h3><Activity size={18} /> Activité d'Apprentissage</h3>
                        <div className="chart-actions">
                            <span
                                className={activityPeriod === 'week' ? 'active' : ''}
                                onClick={() => setActivityPeriod('week')}
                            >
                                Semaine
                            </span>
                            <span
                                className={activityPeriod === 'month' ? 'active' : ''}
                                onClick={() => setActivityPeriod('month')}
                            >
                                Mois
                            </span>
                        </div>
                    </div>
                    <div className="chart-body-bar">
                        <div className="bar-chart-container" style={{ overflowX: activityPeriod === 'month' ? 'auto' : 'hidden' }}>
                            {activityData.map((item, i) => (
                                <div key={i} className="bar-col" style={{ minWidth: activityPeriod === 'month' ? '14px' : 'auto' }}>
                                    <div className="bar-fill-track">
                                        <div className="bar-fill" style={{ height: `${item.val > 100 ? 100 : item.val}%` }}>
                                            <div className="bar-tooltip">{item.val} min</div>
                                        </div>
                                    </div>
                                    <span className="bar-label" style={{ fontSize: activityPeriod === 'month' ? '0.6rem' : '0.75rem' }}>{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="ana-chart-card shadow-pro">
                    <div className="chart-header">
                        <h3><Target size={18} /> Radar de Compétences</h3>
                    </div>
                    <div className="chart-body-radar">
                        <div className="skill-stack">
                            {skills.map((s, i) => (
                                <div key={i} className="skill-row">
                                    <div className="skill-info">
                                        <span>{s.name}</span>
                                        <strong>{s.val}%</strong>
                                    </div>
                                    <div className="skill-bar-track">
                                        <div className="skill-bar-fill" style={{ width: `${s.val}%`, backgroundColor: `hsl(${210 + (i * 20)}, 90%, 60%)` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* SOCIAL ANALYTICS SECTION */}
                <div className="ana-full-card social-analytics-section" style={{ marginTop: '0', gridColumn: 'span 4' }}>
                    <div className="section-header-row">
                        <div className="title-block">
                            <div className="icon-badge-social"><Users size={18} /></div>
                            <h3>Impact Social & Communautaire</h3>
                        </div>
                        <div className="time-filters">
                            {['day', 'week', 'month'].map(t => (
                                <button
                                    key={t}
                                    className={`filter-pill ${socialTimeFrame === t ? 'active' : ''}`}
                                    onClick={() => setSocialTimeFrame(t)}
                                >
                                    {t === 'day' ? '24H' : t === 'week' ? '7 Jours' : '30 Jours'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="social-stats-grid">
                        {/* Engagement Metrics */}
                        <div className="social-metric-group">
                            <h4>Engagement de l'audience</h4>
                            <div className="metric-cards-row">
                                <div className="metric-box box-blue">
                                    <span className="m-label">Vues Totales</span>
                                    <strong className="m-val">{socialStats.views.toLocaleString()}</strong>
                                    <div className="m-trend up"><TrendingUp size={12} /> +24%</div>
                                </div>
                                <div className="metric-box box-red">
                                    <span className="m-label">J'aime</span>
                                    <strong className="m-val">{socialStats.likes.toLocaleString()}</strong>
                                    <div className="m-trend up"><TrendingUp size={12} /> +12%</div>
                                </div>
                                <div className="metric-box box-green">
                                    <span className="m-label">Commentaires</span>
                                    <strong className="m-val">{socialStats.comments.toLocaleString()}</strong>
                                    <div className="m-trend neutral">-2%</div>
                                </div>
                            </div>

                            {/* Simple Bar Chart for Engagement Breakdown */}
                            <div className="engagement-mini-chart">
                                <div className="chart-bars-simple">
                                    {socialStats.engagementHistory.map((h, i) => (
                                        <div key={i} className="s-bar-col" title={`Jour ${i + 1}: ${h} actions`}>
                                            <div className="s-bar-fill" style={{ height: `${(h / 150) * 100}%` }}></div>
                                        </div>
                                    ))}
                                </div>
                                <span className="chart-legend-text">Activité sur la période (Actions)</span>
                            </div>
                        </div>

                        {/* Followers Cloud Visualization */}
                        <div className="followers-cloud-container">
                            <h4>Croissance de la Communauté</h4>
                            <div className="cloud-visual-box">
                                {socialStats.followersCloud.map((pt, i) => (
                                    <div
                                        key={i}
                                        className="follower-dot"
                                        style={{
                                            left: `${pt.x}%`,
                                            top: `${pt.y}%`,
                                            width: `${pt.size}px`,
                                            height: `${pt.size}px`,
                                            animationDelay: `${i * 0.1}s`
                                        }}
                                        title="Nouvel abonné"
                                    ></div>
                                ))}
                                <div className="cloud-center-stat">
                                    <strong>+{socialStats.newFollowers}</strong>
                                    <span>Abonnés</span>
                                </div>
                            </div>
                            <p className="cloud-caption">Nuage des nouveaux abonnés sur la période</p>
                        </div>
                    </div>
                </div>

                {/* COURSE PROGRESS */}
                <div className="ana-full-card shadow-pro">
                    <div className="chart-header">
                        <h3><TrendingUp size={18} /> Progression par Cours</h3>
                    </div>
                    <div className="ana-course-table">
                        <div className="ana-table-header">
                            <div className="th-col name">Cours</div>
                            <div className="th-col status">Statut</div>
                            <div className="th-col progress">Progression</div>
                            <div className="th-col score">Score Moyen</div>
                        </div>
                        {enrollments.length > 0 ? (
                            enrollments.map((enr) => {
                                const progress = Math.min(100, Math.round(((enr.current_day || 1) / 30) * 100));
                                const statusLabel = enr.status === 'active' ? 'En cours' :
                                    enr.status === 'completed' ? 'Terminé' : enr.status;
                                const statusClass = enr.status === 'active' ? 'active' :
                                    enr.status === 'completed' ? 'completed' : '';

                                return (
                                    <div key={enr.id} className="ana-table-row">
                                        <div className="td-col name">
                                            <strong>{enr.courses?.title || "Cours sans titre"}</strong>
                                            <span>{enr.courses?.description ? enr.courses.description.substring(0, 60) + '...' : "Pas de description"}</span>
                                        </div>
                                        <div className="td-col status">
                                            <span className={`status-badge ${statusClass}`}>{statusLabel}</span>
                                        </div>
                                        <div className="td-col progress">
                                            <div className="mini-progress-track">
                                                <div className="mini-progress-fill" style={{ width: `${progress}%` }}></div>
                                            </div>
                                            <span style={{ fontSize: '0.75rem', marginLeft: '8px', color: '#64748b' }}>{progress}%</span>
                                        </div>
                                        <div className="td-col score">
                                            <strong className="score-val">--%</strong>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>
                                Vous n'êtes inscrit à aucun cours pour le moment.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsPage;
