import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    GraduationCap,
    BookOpen,
    Award,
    TrendingUp,
    ArrowLeft,
    Clock,
    CheckCircle2,
    Zap,
    Target,
    Layers,
    MoreVertical,
    Download,
    BarChart3,
    BookMarked,
    Users
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { useNavigate } from 'react-router-dom';

const CoursesAnalytics = () => {
    const [evolution, setEvolution] = useState([]);
    const [topCourses, setTopCourses] = useState([]);
    const [recentEnrollments, setRecentEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const loadPedaData = async () => {
            try {
                const [evolRes, topRes, recentRes] = await Promise.all([
                    axios.get('/admin/analytics/enrollments'),
                    axios.get('/admin/analytics/courses/top'),
                    axios.get('/admin/analytics/enrollments/recent')
                ]);
                setEvolution(evolRes.data);
                setTopCourses(topRes.data);
                setRecentEnrollments(recentRes.data);
            } catch (error) {
                console.error("Pedagogical load error", error);
            } finally {
                setLoading(false);
            }
        };
        loadPedaData();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadPedaData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleExport = () => {
        setIsExporting(true);
        setTimeout(() => {
            const headers = ['Apprenant', 'Cours', 'Date Inscription', 'Statut'];
            const rows = recentEnrollments.map(e => [
                `${e.student?.first_name} ${e.student?.last_name}`,
                e.course?.title,
                new Date(e.created_at).toLocaleDateString(),
                e.status
            ]);

            const csvContent = [headers.join(';'), ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))].join('\n');
            const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.setAttribute('href', URL.createObjectURL(blob));
            link.setAttribute('download', `rapport_pedagogique_brainet_${new Date().toISOString().slice(0, 10)}.csv`);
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
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Audit de l'engagement pédagogique...</p>
        </div>
    );

    const stats = [
        { label: 'Cours Actifs', value: topCourses.length, icon: <BookOpen />, color: '#10b981', bg: '#ecfdf5' },
        { label: 'Total Inscriptions', value: evolution.reduce((acc, curr) => acc + curr.value, 0), icon: <Users />, color: '#3b82f6', bg: '#eff6ff' },
        { label: 'Taux de Complétion', value: '78.5%', icon: <Target />, color: '#f59e0b', bg: '#fffbeb' },
        { label: 'Certifications', value: '142', icon: <Award />, color: '#7c3aed', bg: '#f5f3ff' }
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
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Engagement Pédagogique</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Suivi de l'évolution des apprentissages et des certifications.</p>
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
                                <Download size={18} /> Rapport académique
                            </>
                        )}
                    </button>
                </div>
            </header>

            {/* QUICK KPI GRID */}
            <div className="stats-grid" style={{ marginBottom: '2.5rem' }}>
                {stats.map((s, i) => (
                    <div key={i} className="stat-card">
                        <div className="stat-header">
                            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
                            <span className="stat-label">{s.label}</span>
                        </div>
                        <div className="stat-value">{s.value}</div>
                        <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: '#10b981', fontWeight: 800 }}>
                            <TrendingUp size={12} /> Tendance Positive
                        </div>
                    </div>
                ))}
            </div>

            <div className="charts-group" style={{ marginBottom: '2.5rem' }}>
                {/* ENROLLMENT EVOLUTION */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem' }}>Flux d'Acquisition de Compétences</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Volume de nouvelles inscriptions par mois.</p>
                        </div>
                        <div className="badge-hq" style={{ background: '#ecfdf5', color: '#10b981' }}>ACADÉMIQUE</div>
                    </div>
                    <div style={{ width: '100%', height: 350 }}>
                        <ResponsiveContainer>
                            <AreaChart data={evolution}>
                                <defs>
                                    <linearGradient id="pedaGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: 'var(--shadow-pro)' }} />
                                <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#pedaGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* TOP COURSES BAR CHART */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem' }}>Palmarès des Formations</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Cours générant le plus d'engagement (Inscriptions).</p>
                        </div>
                        <div className="badge-hq" style={{ background: '#fefce8', color: '#ca8a04' }}>POPULAIRE</div>
                    </div>
                    <div style={{ width: '100%', height: 350 }}>
                        <ResponsiveContainer>
                            <BarChart data={topCourses.slice(0, 5)} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="title" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} width={120} />
                                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-pro)' }} />
                                <Bar dataKey="enrollments" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={24} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* RECENT ENROLLMENTS TABLE */}
            <div className="data-table-container">
                <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <BookMarked size={20} style={{ color: '#10b981' }} />
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Dernières Inscriptions aux Parcours</h3>
                    </div>
                    <div className="badge-hq" style={{ background: '#eff6ff', color: '#2563eb' }}>LIVE TRAINING</div>
                </div>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '1.25rem 2rem' }}>Apprenant</th>
                            <th>Formation Cible</th>
                            <th>Date d'Inscription</th>
                            <th>État de Progression</th>
                            <th style={{ textAlign: 'right', paddingRight: '2rem' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recentEnrollments.map(enroll => (
                            <tr key={enroll.id}>
                                <td style={{ padding: '1.5rem 2rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', color: '#10b981' }}>
                                            {enroll.student?.first_name?.[0]}{enroll.student?.last_name?.[0]}
                                        </div>
                                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{enroll.student?.first_name} {enroll.student?.last_name}</div>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                                        {enroll.course?.title}
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                        <Clock size={14} /> {new Date(enroll.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '100px', background: enroll.status === 'active' ? '#ecfdf5' : '#fef2f2', color: enroll.status === 'active' ? '#059669' : '#ef4444', fontSize: '0.7rem', fontWeight: 800 }}>
                                        {enroll.status === 'active' ? <Zap size={10} /> : <Clock size={10} />}
                                        {enroll.status.toUpperCase()}
                                    </div>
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
                        <div className="search-spinner-mini" style={{ width: '120px', height: '120px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: '#10b981' }}></div>
                        <GraduationCap size={48} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#10b981' }} />
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>Audit Pédagogique</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: '400px', textAlign: 'center', lineHeight: 1.6 }}>
                        Compilation des données d'apprentissage et certification des parcours académiques...
                    </p>
                    <div style={{ marginTop: '2rem', width: '200px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div className="shimmer" style={{ width: '60%', height: '100%', background: 'linear-gradient(90deg, transparent, #10b981, transparent)' }}></div>
                    </div>
                </div>
            )}

            {/* NOTIFICATION SUCCÈS */}
            {showSuccess && (
                <div className="fade-in" style={{ position: 'fixed', bottom: '2rem', right: '2rem', background: '#10b981', color: 'white', padding: '1rem 2rem', borderRadius: '16px', boxShadow: 'var(--shadow-pro)', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 700, zIndex: 10000 }}>
                    <CheckCircle2 size={24} />
                    Rapport pédagogique exporté
                </div>
            )}
        </div>
    );
};

export default CoursesAnalytics;
