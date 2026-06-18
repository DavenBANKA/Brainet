import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Activity,
    Award,
    TrendingUp,
    ArrowUp,
    Download,
    Users,
    Network
} from 'lucide-react';
import EliteLoading from '../components/EliteLoading';
import './ConstellationPage.css';

import { useLanguage } from '../context/LanguageContext';

const AnalyticsPage = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    const [stats, setStats] = useState(null);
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
            const statsRes = await axios.get(`/gamification/stats/${user.id}/student`);
            setStats(statsRes.data);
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

    const engagementMax = Math.max(1, ...(socialStats.engagementHistory?.length ? socialStats.engagementHistory : [0]));

    const handleExport = () => {
        // Simple print trigger which relies on @media print CSS for styling
        window.print();
    };

    return (
        <div className="analytics-page">
            <header className="analytics-header">
                <div className="ana-title">
                    <h1>{t('const_title')}</h1>
                    <p>{t('const_subtitle')}</p>
                </div>
                <button className="ana-export-btn" onClick={() => window.print()}>
                    <Download size={14} />
                    <span>{t('const_export')}</span>
                </button>
            </header>

            <div className="ana-grid">
                {/* KPI Section */}
                <div className="ana-kpi-card">
                    <div className="kpi-top">
                        <Activity size={12} className="kpi-icon" />
                        <span className="kpi-label">{t('const_xp')}</span>
                    </div>
                    <div className="kpi-val">{stats?.xp_points?.toLocaleString() || 0}</div>
                    <div className={`kpi-trend ${stats?.trends?.xp?.direction || 'neutral'}`}>
                        {stats?.trends?.xp?.direction === 'positive' && <ArrowUp size={10} />}
                        <span>{stats?.trends?.xp?.label || 'Stable'}</span>
                    </div>
                </div>

                <div className="ana-kpi-card">
                    <div className="kpi-top">
                        <TrendingUp size={12} className="kpi-icon" />
                        <span className="kpi-label">{t('const_streak')}</span>
                    </div>
                    <div className="kpi-val">{stats?.streak || 0} {t('const_days')}</div>
                    <div className="kpi-trend neutral">{t('const_streak_current')}</div>
                </div>

                <div className="ana-kpi-card">
                    <div className="kpi-top">
                        <Award size={12} className="kpi-icon" />
                        <span className="kpi-label">{t('const_level')}</span>
                    </div>
                    <div className="kpi-val">Niv. {stats?.level || 1}</div>
                    <div className="kpi-trend positive">Elite Member</div>
                </div>

                <div className="ana-kpi-card">
                    <div className="kpi-top">
                        <Users size={12} className="kpi-icon" />
                        <span className="kpi-label">{t('const_network')}</span>
                    </div>
                    <div className="kpi-val">{socialStats.newFollowers}</div>
                    <div className="kpi-trend positive">{t('const_followers')}</div>
                </div>

                {/* Social Analytics Section */}
                <div className="social-analytics-section">
                    <div className="section-header-row">
                        <div className="title-block">
                            <h3>{t('const_social_impact')}</h3>
                        </div>
                        <div className="time-filters">
                            {['day', 'week', 'month'].map(p => (
                                <button
                                    key={p}
                                    className={`filter-pill ${socialTimeFrame === p ? 'active' : ''}`}
                                    onClick={() => setSocialTimeFrame(p)}
                                >
                                    {p === 'day' ? t('const_day') : p === 'week' ? t('const_week') : t('const_month')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="social-stats-grid">
                        <div className="metric-cards-row">
                            <div className="metric-box">
                                <span className="m-label">{t('const_total_views')}</span>
                                <div className="m-val">{socialStats.views.toLocaleString()}</div>
                                <div className="m-trend up">{t('const_content')}</div>
                            </div>
                            <div className="metric-box">
                                <span className="m-label">{t('const_engagement')}</span>
                                <div className="m-val">{socialStats.likes + socialStats.comments}</div>
                                <div className="m-trend neutral">{t('const_average')}</div>
                            </div>
                        </div>

                        <div className="engagement-mini-chart">
                            <div className="chart-bars-simple">
                                {(socialStats.engagementHistory || []).map((val, i) => (
                                    <div 
                                        key={i} 
                                        className="s-bar-fill" 
                                        style={{ height: `${(val / engagementMax) * 100}%` }}
                                    ></div>
                                ))}
                            </div>
                            <span className="m-label" style={{ textAlign: 'center', marginTop: '4px' }}>Activité sur la période</span>
                        </div>

                        <div className="followers-summary-panel">
                            <div className="followers-summary-stat">
                                <strong>+{socialStats.newFollowers}</strong>
                                <p className="followers-summary-note">
                                    {socialStats.newFollowers !== 1 ? t('const_new_followers_plural') : t('const_new_followers')}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsPage;

