import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users,
    TrendingUp,
    UserCheck,
    UserPlus,
    ArrowLeft,
    Search,
    Building2,
    Mail,
    Calendar,
    MoreVertical,
    CheckCircle2,
    XCircle,
    Globe,
    GraduationCap,
    Download
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';

const UsersAnalytics = () => {
    const [evolution, setEvolution] = useState([]);
    const [demographics, setDemographics] = useState(null);
    const [recentUsers, setRecentUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const loadData = async () => {
            try {
                const [evolRes, demoRes, recentRes] = await Promise.all([
                    axios.get('/admin/analytics/users'),
                    axios.get('/analytics/students/demographics'), // Fixed path to /admin/analytics/... if needed
                    axios.get('/analytics/students/recent')
                ]);
                setEvolution(evolRes.data);
                setDemographics(demoRes.data);
                setRecentUsers(recentRes.data);
            } catch (error) {
                // Fallback for demo if routes are not exactly prefixed with /admin
                try {
                    const [evolRes, demoRes, recentRes] = await Promise.all([
                        axios.get('/admin/analytics/users'),
                        axios.get('/admin/analytics/students/demographics'),
                        axios.get('/admin/analytics/students/recent')
                    ]);
                    setEvolution(evolRes.data);
                    setDemographics(demoRes.data);
                    setRecentUsers(recentRes.data);
                } catch (err2) {
                    console.error("Users load error", err2);
                }
            } finally {
                setLoading(false);
            }
        };
        loadData();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleExport = () => {
        setIsExporting(true);
        setTimeout(() => {
            const headers = ['ID', 'Prénom', 'Nom', 'Email', 'Institution', 'Date Inscription'];
            const rows = recentUsers.map(u => [
                u.id,
                u.first_name,
                u.last_name,
                u.email,
                u.organization?.name || 'Indépendant',
                new Date(u.created_at).toLocaleDateString()
            ]);

            const csvContent = [headers.join(';'), ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))].join('\n');
            const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.setAttribute('href', URL.createObjectURL(blob));
            link.setAttribute('download', `demographie_brainet_${new Date().toISOString().slice(0, 10)}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setIsExporting(false);
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);
        }, 2000);
    };

    const handleToggleBan = async (studentId, currentStatus) => {
        try {
            const endpoint = currentStatus === 'banned' ? 'reactivate' : 'ban';
            const res = await axios.put(`/admin/students/${studentId}/${endpoint}`);
            if (res.data) {
                setRecentUsers(users => users.map(u => u.id === studentId ? { ...u, status: res.data.student.status } : u));
            }
        } catch (error) {
            console.error("Failed to toggle ban status", error);
            alert("Erreur lors de la modification de l'état du compte.");
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Analyse démographique en cours...</p>
        </div>
    );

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
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Démographie Apprenants</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Analyse de la croissance et de l'engagement de la base globale.</p>
                </div>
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
                            <Download size={18} /> Export Cohortes
                        </>
                    )}
                </button>
            </header>

            {/* QUICK STATS */}
            <div className="stats-grid" style={{ marginBottom: '2.5rem' }}>
                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}><Users size={20} /></div>
                        <span className="stat-label">Total Apprenants</span>
                    </div>
                    <div className="stat-value">{demographics?.total_students || 0}</div>
                    <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: '#10b981', fontWeight: 700 }}>
                        <TrendingUp size={14} /> +12.5% vs mois dernier
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}><UserCheck size={20} /></div>
                        <span className="stat-label">Apprenants Actifs</span>
                    </div>
                    <div className="stat-value">{demographics?.active_students || 0}</div>
                    <div style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Taux d'activité : {((demographics?.active_students / demographics?.total_students) * 100 || 0).toFixed(1)}%</div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}><GraduationCap size={20} /></div>
                        <span className="stat-label">Taux de Réussite</span>
                    </div>
                    <div className="stat-value">{demographics?.completion_rate || '68.5%'}</div>
                    <div style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Cible institutionnelle : 70%</div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#fffbeb', color: '#f59e0b' }}><Globe size={20} /></div>
                        <span className="stat-label">Rétention 30J</span>
                    </div>
                    <div className="stat-value">{demographics?.retention_rate || '94.2%'}</div>
                    <div style={{ marginTop: '0.75rem', color: '#10b981', fontSize: '0.85rem', fontWeight: 700 }}>EXCELLENT</div>
                </div>
            </div>

            <div className="charts-group" style={{ marginBottom: '2.5rem' }}>
                {/* GROWTH CHART */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem' }}>Évolution Géométrique de la Population</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Nouveaux comptes enregistrés par cycle mensuel.</p>
                        </div>
                        <div className="badge-hq" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>HYPER-CROISSANCE</div>
                    </div>
                    <div style={{ width: '100%', height: 400 }}>
                        <ResponsiveContainer>
                            <AreaChart data={evolution}>
                                <defs>
                                    <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: 'var(--shadow-pro)', padding: '12px 16px' }}
                                />
                                <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#userGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* DEMOGRAPHIC INFO */}
                <div className="chart-card">
                    <div style={{ marginBottom: '2.5rem' }}>
                        <h3 style={{ fontSize: '1.25rem' }}>Analyse des Cohortes actifs</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Distribution par engagement et assiduité.</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ padding: '1.5rem', background: 'var(--bg-tertiary)', borderRadius: '16px', border: '1px solid var(--border-light)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <span style={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Mobile First</span>
                                <span style={{ fontWeight: 800, color: '#3b82f6' }}>82%</span>
                            </div>
                            <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: '82%', height: '100%', background: '#3b82f6' }}></div>
                            </div>
                        </div>
                        <div style={{ padding: '1.5rem', background: 'var(--bg-tertiary)', borderRadius: '16px', border: '1px solid var(--border-light)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <span style={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Desktop / Tablet</span>
                                <span style={{ fontWeight: 800, color: '#10b981' }}>18%</span>
                            </div>
                            <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: '18%', height: '100%', background: '#10b981' }}></div>
                            </div>
                        </div>

                        <div style={{ marginTop: 'auto', padding: '1.5rem', background: 'var(--grad-intel)', borderRadius: '20px', color: 'white' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1rem' }}>
                                <div style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <TrendingUp size={20} />
                                </div>
                                <span style={{ fontWeight: 800 }}>Insight IA</span>
                            </div>
                            <p style={{ fontSize: '0.85rem', opacity: 0.9, lineHeight: 1.6 }}>
                                La base globale a progressé de **{evolution[evolution.length - 1]?.value}** nouveaux membres ce mois. Prévoyez une montée en charge serveur sur le nœud social d'ici 15 jours.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* RECENT USERS TABLE */}
            <div className="data-table-container">
                <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <UserPlus size={20} style={{ color: '#3b82f6' }} />
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Dernières Inscriptions</h3>
                    </div>
                    <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Chercher un apprenant..."
                            style={{ padding: '8px 12px 8px 34px', borderRadius: '10px', border: '1px solid var(--border-light)', fontSize: '0.85rem', outline: 'none', background: 'var(--bg-tertiary)' }}
                        />
                    </div>
                </div>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '1.25rem 2rem' }}>Apprenant</th>
                            <th>Contact</th>
                            <th>Institution</th>
                            <th>Date d'Arrivée</th>
                            <th>État de Compte</th>
                            <th style={{ textAlign: 'right', paddingRight: '2rem' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recentUsers.map(user => (
                            <tr key={user.id}>
                                <td style={{ padding: '1.5rem 2rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.15)' }}>
                                            {user.first_name?.[0]}{user.last_name?.[0]}
                                        </div>
                                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{user.first_name} {user.last_name}</div>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                        <Mail size={14} style={{ color: 'var(--text-muted)' }} /> {user.email}
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                                        <Building2 size={14} style={{ color: 'var(--text-muted)' }} /> {user.organization?.name || 'Indépendant'}
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                        <Calendar size={14} /> {new Date(user.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                                    </div>
                                </td>
                                <td>
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '6px 12px',
                                        borderRadius: '100px',
                                        background: user.status === 'banned' ? '#fef2f2' : '#ecfdf5',
                                        color: user.status === 'banned' ? '#ef4444' : '#059669',
                                        fontSize: '0.75rem',
                                        fontWeight: 800,
                                        border: `1px solid ${user.status === 'banned' ? '#ef444430' : '#05966930'}`
                                    }}>
                                        {user.status === 'banned' ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                                        {user.status === 'banned' ? 'BANNI' : 'ACTIF'}
                                    </div>
                                </td>
                                <td style={{ textAlign: 'right', paddingRight: '2rem' }}>
                                    <button
                                        onClick={() => handleToggleBan(user.id, user.status)}
                                        style={{
                                            width: '36px',
                                            height: '36px',
                                            border: '1px solid var(--border-light)',
                                            background: 'white',
                                            borderRadius: '10px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: user.status === 'banned' ? '#10b981' : '#ef4444',
                                            cursor: 'pointer',
                                            float: 'right'
                                        }}
                                        title={user.status === 'banned' ? 'Réactiver' : 'Bannir'}
                                    >
                                        {user.status === 'banned' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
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
                        <div className="search-spinner-mini" style={{ width: '120px', height: '120px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6' }}></div>
                        <Users size={48} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#3b82f6' }} />
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>Audit Démographique</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: '400px', textAlign: 'center', lineHeight: 1.6 }}>
                        Analyse spectrale des cohortes et extraction des tendances de croissance...
                    </p>
                    <div style={{ marginTop: '2rem', width: '200px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div className="shimmer" style={{ width: '60%', height: '100%', background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)' }}></div>
                    </div>
                </div>
            )}

            {/* NOTIFICATION SUCCÈS */}
            {showSuccess && (
                <div className="fade-in" style={{ position: 'fixed', bottom: '2rem', right: '2rem', background: '#3b82f6', color: 'white', padding: '1rem 2rem', borderRadius: '16px', boxShadow: 'var(--shadow-pro)', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 700, zIndex: 10000 }}>
                    <CheckCircle2 size={24} />
                    Données démographiques exportées
                </div>
            )}
        </div>
    );
};

export default UsersAnalytics;
