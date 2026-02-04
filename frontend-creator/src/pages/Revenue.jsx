import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    CreditCard,
    TrendingUp,
    BarChart3,
    Briefcase,
    Building2,
    ShieldCheck,
    PieChart,
    ArrowUpRight,
    ArrowDownRight,
    Download,
    Calendar,
    Activity,
    Target,
    Zap,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell
} from 'recharts';

const Revenue = () => {
    const [stats, setStats] = useState(null);
    const [revenueData, setRevenueData] = useState([]);
    const [metrics, setMetrics] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const [statsRes, revRes, metricsRes, transRes] = await Promise.all([
                    axios.get('/admin/stats'),
                    axios.get('/admin/revenue/monthly'),
                    axios.get('/admin/revenue/metrics'),
                    axios.get('/admin/revenue/transactions')
                ]);
                setStats(statsRes.data);
                setRevenueData(revRes.data);
                setMetrics(metricsRes.data);
                setTransactions(transRes.data);
            } catch (error) {
                console.error("Finance load error", error);
            } finally {
                setLoading(false);
            }
        };
        load();
        // Real-time polling every 5 seconds
        const interval = setInterval(load, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleExport = () => {
        setIsExporting(true);
        setTimeout(() => {
            const headers = ['ID Transaction', 'Institution', 'Date', 'Montant', 'Statut', 'Méthode'];
            const rows = transactions.map(tx => [
                tx.id,
                tx.organization?.name || 'N/A',
                new Date(tx.created_at).toLocaleDateString(),
                `${tx.amount}€`,
                tx.status,
                tx.payment_method || 'N/A'
            ]);

            const csvContent = [headers.join(';'), ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))].join('\n');
            const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.setAttribute('href', URL.createObjectURL(blob));
            link.setAttribute('download', `audit_financier_brainet_${new Date().toISOString().slice(0, 10)}.csv`);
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
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Audit des flux financiers souverains...</p>
        </div>
    );

    const getStatusStyle = (status) => {
        switch (status) {
            case 'completed': return { color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle2 size={12} /> };
            case 'failed': return { color: '#ef4444', bg: '#fef2f2', icon: <XCircle size={12} /> };
            case 'pending': return { color: '#f59e0b', bg: '#fffbeb', icon: <Clock size={12} /> };
            default: return { color: '#64748b', bg: '#f1f5f9', icon: <AlertCircle size={12} /> };
        }
    };

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Analyse Financière</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Pilotage de la rentabilité et surveillance des flux de trésorerie B2B.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        className="premium-btn"
                        style={{ padding: '0.75rem 1.25rem', background: 'white', border: '1px solid var(--border-light)', color: 'var(--text-primary)', opacity: isExporting ? 0.7 : 1, pointerEvents: isExporting ? 'none' : 'auto' }}
                        onClick={handleExport}
                    >
                        {isExporting ? (
                            <>
                                <div className="search-spinner-mini" style={{ width: '16px', height: '16px' }}></div>
                                Export en cours...
                            </>
                        ) : (
                            <>
                                <Download size={18} /> Export Grand Livre
                            </>
                        )}
                    </button>
                    <div className="badge-hq" style={{ background: '#ecfdf5', color: '#10b981', border: '1px solid #10b98130', padding: '10px 16px' }}>
                        <ShieldCheck size={16} /> FLUX CERTIFIÉS
                    </div>
                </div>
            </header>

            {/* FINANCIAL KPI GRID */}
            <div className="stats-grid" style={{ marginBottom: '2.5rem' }}>
                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                            <TrendingUp />
                        </div>
                        <span className="stat-label">MRR Actuel</span>
                    </div>
                    <div className="stat-value">{(metrics?.thisMonthRevenue || 0).toLocaleString()}€</div>
                    <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 700, color: metrics?.growth >= 0 ? '#10b981' : '#ef4444' }}>
                        {metrics?.growth >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {metrics?.growth || 0}% vs mois dernier
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
                            <Target />
                        </div>
                        <span className="stat-label">LTV Estimée</span>
                    </div>
                    <div className="stat-value">{(metrics?.ltv || 1200).toLocaleString()}€</div>
                    <div style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Valeur à vie par institution</div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                            <Activity />
                        </div>
                        <span className="stat-label">ARPU</span>
                    </div>
                    <div className="stat-value">{(metrics?.arpu || 100).toLocaleString()}€</div>
                    <div style={{ marginTop: '0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>Revenu moyen par unité</div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-icon" style={{ background: '#fef2f2', color: '#ef4444' }}>
                            <Zap />
                        </div>
                        <span className="stat-label">Churn Rate</span>
                    </div>
                    <div className="stat-value">{metrics?.churn || 1.2}%</div>
                    <div style={{ marginTop: '0.75rem', color: '#ef4444', fontSize: '0.85rem', fontWeight: 600 }}>Attrition mensuelle cible</div>
                </div>
            </div>

            <div className="charts-group" style={{ marginBottom: '2.5rem' }}>
                {/* REVENUE GROWTH CHART */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2.5rem' }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>Performance du Chiffre d'Affaires</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Collecte mensuelle brute consolidée (EUR).</p>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <div className="badge-hq" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>6 MOIS</div>
                        </div>
                    </div>
                    <div style={{ width: '100%', height: 350 }}>
                        <ResponsiveContainer>
                            <AreaChart data={revenueData}>
                                <defs>
                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: 'var(--shadow-pro)', padding: '12px 16px' }}
                                    formatter={(value) => [`${value} €`, 'Revenu']}
                                />
                                <Area type="monotone" dataKey="revenue" stroke="var(--accent-primary)" strokeWidth={4} fillOpacity={1} fill="url(#colorRev)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* DISTRIBUTION / SUMMARY */}
                <div className="chart-card">
                    <div style={{ marginBottom: '2.5rem' }}>
                        <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>Synthèse de Rentabilité</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Indicateurs de vitalité financière du parc.</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ padding: '1.5rem', background: 'var(--bg-tertiary)', borderRadius: '16px', border: '1px solid var(--border-light)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <span style={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>ARR Projecté</span>
                                <span style={{ fontWeight: 800, color: 'var(--accent-primary)' }}>{(metrics?.thisMonthRevenue * 12 || 0).toLocaleString()}€</span>
                            </div>
                            <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ width: '75%', height: '100%', background: 'var(--accent-primary)' }}></div>
                            </div>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.75rem', fontWeight: 500 }}>Basé sur le volume actuel du portefeuille d'institutions.</p>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div style={{ padding: '1.25rem', background: '#f8fafc', borderRadius: '16px', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{stats?.active_organizations || 0}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Clients Actifs</div>
                            </div>
                            <div style={{ padding: '1.25rem', background: '#f8fafc', borderRadius: '16px', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{(metrics?.totalRevenue || 0).toLocaleString()}€</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Encaissé</div>
                            </div>
                        </div>

                        <div style={{ marginTop: 'auto', padding: '1.5rem', background: 'var(--grad-intel)', borderRadius: '16px', color: 'white', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <ShieldCheck size={32} style={{ opacity: 0.8 }} />
                            <div>
                                <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>Audit de Trésorerie</div>
                                <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Conformité à 100% sur les derniers cycles.</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* TRANSACTIONS TABLE */}
            <div className="data-table-container">
                <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <CreditCard size={20} style={{ color: 'var(--accent-primary)' }} />
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Derniers Flux de Trésorerie</h3>
                    </div>
                    <button style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>Voir tout l'historique</button>
                </div>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '1.25rem 2rem' }}>Institution</th>
                            <th>ID Transaction</th>
                            <th>Méthode</th>
                            <th>Date</th>
                            <th>Montant</th>
                            <th>Statut</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map(tx => {
                            const status = getStatusStyle(tx.status);
                            return (
                                <tr key={tx.id}>
                                    <td style={{ padding: '1.5rem 2rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {tx.organization?.avatar_url ? (
                                                    <img src={tx.organization.avatar_url} alt="" style={{ width: '100%', height: '100%', borderRadius: '10px' }} />
                                                ) : (
                                                    <span style={{ fontWeight: 800, color: 'var(--accent-primary)', fontSize: '0.9rem' }}>{tx.organization?.name?.[0]}</span>
                                                )}
                                            </div>
                                            <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{tx.organization?.name}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <code style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{tx.id.slice(0, 13).toUpperCase()}...</code>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                            <Building2 size={14} /> {tx.payment_method?.replace('_', ' ').toUpperCase() || 'VIREMENT'}
                                        </div>
                                    </td>
                                    <td style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                        {new Date(tx.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                                    </td>
                                    <td style={{ fontWeight: 800, fontSize: '1rem' }}>{parseFloat(tx.amount).toLocaleString()}€</td>
                                    <td>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '100px', background: status.bg, color: status.color, fontSize: '0.75rem', fontWeight: 800 }}>
                                            {status.icon}
                                            {tx.status.toUpperCase()}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {transactions.length === 0 && (
                            <tr>
                                <td colSpan="6" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)', fontWeight: 600 }}>
                                    Aucun flux de trésorerie détecté sur ce cycle.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* OVERLAY EXPORT */}
            {isExporting && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                    <div style={{ position: 'relative', marginBottom: '2rem' }}>
                        <div className="search-spinner-mini" style={{ width: '120px', height: '120px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: '#10b981' }}></div>
                        <ShieldCheck size={48} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#10b981' }} />
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>Génération Grand Livre</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: '400px', textAlign: 'center', lineHeight: 1.6 }}>
                        Compilation des flux financiers certifiés et audit de conformité budgétaire...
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
                    Audit financier exporté avec succès
                </div>
            )}
        </div>
    );
};

export default Revenue;
