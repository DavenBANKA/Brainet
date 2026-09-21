import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Share2,
    MessageSquare,
    Users,
    TrendingUp,
    ArrowLeft,
    Heart,
    Eye,
    Activity,
    Zap,
    Layers,
    MoreVertical,
    Download,
    Flame,
    Hash
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { useNavigate } from 'react-router-dom';

const SocialAnalytics = () => {
    const [postsEvolution, setPostsEvolution] = useState([]);
    const [groupsEvolution, setGroupsEvolution] = useState([]);
    const [engagement, setEngagement] = useState(null);
    const [trendingPosts, setTrendingPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const loadSocialData = async () => {
            try {
                const [postsRes, groupsRes, engageRes, trendRes] = await Promise.all([
                    axios.get('/admin/analytics/posts'),
                    axios.get('/admin/analytics/groups'),
                    axios.get('/admin/analytics/engagement'),
                    axios.get('/admin/analytics/social/trending')
                ]);
                setPostsEvolution(postsRes.data);
                setGroupsEvolution(groupsRes.data);
                setEngagement(engageRes.data);
                setTrendingPosts(trendRes.data);
            } catch (error) {
                console.error("Social load error", error);
            } finally {
                setLoading(false);
            }
        };
        loadSocialData();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadSocialData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleExport = () => {
        setIsExporting(true);
        setTimeout(() => {
            const headers = ['Auteur', 'Contenu', 'Likes', 'Commentaires', 'Vues', 'Date'];
            const rows = trendingPosts.map(p => [
                p.author_name,
                p.content.substring(0, 50).replace(/,/g, ' '),
                p.likes_count || 0,
                p.comments_count || 0,
                p.views_count || 0,
                new Date(p.created_at).toLocaleDateString()
            ]);

            const csvContent = [headers.join(';'), ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))].join('\n');
            const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.setAttribute('href', URL.createObjectURL(blob));
            link.setAttribute('download', `dynamique_sociale_brainet_${new Date().toISOString().slice(0, 10)}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setIsExporting(false);
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);
        }, 2000);
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Analyse spectrale du flux social...</p>
        </div>
    );

    const stats = [
        { label: 'Publications Totales', value: engagement?.total_posts || 0, icon: <Share2 />, color: '#8b5cf6', bg: '#f5f3ff' },
        { label: 'Interactions', value: (engagement?.total_likes || 0) + (engagement?.total_comments || 0), icon: <Heart />, color: '#ec4899', bg: '#fdf2f8' },
        { label: 'Taux d\'Engagement', value: `${engagement?.engagement_rate || 0}%`, icon: <Activity />, color: '#10b981', bg: '#ecfdf5' },
        { label: 'Nouveaux Groupes', value: groupsEvolution[groupsEvolution.length - 1]?.value || 0, icon: <Users />, color: '#3b82f6', bg: '#eff6ff' }
    ];

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <button
                        onClick={() => navigate(-1)}
                        style={{ background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontWeight: 700, cursor: 'pointer', marginBottom: '1rem', padding: 0 }}
                    >
                        <ArrowLeft size={18} /> Retour
                    </button>
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Dynamique Sociale</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Analyse de l'activité communautaire et viralité des flux.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        className="premium-btn"
                        style={{ padding: '0.75rem 1.25rem', opacity: isExporting ? 0.7 : 1, pointerEvents: isExporting ? 'none' : 'auto' }}
                        onClick={handleExport}
                    >
                        {isExporting ? (
                            <>
                                <div className="search-spinner-mini" style={{ width: '16px', height: '16px', borderTopColor: 'white' }}></div>
                                Export...
                            </>
                        ) : (
                            <>
                                <Download size={18} /> Rapport Viralité
                            </>
                        )}
                    </button>
                </div>
            </header>

            {/* QUICK METRICS */}
            <div className="stats-grid" style={{ marginBottom: '2.5rem' }}>
                {stats.map((s, i) => (
                    <div key={i} className="stat-card">
                        <div className="stat-header">
                            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
                            <span className="stat-label">{s.label}</span>
                        </div>
                        <div className="stat-value">{s.value}</div>
                    </div>
                ))}
            </div>

            <div className="charts-group" style={{ marginBottom: '2.5rem' }}>
                {/* POSTS EVOLUTION */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem' }}>Intensité du Flux (Volumes)</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Volume de nouvelles publications par mois.</p>
                        </div>
                        <div className="badge-hq" style={{ background: '#f5f3ff', color: '#8b5cf6' }}>SOCIAL FLUX</div>
                    </div>
                    <div style={{ width: '100%', height: 350 }}>
                        <ResponsiveContainer>
                            <BarChart data={postsEvolution}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: 'var(--shadow-pro)' }} />
                                <Bar dataKey="value" fill="#8b5cf6" radius={[6, 6, 0, 0]} barSize={40}>
                                    {postsEvolution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === postsEvolution.length - 1 ? '#8b5cf6' : '#c4b5fd'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* GROUPS GROWTH */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem' }}>Expansion des Communautés</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Création de nouveaux groupes et espaces.</p>
                        </div>
                        <div className="badge-hq" style={{ background: '#fdf2f8', color: '#ec4899' }}>COMMUNITY</div>
                    </div>
                    <div style={{ width: '100%', height: 350 }}>
                        <ResponsiveContainer>
                            <AreaChart data={groupsEvolution}>
                                <defs>
                                    <linearGradient id="groupGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ec4899" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: 'var(--shadow-pro)' }} />
                                <Area type="monotone" dataKey="value" stroke="#ec4899" strokeWidth={4} fillOpacity={1} fill="url(#groupGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* TRENDING POSTS */}
            <div className="data-table-container">
                <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Flame size={20} style={{ color: '#ef4444' }} />
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Flux en Temps Réel - Top Viralité</h3>
                    </div>
                    <div className="badge-hq" style={{ background: '#fef2f2', color: '#ef4444' }}>HOT CONTENT</div>
                </div>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '1.25rem 2rem' }}>Auteur & Publication</th>
                            <th>Métrique de Portée</th>
                            <th>Engagement Direct</th>
                            <th>Date du Flux</th>
                            <th style={{ textAlign: 'right', paddingRight: '2rem' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {trendingPosts.map(post => (
                            <tr key={post.id}>
                                <td style={{ padding: '1.5rem 2rem' }}>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--bg-tertiary)', overflow: 'hidden', flexShrink: 0 }}>
                                            {post.author_avatar ? (
                                                <img src={post.author_avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#8b5cf6', color: 'white', fontWeight: 800 }}>
                                                    {post.author_name?.[0]}
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{post.author_name}</div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                                                {post.content}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                                            <Eye size={14} style={{ color: 'var(--text-muted)' }} /> {post.views_count || 0}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 800, background: '#ecfdf5', padding: '2px 6px', borderRadius: '4px' }}>
                                            VUES
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: '15px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                                            <Heart size={14} style={{ color: '#ec4899' }} /> {post.likes_count || 0}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                                            <MessageSquare size={14} style={{ color: '#8b5cf6' }} /> {post.comments_count || 0}
                                        </div>
                                    </div>
                                </td>
                                <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                    {new Date(post.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                                </td>
                                <td style={{ textAlign: 'right', paddingRight: '2rem' }}>
                                    <button style={{ width: '36px', height: '36px', border: '1px solid var(--border-light)', background: 'white', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', cursor: 'pointer', float: 'right' }}>
                                        <MoreVertical size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* OVERLAY EXPORT */}
            {isExporting && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                    <div style={{ position: 'relative', marginBottom: '2rem' }}>
                        <div className="search-spinner-mini" style={{ width: '120px', height: '120px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: '#8b5cf6' }}></div>
                        <Activity size={48} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#8b5cf6' }} />
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>Audit de Viralité</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: '400px', textAlign: 'center', lineHeight: 1.6 }}>
                        Analyse spectrale des flux et extraction des vecteurs d'engagement communautaire...
                    </p>
                    <div style={{ marginTop: '2rem', width: '200px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div className="shimmer" style={{ width: '60%', height: '100%', background: 'linear-gradient(90deg, transparent, #8b5cf6, transparent)' }}></div>
                    </div>
                </div>
            )}

            {/* NOTIFICATION SUCCÈS */}
            {showSuccess && (
                <div className="fade-in" style={{ position: 'fixed', bottom: '2rem', right: '2rem', background: '#8b5cf6', color: 'white', padding: '1rem 2rem', borderRadius: '16px', boxShadow: 'var(--shadow-pro)', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 700, zIndex: 10000 }}>
                    <CheckCircle2 size={24} />
                    Rapport de viralité exporté
                </div>
            )}
        </div>
    );
};

export default SocialAnalytics;
