import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users,
    ShieldAlert,
    Search,
    CheckCircle2,
    XCircle,
    History,
    ShieldCheck,
    AlertTriangle,
    Mail,
    Building2,
    ArrowLeftRight
} from 'lucide-react';

const Moderation = () => {
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('all'); // all, students, organizations

    useEffect(() => {
        loadAccounts();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadAccounts, 5000);
        return () => clearInterval(interval);
    }, []);

    const loadAccounts = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/admin/accounts');
            setAccounts(res.data);
        } catch (error) {
            console.error("Error loading accounts", error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleBan = async (id, type, currentStatus) => {
        try {
            const isOrg = type === 'organization';
            const endpoint = isOrg
                ? (currentStatus === 'active' ? 'suspend' : 'reactivate')
                : (currentStatus === 'banned' ? 'reactivate' : 'ban');

            const route = isOrg ? `/admin/organizations/${id}/${endpoint}` : `/admin/students/${id}/${endpoint}`;
            const res = await axios.put(route);

            if (res.data) {
                // Update local state
                setAccounts(prev => prev.map(acc => {
                    if (acc.id === id && acc.type === type) {
                        const newStatus = isOrg ? res.data.organization.status : res.data.student.status;
                        return { ...acc, status: newStatus };
                    }
                    return acc;
                }));
            }
        } catch (error) {
            console.error("Ban toggle failed", error);
            alert("Erreur lors de la modification du statut.");
        }
    };

    const filteredAccounts = accounts.filter(acc => {
        const matchesSearch =
            acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            acc.email.toLowerCase().includes(searchTerm.toLowerCase());

        if (filter === 'all') return matchesSearch;
        if (filter === 'students') return matchesSearch && acc.type === 'student';
        if (filter === 'organizations') return matchesSearch && acc.type === 'organization';
        return matchesSearch;
    });

    const activeAccounts = filteredAccounts.filter(acc => acc.status === 'active');
    const bannedAccounts = filteredAccounts.filter(acc => acc.status === 'banned' || acc.status === 'suspended' || acc.status === 'rejected');

    if (loading) return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Initialisation du module de sécurité...</p>
        </div>
    );

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Gestion du Périmètre</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Contrôle d'accès et audit de sécurité des comptes Brainet.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                        <ShieldCheck size={18} color="#10b981" />
                        <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>MODÉRATION ACTIVE</span>
                    </div>
                </div>
            </header>

            {/* SEARCH & FILTER BAR */}
            <div className="chart-card" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Rechercher par nom ou email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '14px 14px 14px 48px',
                                borderRadius: '16px',
                                border: '1px solid var(--border-light)',
                                background: 'var(--bg-tertiary)',
                                fontSize: '1rem',
                                outline: 'none'
                            }}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-tertiary)', padding: '4px', borderRadius: '12px' }}>
                        <button
                            onClick={() => setFilter('all')}
                            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: filter === 'all' ? 'white' : 'transparent', fontWeight: 700, cursor: 'pointer', boxShadow: filter === 'all' ? 'var(--shadow-sm)' : 'none' }}
                        >
                            Tous
                        </button>
                        <button
                            onClick={() => setFilter('students')}
                            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: filter === 'students' ? 'white' : 'transparent', fontWeight: 700, cursor: 'pointer', boxShadow: filter === 'students' ? 'var(--shadow-sm)' : 'none' }}
                        >
                            Étudiants
                        </button>
                        <button
                            onClick={() => setFilter('organizations')}
                            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: filter === 'organizations' ? 'white' : 'transparent', fontWeight: 700, cursor: 'pointer', boxShadow: filter === 'organizations' ? 'var(--shadow-sm)' : 'none' }}
                        >
                            Institutions
                        </button>
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: searchTerm ? '1fr 1fr' : '1fr', gap: '2rem' }}>
                {/* SEARCH RESULTS (ACTIVE) - ONLY SHOW WHEN SEARCHING */}
                {searchTerm && (
                    <div className="chart-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                            <div>
                                <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <Search size={20} color="var(--accent-primary)" />
                                    Résultats de Recherche
                                </h3>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Comptes actifs correspondant à votre recherche.</p>
                            </div>
                            <div className="badge-hq" style={{ background: '#ecfdf5', color: '#10b981' }}>{activeAccounts.length} TROUVÉS</div>
                        </div>

                        <div style={{ display: 'grid', gap: '12px' }}>
                            {activeAccounts.length > 0 ? activeAccounts.map(acc => (
                                <div key={`${acc.type}-${acc.id}`} className="stat-card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--bg-tertiary)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-light)' }}>
                                            {acc.avatar_url ? (
                                                <img src={acc.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                acc.type === 'organization' ? <Building2 size={20} color="var(--accent-primary)" /> : <Users size={20} color="var(--accent-primary)" />
                                            )}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{acc.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Mail size={12} /> {acc.email}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleToggleBan(acc.id, acc.type, acc.status)}
                                        className="premium-btn btn-danger"
                                        style={{
                                            padding: '8px 16px',
                                            fontSize: '0.75rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            minWidth: '110px',
                                            justifyContent: 'center',
                                            background: '#fef2f2',
                                            color: '#ef4444',
                                            border: '1px solid #fee2e2'
                                        }}
                                    >
                                        <XCircle size={14} /> Bannir
                                    </button>
                                </div>
                            )) : (
                                <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--bg-tertiary)', borderRadius: '20px', border: '1px dashed var(--border-pro)' }}>
                                    <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Aucun compte actif trouvé.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* BAN HISTORY */}
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <History size={20} color="#ef4444" />
                                Historique des Sanctions
                            </h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Comptes bannis ou suspendus du réseau.</p>
                        </div>
                        <div className="badge-hq" style={{ background: '#fef2f2', color: '#ef4444' }}>{bannedAccounts.length} RESTREINTS</div>
                    </div>

                    <div style={{ display: 'grid', gap: '12px' }}>
                        {bannedAccounts.length > 0 ? bannedAccounts.map(acc => (
                            <div key={`${acc.type}-${acc.id}`} className="stat-card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #ef4444' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#fef2f2', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #fee2e2' }}>
                                        {acc.avatar_url ? (
                                            <img src={acc.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(100%)' }} />
                                        ) : (
                                            <ShieldAlert size={20} color="#ef4444" />
                                        )}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#64748b' }}>{acc.name}</div>
                                        <div style={{ fontSize: '0.7rem', color: '#ef4444', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            {acc.status === 'banned' ? 'Banni Définitif' : 'Suspension Temporaire'}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleToggleBan(acc.id, acc.type, acc.status)}
                                    className="premium-btn"
                                    style={{
                                        padding: '8px 16px',
                                        fontSize: '0.75rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        minWidth: '110px',
                                        justifyContent: 'center',
                                        background: '#ecfdf5',
                                        color: '#10b981',
                                        borderColor: '#dcfce7'
                                    }}
                                >
                                    <ArrowLeftRight size={14} /> Restaurer
                                </button>
                            </div>
                        )) : (
                            <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--bg-tertiary)', borderRadius: '20px', border: '1px dashed var(--border-pro)' }}>
                                <ShieldCheck size={40} color="var(--text-muted)" style={{ marginBottom: '1rem', opacity: 0.3 }} />
                                <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Aucune sanction enregistrée.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Moderation;
