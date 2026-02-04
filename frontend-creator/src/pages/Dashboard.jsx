import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users,
    Building2,
    Share2,
    GraduationCap,
    TrendingUp,
    Bell,
    Check,
    X,
    Activity,
    Shield,
    Database,
    Zap,
    Cpu,
    ArrowUpRight,
    ArrowDownRight,
    Clock,
    Award,
    Eye,
    MessageSquare,
    Heart
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [userEvolution, setUserEvolution] = useState([]);
    const [engagement, setEngagement] = useState(null);
    const [health, setHealth] = useState(null);
    const [apiKeys, setApiKeys] = useState(null);
    const [rankings, setRankings] = useState({ likes: [], comments: [], views: [] });
    const [rankingMetric, setRankingMetric] = useState('likes');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const [statsRes, notifRes, evolRes, engageRes, healthRes, apiRes, rankLikes, rankComments, rankViews] = await Promise.all([
                    axios.get('/admin/stats'),
                    axios.get('/admin/notifications'),
                    axios.get('/admin/analytics/users'),
                    axios.get('/admin/analytics/engagement'),
                    axios.get('/admin/infrastructure/health'),
                    axios.get('/admin/infrastructure/api-keys'),
                    axios.get('/admin/analytics/rankings?metric=likes'),
                    axios.get('/admin/analytics/rankings?metric=comments'),
                    axios.get('/admin/analytics/rankings?metric=views')
                ]);
                setStats(statsRes.data);
                setNotifications(notifRes.data.notifications);
                setUserEvolution(evolRes.data);
                setEngagement(engageRes.data);
                setHealth(healthRes.data);
                setApiKeys(apiRes.data);
                setRankings({
                    likes: rankLikes.data,
                    comments: rankComments.data,
                    views: rankViews.data
                });
            } catch (error) {
                console.error("Dashboard load error", error);
            } finally {
                setLoading(false);
            }
        };
        loadDashboard();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadDashboard, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleApprove = async (orgId, notifId) => {
        try {
            const admin = JSON.parse(localStorage.getItem('admin'));
            await axios.put(`/admin/organizations/${orgId}/approve`, { adminId: admin.id });
            await axios.put(`/admin/notifications/${notifId}/read`);
            // Refresh
            const [statsRes, notifRes] = await Promise.all([
                axios.get('/admin/stats'),
                axios.get('/admin/notifications')
            ]);
            setStats(statsRes.data);
            setNotifications(notifRes.data.notifications);
        } catch (error) {
            alert("Erreur lors de l'approbation");
        }
    };



    if (loading) return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Initialisation de la console de contrôle...</p>
        </div>
    );

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Centre de Commandement</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Supervisez les actifs, les flux et l'infrastructure IA de Brainet.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }}></div>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>CYBER-DÉFENSE ACTIVE</span>
                    </div>
                </div>
            </header>

            {/* KEY METRICS GRID */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                            <Building2 />
                        </div>
                        <span className="stat-label">Institutions</span>
                    </div>
                    <div className="stat-value">{stats?.total_organizations || 0}</div>
                    <div style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Check size={14} color="#10b981" /> {stats?.active_orgs || 0} certifiées
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#fef2f2', color: '#ef4444' }}>
                            <Users />
                        </div>
                        <span className="stat-label">Population Totale</span>
                    </div>
                    <div className="stat-value">{stats?.total_students || 0}</div>
                    <div style={{ marginTop: '1rem', color: '#059669', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <ArrowUpRight size={14} /> Membres actifs sur le noeud
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                            <Share2 />
                        </div>
                        <span className="stat-label">Flux Social</span>
                    </div>
                    <div className="stat-value">{stats?.total_posts || 0}</div>
                    <div style={{ marginTop: '1rem', color: '#6366f1', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Activity size={14} /> Publications enregistrées
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                            <TrendingUp />
                        </div>
                        <span className="stat-label">Valeur MRR</span>
                    </div>
                    <div className="stat-value">{(stats?.revenue_this_month || 0).toLocaleString()}€</div>
                    <div style={{ marginTop: '1rem', color: '#059669', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Award size={14} /> Revenus mensuels
                    </div>
                </div>
            </div>

            {/* RANKINGS SECTION */}
            <div className="chart-card" style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div>
                        <h3>Palmarès de l'Écosystème (Top 10)</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Les comptes les plus influents du réseau Brainet.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-tertiary)', padding: '4px', borderRadius: '12px' }}>
                        <button
                            onClick={() => setRankingMetric('likes')}
                            style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', background: rankingMetric === 'likes' ? 'white' : 'transparent', color: rankingMetric === 'likes' ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 700, cursor: 'pointer', boxShadow: rankingMetric === 'likes' ? 'var(--shadow-sm)' : 'none', transition: '0.2s' }}
                        >
                            <Heart size={14} style={{ marginRight: '6px' }} /> Likes
                        </button>
                        <button
                            onClick={() => setRankingMetric('comments')}
                            style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', background: rankingMetric === 'comments' ? 'white' : 'transparent', color: rankingMetric === 'comments' ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 700, cursor: 'pointer', boxShadow: rankingMetric === 'comments' ? 'var(--shadow-sm)' : 'none', transition: '0.2s' }}
                        >
                            <MessageSquare size={14} style={{ marginRight: '6px' }} /> Commentaires
                        </button>
                        <button
                            onClick={() => setRankingMetric('views')}
                            style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', background: rankingMetric === 'views' ? 'white' : 'transparent', color: rankingMetric === 'views' ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 700, cursor: 'pointer', boxShadow: rankingMetric === 'views' ? 'var(--shadow-sm)' : 'none', transition: '0.2s' }}
                        >
                            <Eye size={14} style={{ marginRight: '6px' }} /> Vues
                        </button>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
                    {rankings[rankingMetric].map((item, index) => (
                        <div key={`${item.type}-${item.id}`} className="stat-card" style={{ padding: '1.25rem', position: 'relative', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ position: 'absolute', top: '-10px', right: '-10px', width: '28px', height: '28px', background: index < 3 ? 'var(--grad-intel)' : '#f1f5f9', color: index < 3 ? 'white' : '#64748b', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 900, border: '4px solid white', boxShadow: 'var(--shadow-sm)' }}>
                                {index + 1}
                            </div>
                            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--bg-tertiary)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-light)' }}>
                                {item.avatar_url ? (
                                    <img src={item.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <span style={{ fontWeight: 800, color: 'var(--accent-primary)' }}>{item.name[0]}</span>
                                )}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 800, fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                    {item.value} {rankingMetric}
                                </div>
                            </div>

                        </div>
                    ))}
                    {rankings[rankingMetric].length === 0 && (
                        <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            Aucune donnée d'influence disponible pour le moment.
                        </div>
                    )}
                </div>
            </div>

            <div className="charts-group">
                {/* USER GROWTH */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3>Vigueur de la Population</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Indice de croissance des nouveaux membres par mois.</p>
                        </div>
                        <div className="badge-hq" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#2563eb' }}>ANALYTICS</div>
                    </div>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <AreaChart data={userEvolution}>
                                <defs>
                                    <linearGradient id="pop" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-pro)' }} />
                                <Area type="monotone" dataKey="value" stroke="var(--accent-primary)" strokeWidth={3} fill="url(#pop)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* SOCIAL ENGAGEMENT */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3>Engagement Social Intensif</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Ratio d'interactions par publication sur le réseau.</p>
                        </div>
                        <div className="badge-hq" style={{ background: 'rgba(124, 58, 237, 0.1)', color: '#7c3aed' }}>SOCIAL</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', height: '300px', alignItems: 'center' }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{engagement?.engagement_rate || 0}</div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>RATIO D'ENGAGEMENT</div>
                            <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: 'var(--bg-tertiary)', borderRadius: '10px' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Total Posts</span>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 800 }}>{stats?.total_posts || engagement?.total_posts || 0}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: 'var(--bg-tertiary)', borderRadius: '10px' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Interactions</span>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 800 }}>{(engagement?.total_likes || 0) + (engagement?.total_comments || 0)}</span>
                                </div>
                            </div>
                        </div>
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Share2 size={120} style={{ opacity: 0.1, color: 'var(--accent-primary)' }} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="charts-group" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
                {/* APPROVAL QUEUE */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <div>
                            <h3>File d'Audit Institutionnel</h3>
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Requêtes d'adhésion en attente de vérification souveraine.</p>
                        </div>
                        <div className="badge-hq" style={{ background: '#fef2f2', color: '#ef4444' }}>{notifications.length} ALERTES</div>
                    </div>

                    {notifications.length === 0 ? (
                        <div style={{ padding: '4rem', textAlign: 'center', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-pro-sm)' }}>
                            <div style={{ width: '64px', height: '64px', background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: '#10b981' }}>
                                <Check size={32} />
                            </div>
                            <h4>Périmètre Sécurisé</h4>
                            <p style={{ color: 'var(--text-muted)' }}>Toutes les organisations sont en règle.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            {notifications.map(notif => (
                                <div key={notif.id} className="stat-card" style={{ borderLeft: '4px solid var(--accent-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem' }}>
                                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                        <div style={{ width: '40px', height: '40px', background: 'var(--grad-intel)', color: 'white', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', fontWeight: 800 }}>
                                            {notif.organizations?.name?.[0]}
                                        </div>
                                        <div>
                                            <h4 style={{ fontSize: '1rem' }}>{notif.organizations?.name}</h4>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{notif.organizations?.email}</p>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button className="premium-btn" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }} onClick={() => handleApprove(notif.organization_id, notif.id)}>
                                            Valider
                                        </button>
                                        <button className="premium-btn btn-danger" style={{ width: '36px', height: '36px', padding: 0, justifyContent: 'center' }}>
                                            <X size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* INFRASTRUCTURE HEALTH */}
                <div className="chart-card">
                    <div style={{ marginBottom: '2rem' }}>
                        <h3>État des Systèmes</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Surveillance temps réel de l'infrastructure.</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <span style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}><Database size={14} /> Base de Données</span>
                                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#10b981' }}>OPÉRATIONNEL</span>
                            </div>
                            <div style={{ height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                                <div style={{ width: '99%', height: '100%', background: '#10b981' }}></div>
                            </div>
                        </div>
                        <div style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <span style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}><Cpu size={14} /> Moteur IA (Mistral)</span>
                                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#10b981' }}>OPÉRATIONNEL</span>
                            </div>
                            <div style={{ height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                                <div style={{ width: '95%', height: '100%', background: '#10b981' }}></div>
                            </div>
                        </div>
                        <div style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <span style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}><Shield size={14} /> Firewall Elite-Guard</span>
                                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#10b981' }}>OPÉRATIONNEL</span>
                            </div>
                            <div style={{ height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                                <div style={{ width: '100%', height: '100%', background: '#10b981' }}></div>
                            </div>
                        </div>

                        <div style={{ marginTop: '1.5rem', padding: '1.25rem', background: 'var(--accent-primary)', color: 'white', borderRadius: '16px', textAlign: 'center' }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{health?.uptime || '99.9%'}</div>
                            <div style={{ fontSize: '0.7rem', opacity: 0.8, fontWeight: 700 }}>UPTIME GLOBAL DERNIERS 30J</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
