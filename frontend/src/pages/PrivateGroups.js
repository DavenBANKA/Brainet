import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Shield,
    Lock,
    Users,
    Key,
    Building,
    ArrowRight,
    ChevronRight,
    Search,
    X,
    PlusCircle,
    Globe,
    Sparkles,
    ShieldAlert,
    ShieldCheck,
    Briefcase
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './PrivateGroups.css';

const PrivateGroups = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [myGroups, setMyGroups] = useState([]);
    const [orgGroups, setOrgGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [accessCode, setAccessCode] = useState('');
    const [joining, setJoining] = useState(false);
    const [filter, setFilter] = useState('all'); // all, company, personal

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.organization_id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [myRes, orgGroupsRes] = await Promise.all([
                axios.get(`/students/${user.id}/groups`),
                user.organization_id ? axios.get(`/students/organization/${user.organization_id}/groups`) : Promise.resolve({ data: [] })
            ]);

            // Filter out public groups from myRes to only show private ones
            const privateJoined = myRes.data.filter(g => g.group.type === 'private');
            setMyGroups(privateJoined);

            // All groups from organization are typically private intranets
            setOrgGroups(orgGroupsRes.data || []);
        } catch (error) {
            console.error('Erreur data private groups:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        const val = e.target.value;
        setSearchTerm(val);
        if (val.trim()) {
            setIsSearching(true);
            setTimeout(() => setIsSearching(false), 500);
        } else {
            setIsSearching(false);
        }
    };

    const handleJoinWithCode = async () => {
        if (!accessCode.trim()) return;
        setJoining(true);
        try {
            // Real implementation calling the new backend endpoint
            const response = await axios.post(`/students/${user.id}/join-organization`, {
                accessCode: accessCode.trim()
            });

            const { organization } = response.data;

            // Update local user context with new organization_id
            updateUser({ organization_id: organization.id, organization });

            setJoining(false);
            setShowJoinModal(false);
            setAccessCode('');

            // User feedback
            alert(`Succès ! Vous avez rejoint l'organisation "${organization.name}".`);

            // Re-fetch groups (useEffect will trigger via user.organization_id change, but we can also force it)
            fetchData();

        } catch (error) {
            setJoining(false);
            const msg = error.response?.data?.error || "Code invalide ou accès refusé.";
            alert(msg);
        }
    };

    const filteredMyGroups = myGroups.filter(g =>
        g.group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (g.group.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    const filteredOrgGroups = orgGroups.filter(g =>
        g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (g.description?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    const isMemberOfOrgGroup = (groupId) => myGroups.some(g => g.group.id === groupId);

    if (loading) return (
        <div className="private-groups-loading">
            <div className="elite-spinner"></div>
            <p>SÉCURISATION DE LA CONNEXION...</p>
        </div>
    );

    return (
        <div className="private-groups-page">
            <header className="pg-header shadow-pro">
                <div className="pg-header-content">
                    <div className="pg-title-stack">
                        <div className="pg-badge-secure">
                            <Shield size={14} />
                            <span>RÉSEAU SÉCURISÉ BRAINET</span>
                        </div>
                        <h1>Groupes Privés & Intranets</h1>
                        <p>Espaces collaboratifs restreints pour entreprises et cercles de confiance.</p>
                    </div>
                    <div className="pg-actions">
                        <button className="join-code-btn" onClick={() => setShowJoinModal(true)}>
                            <Key size={18} />
                            <span>Rejoindre avec un code</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* MOBILE FILTER NAV - Only visible on small screens */}
            <div className="mobile-filter-nav">
                <button className={`mobile-filter-item ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                    TOUS MES RÉSEAUX
                </button>
                <button className={`mobile-filter-item ${filter === 'company' ? 'active' : ''}`} onClick={() => setFilter('company')}>
                    ENTREPRISE
                </button>
                <button className={`mobile-filter-item ${filter === 'personal' ? 'active' : ''}`} onClick={() => setFilter('personal')}>
                    PRIVÉ
                </button>
            </div>

            <div className="pg-main-layout">
                <aside className="pg-sidebar">
                    <nav className="pg-nav">
                        <div className={`pg-nav-item ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                            <Users size={20} />
                            <span>Tous mes réseaux</span>
                        </div>
                        <div className={`pg-nav-item ${filter === 'company' ? 'active' : ''}`} onClick={() => setFilter('company')}>
                            <Building size={20} />
                            <span>Mon Entreprise</span>
                            {user.organization && <span className="org-tag">{user.organization.name}</span>}
                        </div>
                        <div className={`pg-nav-item ${filter === 'personal' ? 'active' : ''}`} onClick={() => setFilter('personal')}>
                            <Lock size={20} />
                            <span>Salons Privés</span>
                        </div>
                    </nav>

                    <div className="pg-security-status shadow-pro">
                        <div className="status-header">
                            <ShieldCheck size={18} className="text-success" />
                            <strong>Protection Intelligente</strong>
                        </div>
                        <p>Vos échanges au sein de ces groupes sont cryptés et invisibles de l'extérieur.</p>
                        <div className="security-metrics">
                            <div className="metric">
                                <span>Cryptage</span>
                                <strong>AES-256</strong>
                            </div>
                            <div className="metric">
                                <span>Visibilité</span>
                                <strong>Restreinte</strong>
                            </div>
                        </div>
                    </div>
                </aside>

                <main className="pg-content">
                    <div className="pg-search-bar shadow-pro">
                        {isSearching ? (
                            <div className="search-spinner-mini" style={{ marginLeft: '4px' }}></div>
                        ) : (
                            <Search size={22} className="pg-search-icon" />
                        )}
                        <input
                            type="text"
                            placeholder="Rechercher dans mes réseaux sécurisés..."
                            value={searchTerm}
                            onChange={handleSearch}
                        />
                        {searchTerm && (
                            <X
                                size={20}
                                className="clear-icon"
                                onClick={() => {
                                    setSearchTerm('');
                                    setIsSearching(false);
                                }}
                            />
                        )}
                    </div>

                    {/* COMPANY INTRANET SECTION */}
                    {filteredOrgGroups.length > 0 && (filter === 'all' || filter === 'company') && (
                        <section className="pg-section">
                            <div className="section-title-elite">
                                <Briefcase size={22} />
                                <h2>Intranet d'Entreprise</h2>
                            </div>
                            <div className="pg-groups-grid">
                                {filteredOrgGroups.map(group => (
                                    <div key={group.id} className="pg-card intranet shadow-pro">
                                        <div className="pg-card-header">
                                            <div className="pg-icon-box">
                                                <Building size={24} />
                                            </div>
                                            <div className="pg-type-label">INTRANET</div>
                                        </div>
                                        <div className="pg-card-body">
                                            <h3>{group.name}</h3>
                                            <p>{group.description || "Espace de travail collaboratif réservé aux membres de l'organisation."}</p>
                                            <div className="pg-meta">
                                                <Users size={14} />
                                                <span>{group.member_count || 0} collaborateurs</span>
                                            </div>
                                        </div>
                                        <div className="pg-card-footer">
                                            {isMemberOfOrgGroup(group.id) ? (
                                                <button className="pg-btn-enter" onClick={() => navigate(`/dashboard/group/${group.id}`)}>
                                                    <span>Entrer dans l'espace</span>
                                                    <ChevronRight size={18} />
                                                </button>
                                            ) : (
                                                <button className="pg-btn-join-restricted" onClick={() => navigate(`/dashboard/group/${group.id}`)}>
                                                    <Lock size={16} />
                                                    <span>Accès Identité</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* PERSONAL/PRIVATE SALONS SECTION */}
                    {(filter === 'all' || filter === 'personal') && (
                        <section className="pg-section">
                            <div className="section-title-elite">
                                <Lock size={22} />
                                <h2>Salons de Confiance</h2>
                            </div>
                            <div className="pg-groups-grid">
                                {filteredMyGroups.filter(g => g.group.organization_id !== user.organization_id).length > 0 ? (
                                    filteredMyGroups.filter(g => g.group.organization_id !== user.organization_id).map(g => (
                                        <div key={g.group.id} className="pg-card private shadow-pro">
                                            <div className="pg-card-header">
                                                <div className="pg-icon-box">
                                                    <Shield size={24} />
                                                </div>
                                                <div className="pg-type-label">SÉCURISÉ</div>
                                            </div>
                                            <div className="pg-card-body">
                                                <h3>{g.group.name}</h3>
                                                <p>{g.group.description || "Un salon de discussion privé pour échanges confidentiels."}</p>
                                                <div className="pg-meta">
                                                    <Users size={14} />
                                                    <span>{g.group.member_count || 0} membres</span>
                                                </div>
                                            </div>
                                            <div className="pg-card-footer">
                                                <button className="pg-btn-enter" onClick={() => navigate(`/dashboard/group/${g.group.id}`)}>
                                                    <span>Ouvrir le salon</span>
                                                    <ChevronRight size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="empty-pg-state shadow-pro">
                                        <div className="empty-icon">
                                            <ShieldAlert size={48} />
                                        </div>
                                        <h3>Aucun salon privé</h3>
                                        <p>Vous n'avez pas rejoint de salons privés en dehors de votre organisation.</p>
                                        <button className="create-private-trigger" onClick={() => setShowJoinModal(true)}>
                                            <PlusCircle size={18} />
                                            Rejoindre un salon par code
                                        </button>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}
                </main>
            </div>

            {/* JOIN BY CODE MODAL */}
            {showJoinModal && (
                <div className="pg-modal-overlay" onClick={() => setShowJoinModal(false)}>
                    <div className="pg-modal shadow-pro" onClick={e => e.stopPropagation()}>
                        <div className="pg-modal-header">
                            <div className="header-icon">
                                <Key size={24} />
                            </div>
                            <h2>Code d'Accès Sécurisé</h2>
                            <p>Saisissez le code d'invitation pour rejoindre un espace privé.</p>
                            <button className="close-btn" onClick={() => setShowJoinModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="pg-modal-body">
                            <div className="code-input-wrapper">
                                <input
                                    type="text"
                                    placeholder="•••• •••• ••••"
                                    value={accessCode}
                                    onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                                    className={joining ? 'joining' : ''}
                                />
                                {joining && <div className="scanning-line"></div>}
                            </div>
                            <div className="pg-hint">
                                <Sparkles size={14} />
                                <span>Les codes sont sensibles à la casse et uniques.</span>
                            </div>
                        </div>
                        <div className="pg-modal-footer">
                            <button
                                className="pg-join-submit-btn"
                                onClick={handleJoinWithCode}
                                disabled={!accessCode.trim() || joining}
                            >
                                {joining ? 'VÉRIFICATION OSCILLOSCOPIQUE...' : 'AUTHENTIFIER & REJOINDRE'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateGroups;
