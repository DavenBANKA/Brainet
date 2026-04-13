import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Activity,
    Award,
    TrendingUp,
    Clock,
    Target,
    BarChart2,
    ArrowUp,
    Download,
    Users,
    LineChart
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
            setSocialStats(res.data);
        } catch (error) {
            console.error("Social stats fetch failed", error);
        }
    };

    if (loading) return <EliteLoading />;

    // Safe Fallbacks for Charts
    const rawActivity = stats?.activityChart || { week: [], month: [] };
    const activityData = activityPeriod === 'week'
        ? (rawActivity.week || Array(7).fill({ label: '-', val: 0 }))
        : (rawActivity.month || Array(30).fill({ label: '-', val: 0 }));

    const skills = stats?.skillsRadar || [
        { name: 'Temps de formation', val: 50 },
        { name: 'Régularité', val: 50 },
        { name: 'Progression des parcours', val: 50 },
        { name: 'Participation', val: 50 },
        { name: 'Engagement', val: 50 }
    ];

    const engagementMax = Math.max(1, ...(socialStats.engagementHistory?.length ? socialStats.engagementHistory : [0]));

    const handleExport = () => {
        // Simple print trigger which relies on @media print CSS for styling
        window.print();
    };

    return (
        <div className="analytics-page">
            {/* Print Only Header */}
            <div className="print-header" style={{ display: 'none' }}>
                <h1>Rapport d&apos;activité Brainet</h1>
                <p>
                    Généré le {new Date().toLocaleDateString('fr-FR')} — {user?.first_name} {user?.last_name}
                </p>
                <hr />
            </div>

            <header className="analytics-header">
                <div className="ana-title">
                    <div className="ana-icon-box" aria-hidden>
                        <LineChart size={28} strokeWidth={2.25} />
                    </div>
                    <div>
                        <h1>Constellation</h1>
                        <p>Suivi de votre formation et de votre activité sur le réseau</p>
                    </div>
                </div>
                <button type="button" className="ana-export-btn" onClick={handleExport}>
                    <Download size={16} strokeWidth={2} /> Exporter (PDF)
                </button>
            </header>

            <div className="ana-grid">
                {/* KPI ROW */}
                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">POINTS D&apos;EXPÉRIENCE</span>
                        <TrendingUp size={18} className="kpi-icon blue" />
                    </div>
                    <div className="kpi-val">{stats?.xp_points?.toLocaleString() || 0}</div>
                    <div className={`kpi-trend ${stats?.trends?.xp?.direction || 'neutral'}`}>
                        {stats?.trends?.xp?.direction === 'positive' ? <ArrowUp size={14} /> : null}
                        {stats?.trends?.xp?.label || 'Évolution non disponible sur cette période'}
                    </div>
                </div>

                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">JOURS ACTIFS CONSÉCUTIFS</span>
                        <Activity size={18} className="kpi-icon red" />
                    </div>
                    <div className="kpi-val">{stats?.streak || 0} jours</div>
                    <div className="kpi-trend neutral">
                        {stats?.trends?.streakMsg || 'Basé sur vos jours de connexion récents'}
                    </div>
                </div>

                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">NIVEAU ACTUEL</span>
                        <Award size={18} className="kpi-icon purple" />
                    </div>
                    <div className="kpi-val">Niv. {stats?.level || 1}</div>
                    <div className="kpi-trend">
                        {stats?.nextLevelXp != null
                            ? `${stats.nextLevelXp} XP avant le niveau suivant`
                            : 'Prochain palier en cours de calcul'}
                    </div>
                </div>

                <div className="ana-kpi-card shadow-pro">
                    <div className="kpi-top">
                        <span className="kpi-label">TEMPS D&apos;APPRENTISSAGE</span>
                        <Clock size={18} className="kpi-icon blue" />
                    </div>
                    <div className="kpi-val">{stats?.studyTime || "0h 0m"}</div>
                    <div className={`kpi-trend ${stats?.trends?.study?.direction || 'neutral'}`}>
                        {stats?.trends?.study?.direction === 'positive' ? <ArrowUp size={14} /> : null}
                        {stats?.trends?.study?.label || 'Estimation en cours'}
                    </div>
                </div>

                {/* CHARTS ROW */}
                <div className="ana-chart-card large shadow-pro">
                    <div className="chart-header">
                        <h3>
                            <Activity size={18} strokeWidth={2} /> Volume d&apos;activité
                        </h3>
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
                    <div className="chart-header chart-header--stacked">
                        <h3>
                            <Target size={18} strokeWidth={2} /> Indicateurs d&apos;apprentissage
                        </h3>
                        <p className="chart-subtle">Synthèse relative à votre usage (données agrégées).</p>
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
                                        <div
                                            className="skill-bar-fill"
                                            style={{
                                                width: `${s.val}%`,
                                                backgroundColor: `hsl(${215 + i * 8}, 45%, 48%)`
                                            }}
                                        />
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
                            <div className="icon-badge-social">
                                <Users size={18} strokeWidth={2} />
                            </div>
                            <div>
                                <h3>Publications et réseau</h3>
                                <p className="section-sub">Métriques issues de votre activité sur le fil</p>
                            </div>
                        </div>
                        <div className="time-filters">
                            {['day', 'week', 'month'].map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    className={`filter-pill ${socialTimeFrame === t ? 'active' : ''}`}
                                    onClick={() => setSocialTimeFrame(t)}
                                >
                                    {t === 'day' ? '24 h' : t === 'week' ? '7 jours' : '30 jours'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="social-stats-grid">
                        <div className="social-metric-group">
                            <h4>Indicateurs sur la période</h4>
                            <div className="metric-cards-row">
                                <div className="metric-box box-blue">
                                    <span className="m-label">Vues (cumul posts)</span>
                                    <strong className="m-val">{socialStats.views.toLocaleString()}</strong>
                                    <div className="m-footnote">Compteur global des publications</div>
                                </div>
                                <div className="metric-box box-red">
                                    <span className="m-label">Réactions</span>
                                    <strong className="m-val">{socialStats.likes.toLocaleString()}</strong>
                                    <div className="m-footnote">Sur la période sélectionnée</div>
                                </div>
                                <div className="metric-box box-green">
                                    <span className="m-label">Commentaires</span>
                                    <strong className="m-val">{socialStats.comments.toLocaleString()}</strong>
                                    <div className="m-footnote">Sur la période sélectionnée</div>
                                </div>
                            </div>

                            <div className="engagement-mini-chart">
                                <div className="chart-bars-simple">
                                    {(socialStats.engagementHistory || []).map((h, i) => (
                                        <div
                                            key={i}
                                            className="s-bar-col"
                                            title={`Créneau ${i + 1} : ${h} interaction(s)`}
                                        >
                                            <div
                                                className="s-bar-fill"
                                                style={{ height: `${(h / engagementMax) * 100}%` }}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <span className="chart-legend-text">
                                    Répartition des interactions (likes + commentaires) sur la période
                                </span>
                            </div>
                        </div>

                        <div className="followers-summary-panel">
                            <h4>Nouveaux abonnés</h4>
                            <p className="followers-summary-note">
                                Personnes ayant commencé à suivre votre compte pendant la fenêtre affichée
                                (hors messages directs).
                            </p>
                            <div className="followers-summary-stat">
                                <strong>{socialStats.newFollowers}</strong>
                                <span>nouveau{socialStats.newFollowers !== 1 ? 'x' : ''} abonné{socialStats.newFollowers !== 1 ? 's' : ''}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* COURSE PROGRESS */}
                <div className="ana-full-card shadow-pro">
                    <div className="chart-header">
                        <h3>
                            <BarChart2 size={18} strokeWidth={2} /> Parcours suivis
                        </h3>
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
