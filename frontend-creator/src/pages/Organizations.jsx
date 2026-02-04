import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Building2,
    Search,
    Mail,
    Phone,
    Calendar,
    Copy,
    ChevronRight,
    Trash2,
    ShieldAlert,
    Filter,
    Download,
    Users,
    CreditCard,
    TrendingUp,
    MoreVertical,
    CheckCircle2,
    AlertCircle,
    XCircle,
    Globe
} from 'lucide-react';

const Organizations = () => {
    const [organizations, setOrganizations] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [copiedId, setCopiedId] = useState(null);
    const [showSuccess, setShowSuccess] = useState(false);

    useEffect(() => {
        const loadOrgs = async () => {
            try {
                const res = await axios.get('/admin/organizations');
                setOrganizations(res.data.organizations);
                setFiltered(res.data.organizations);
            } catch (error) {
                console.error("Failed to load organizations", error);
            } finally {
                setLoading(false);
            }
        };
        loadOrgs();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadOrgs, 5000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        let result = organizations;
        if (statusFilter !== 'all') {
            result = result.filter(o => o.status === statusFilter);
        }
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            result = result.filter(o =>
                o.name.toLowerCase().includes(lower) ||
                o.email.toLowerCase().includes(lower) ||
                (o.siret && o.siret.includes(lower))
            );
        }
        setFiltered(result);
    }, [searchTerm, statusFilter, organizations]);

    const handleCopy = (id, code) => {
        navigator.clipboard.writeText(code);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleExport = () => {
        setIsExporting(true);

        // Simuler une génération de rapport complexe "pro"
        setTimeout(() => {
            const headers = ['Nom', 'Email', 'SIRET', 'Code Accès', 'Apprenants', 'Revenu Total', 'Statut', 'Date Création'];
            const rows = filtered.map(o => [
                o.name,
                o.email,
                o.siret || 'N/A',
                o.access_code,
                o.studentCount || 0,
                `${o.totalRevenue || 0}€`,
                o.status,
                new Date(o.created_at).toLocaleDateString()
            ]);

            const csvContent = [
                headers.join(';'),
                ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
            ].join('\n');

            const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `audit_brainet_elite_${new Date().toISOString().slice(0, 10)}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setIsExporting(false);
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);
        }, 2000);
    };

    const handleToggleStatus = async (orgId, currentStatus) => {
        try {
            const endpoint = currentStatus === 'active' ? 'suspend' : 'reactivate';
            const res = await axios.put(`/admin/organizations/${orgId}/${endpoint}`);
            if (res.data) {
                setOrganizations(orgs => orgs.map(o => o.id === orgId ? { ...o, status: res.data.organization.status } : o));
            }
        } catch (error) {
            console.error("Failed to update status", error);
            alert("Erreur lors de la mise à jour du statut.");
        }
    };

    const handleDelete = async (orgId) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette entité ? Toutes les données associées seront perdues.")) return;
        try {
            await axios.delete(`/admin/organizations/${orgId}`);
            setOrganizations(orgs => orgs.filter(o => o.id !== orgId));
        } catch (error) {
            console.error("Failed to delete organization", error);
            alert("Erreur lors de la suppression.");
        }
    };

    const getStatusInfo = (status) => {
        switch (status) {
            case 'active':
                return {
                    label: 'CERTIFIÉ',
                    color: '#10b981',
                    bg: '#ecfdf5',
                    icon: <CheckCircle2 size={14} />
                };
            case 'pending':
                return {
                    label: 'EN AUDIT',
                    color: '#f59e0b',
                    bg: '#fffbeb',
                    icon: <AlertCircle size={14} />
                };
            case 'suspended':
                return {
                    label: 'SUSPENDU',
                    color: '#ef4444',
                    bg: '#fef2f2',
                    icon: <XCircle size={14} />
                };
            default:
                return {
                    label: 'INCONNU',
                    color: '#64748b',
                    bg: '#f1f5f9',
                    icon: <Globe size={14} />
                };
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Synchronisation de l'annuaire institutionnel...</p>
        </div>
    );

    const stats = {
        total: organizations.length,
        active: organizations.filter(o => o.status === 'active').length,
        pending: organizations.filter(o => o.status === 'pending').length,
        revenue: organizations.reduce((acc, o) => acc + (o.totalRevenue || 0), 0)
    };

    return (
        <div className="fade-in">
            {/* HEADER & TOP STATS */}
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Annuaire Institutionnel</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Gestion du parc académique et audit de conformité de l'infrastructure.</p>
                </div>
                <button
                    className="premium-btn"
                    style={{ padding: '0.75rem 1.25rem', opacity: isExporting ? 0.7 : 1, pointerEvents: isExporting ? 'none' : 'auto' }}
                    onClick={handleExport}
                >
                    {isExporting ? (
                        <>
                            <div className="search-spinner-mini" style={{ width: '16px', height: '16px', borderTopColor: 'white' }}></div>
                            Audit en cours...
                        </>
                    ) : (
                        <>
                            <Download size={18} /> Exporter l'Audit
                        </>
                    )}
                </button>
            </header>

            <div className="stats-grid" style={{ marginBottom: '2.5rem' }}>
                <div className="stat-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div style={{ width: '36px', height: '36px', background: '#eff6ff', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                            <Building2 size={18} />
                        </div>
                        <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#059669', background: '#ecfdf5', padding: '2px 6px', borderRadius: '6px' }}>+24%</div>
                    </div>
                    <div className="stat-value">{stats.total}</div>
                    <div className="stat-label" style={{ fontSize: '0.75rem', marginTop: '4px' }}>Entités Répertoriées</div>
                </div>

                <div className="stat-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div style={{ width: '36px', height: '36px', background: '#ecfdf5', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
                            <CheckCircle2 size={18} />
                        </div>
                        <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#10b981', background: '#ecfdf5', padding: '2px 6px', borderRadius: '6px' }}>STABLE</div>
                    </div>
                    <div className="stat-value">{stats.active}</div>
                    <div className="stat-label" style={{ fontSize: '0.75rem', marginTop: '4px' }}>Nœuds Certifiés</div>
                </div>

                <div className="stat-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div style={{ width: '36px', height: '36px', background: '#eff6ff', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                            <Users size={18} />
                        </div>
                        <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#2563eb', background: '#eff6ff', padding: '2px 6px', borderRadius: '6px' }}>LIVE</div>
                    </div>
                    <div className="stat-value">{organizations.reduce((acc, o) => acc + (o.studentCount || 0), 0)}</div>
                    <div className="stat-label" style={{ fontSize: '0.75rem', marginTop: '4px' }}>Population Active</div>
                </div>

                <div className="stat-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div style={{ width: '36px', height: '36px', background: '#f5f3ff', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed' }}>
                            <CreditCard size={18} />
                        </div>
                        <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#7c3aed', background: '#f5f3ff', padding: '2px 6px', borderRadius: '6px' }}>MRR</div>
                    </div>
                    <div className="stat-value">{stats.revenue.toLocaleString()}€</div>
                    <div className="stat-label" style={{ fontSize: '0.75rem', marginTop: '4px' }}>Flux Financier (Brut)</div>
                </div>
            </div>

            {/* FILTERS & SEARCH */}
            <div style={{ background: 'white', padding: '1.5rem', borderRadius: 'var(--radius-pro-md)', border: '1px solid var(--border-light)', marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'center', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                    <Search style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={18} />
                    <input
                        type="text"
                        placeholder="Identifier une entité, un SIRET ou un administrateur..."
                        style={{ width: '100%', padding: '12px 12px 12px 48px', borderRadius: '12px', border: '1px solid var(--border-light)', outline: 'none', fontSize: '0.95rem', background: 'var(--bg-tertiary)', transition: '0.2s' }}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div style={{ display: 'flex', gap: '8px', padding: '4px', background: 'var(--bg-tertiary)', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                    {['all', 'active', 'pending', 'suspended'].map(s => (
                        <button
                            key={s}
                            onClick={() => setStatusFilter(s)}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                border: 'none',
                                background: statusFilter === s ? 'white' : 'transparent',
                                color: statusFilter === s ? 'var(--accent-primary)' : 'var(--text-muted)',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                                transition: '0.2s',
                                boxShadow: statusFilter === s ? 'var(--shadow-sm)' : 'none'
                            }}
                        >
                            {s === 'all' ? 'Toutes' : s === 'active' ? 'Certifiées' : s === 'pending' ? 'En Audit' : 'Suspendues'}
                        </button>
                    ))}
                </div>

                <div style={{ height: '32px', width: '1px', background: 'var(--border-light)' }}></div>

                <button style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'white', color: 'var(--text-secondary)', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}>
                    <Filter size={16} /> Filtres Avancés
                </button>
            </div>

            {/* MAIN DATA TABLE */}
            <div className="data-table-container">
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ padding: '1.25rem 2rem' }}>Institution & Identifiant</th>
                            <th>Admin & Contact</th>
                            <th>Population</th>
                            <th>Clé d'Accès</th>
                            <th>État & Conformité</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(org => {
                            const status = getStatusInfo(org.status);
                            return (
                                <tr key={org.id} style={{ transition: '0.2s' }}>
                                    <td style={{ padding: '1.5rem 2rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--grad-intel)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem', boxShadow: '0 4px 12px rgba(0, 43, 103, 0.15)' }}>
                                                {org.avatar_url ? <img src={org.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }} /> : org.name[0]}
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>{org.name}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                                    <ShieldAlert size={12} /> SIRET: {org.siret || 'Non renseigné'}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 600 }}>
                                                <Mail size={14} style={{ color: 'var(--text-muted)' }} /> {org.email}
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                <Phone size={14} /> {org.phone || 'Aucun contact'}
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--accent-primary)' }}>{org.studentCount || 0}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 800, background: '#ecfdf5', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                                <TrendingUp size={10} /> Active
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Apprenants Live</div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', background: 'var(--bg-tertiary)', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                                            <code style={{ fontWeight: 800, color: 'var(--accent-primary)', fontSize: '0.9rem', letterSpacing: '0.05em' }}>{org.access_code}</code>
                                            <button
                                                onClick={() => handleCopy(org.id, org.access_code)}
                                                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: copiedId === org.id ? '#10b981' : 'var(--text-muted)', display: 'flex', padding: 0 }}
                                            >
                                                <Copy size={16} />
                                            </button>
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '100px', background: status.bg, color: status.color, fontSize: '0.75rem', fontWeight: 800, border: `1px solid ${status.color}30` }}>
                                            {status.icon}
                                            {status.label}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px', fontWeight: 500 }}>
                                            <Calendar size={12} /> {new Date(org.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </div>
                                    </td>
                                    <td style={{ textAlign: 'right', paddingRight: '2rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                            <button
                                                className="premium-btn btn-danger"
                                                style={{ width: '38px', height: '38px', padding: 0, justifyContent: 'center', borderRadius: '10px' }}
                                                onClick={() => handleDelete(org.id)}
                                                title="Supprimer l'entité"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleToggleStatus(org.id, org.status)}
                                                style={{
                                                    width: '38px',
                                                    height: '38px',
                                                    border: '1px solid var(--border-light)',
                                                    background: 'white',
                                                    borderRadius: '10px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: org.status === 'active' ? '#ef4444' : '#10b981',
                                                    cursor: 'pointer',
                                                    transition: '0.2s'
                                                }}
                                                title={org.status === 'active' ? 'Suspendre' : 'Réactiver'}
                                            >
                                                {org.status === 'active' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>

                {filtered.length === 0 && (
                    <div style={{ padding: '4rem', textAlign: 'center' }}>
                        <div style={{ width: '80px', height: '80px', background: 'var(--bg-tertiary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: 'var(--text-muted)' }}>
                            <Search size={40} />
                        </div>
                        <h3>Aucune entité trouvée</h3>
                        <p style={{ color: 'var(--text-muted)' }}>Modifiez vos filtres ou effectuez une nouvelle recherche pour identifier un nœud.</p>
                    </div>
                )}
            </div>

            {/* OVERLAY EXPORT - EFFET PRO */}
            {isExporting && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                    <div style={{ position: 'relative', marginBottom: '2rem' }}>
                        <div className="search-spinner-mini" style={{ width: '120px', height: '120px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6' }}></div>
                        <ShieldAlert size={48} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#3b82f6' }} />
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>Audit Souverain en cours</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: '400px', textAlign: 'center', lineHeight: 1.6 }}>
                        Sécurisation des vecteurs de données et compilation du rapport de conformité institutionnel...
                    </p>
                    <div style={{ marginTop: '2rem', width: '200px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div className="shimmer" style={{ width: '60%', height: '100%', background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)', animation: 'shimmer 1.5s infinite' }}></div>
                    </div>
                </div>
            )}

            {/* NOTIFICATION SUCCÈS */}
            {showSuccess && (
                <div className="fade-in" style={{ position: 'fixed', bottom: '2rem', right: '2rem', background: '#10b981', color: 'white', padding: '1rem 2rem', borderRadius: '16px', boxShadow: 'var(--shadow-pro)', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 700, zIndex: 10000 }}>
                    <CheckCircle2 size={24} />
                    Rapport d'audit généré avec succès
                </div>
            )}
        </div>
    );
};

export default Organizations;
