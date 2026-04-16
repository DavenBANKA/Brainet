import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Shield,
    Users,
    Key,
    Gem,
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
    Briefcase,
    Copy
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrainetLoadCard } from '../components/RouteTransitionLoader';
import './PrivateGroups.css';

const PrivateGroups = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [myGroups, setMyGroups] = useState([]);
    const [orgGroups, setOrgGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [accessCode, setAccessCode] = useState('');
    const [joining, setJoining] = useState(false);
    const [createName, setCreateName] = useState('');
    const [createDescription, setCreateDescription] = useState('');
    const [creating, setCreating] = useState(false);
    const [createdInvite, setCreatedInvite] = useState(null);
    const [filter, setFilter] = useState('all'); // all, company, personal

    const isOrgAccount = user?.role === 'organization';

    const isUserCompanyGroup = (g) => {
        if (isOrgAccount) {
            return !!(
                g.group.organization_id &&
                String(g.group.organization_id) === String(user.id)
            );
        }
        return !!(
            user.organization_id &&
            g.group.organization_id &&
            String(g.group.organization_id) === String(user.organization_id)
        );
    };

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id, user?.role, user?.organization_id]);

    const fetchData = async () => {
        if (!user?.id) return;
        try {
            setLoading(true);
            if (isOrgAccount) {
                const { data: orgGroupList } = await axios.get(`/organization/${user.id}/groups`);
                const list = orgGroupList || [];
                const normalized = list.map((g) => ({
                    group: g,
                    joined_at: g.created_at,
                    status: 'active'
                }));
                setMyGroups(normalized.filter((x) => x.group.type === 'private'));
                setOrgGroups(
                    list.filter(
                        (g) =>
                            g.organization_id &&
                            String(g.organization_id) === String(user.id)
                    )
                );
            } else {
                const [myRes, orgGroupsRes] = await Promise.all([
                    axios.get(`/students/${user.id}/groups`),
                    user.organization_id
                        ? axios.get(`/students/organization/${user.organization_id}/groups`)
                        : Promise.resolve({ data: [] })
                ]);
                const privateJoined = myRes.data.filter((g) => g.group.type === 'private');
                setMyGroups(privateJoined);
                setOrgGroups(orgGroupsRes.data || []);
            }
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
            const joinUrl = isOrgAccount
                ? `/organization/${user.id}/join-group-by-code`
                : `/students/${user.id}/join-group-by-code`;
            await axios.post(joinUrl, {
                accessCode: accessCode.trim()
            });

            setJoining(false);
            setShowJoinModal(false);
            setAccessCode('');
            alert('Vous avez rejoint le groupe privé.');
            fetchData();
        } catch (error) {
            setJoining(false);
            const msg = error.response?.data?.error || "Code invalide ou accès refusé.";
            alert(msg);
        }
    };

    const handleCreateGroup = async () => {
        if (!createName.trim() || createName.trim().length < 2) {
            alert('Indiquez un nom de groupe (au moins 2 caractères).');
            return;
        }
        setCreating(true);
        try {
            const createUrl = isOrgAccount
                ? `/organization/${user.id}/private-groups`
                : `/students/${user.id}/private-groups`;
            const { data } = await axios.post(createUrl, {
                name: createName.trim(),
                description: createDescription.trim() || undefined
            });
            setCreatedInvite({
                name: data.name,
                invite_code: data.invite_code
            });
            fetchData();
        } catch (error) {
            const msg = error.response?.data?.error || 'Impossible de créer le groupe.';
            alert(msg);
        } finally {
            setCreating(false);
        }
    };

    const closeCreateModal = () => {
        setShowCreateModal(false);
        setCreateName('');
        setCreateDescription('');
        setCreatedInvite(null);
    };

    const copyToClipboard = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            alert('Copié dans le presse-papiers.');
        } catch {
            alert(text);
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

    const personalSalons = filteredMyGroups.filter((g) => !isUserCompanyGroup(g));

    const isMemberOfOrgGroup = (groupId) => myGroups.some(g => g.group.id === groupId);

    const hasOrgContext = isOrgAccount || !!user.organization_id;
    const intranetMyAccess = filteredOrgGroups.filter((g) => isMemberOfOrgGroup(g.id));
    const intranetOther = filteredOrgGroups.filter((g) => !isMemberOfOrgGroup(g.id));

    const isInviteGroupCreator = (g) =>
        String(g.group.created_by || '') === String(user.id) ||
        String(g.group.creator_id || '') === String(user.id);

    if (!user?.id) {
        return (
            <div className="brainet-page-loading-shell private-groups-loading-pro">
                <BrainetLoadCard message="Connexion…" title="Brainet" />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="brainet-page-loading-shell private-groups-loading-pro">
                <BrainetLoadCard message="Chargement de vos groupes et réseaux…" />
            </div>
        );
    }

    return (
        <div className="private-groups-page">
            <header className="pg-header shadow-pro">
                <div className="pg-header-content">
                    <div className="pg-title-stack">
                        <div className="pg-badge-pro">
                            <Shield size={14} aria-hidden />
                            <span>Réseau sécurisé Brainet</span>
                        </div>
                        <h1>Groupes privés et intranets</h1>
                        <p className="pg-hero-lead">
                            Créez un groupe, partagez un code d’invitation ou rejoignez un salon avec le code
                            reçu.
                        </p>
                    </div>
                    <div className="pg-actions">
                        <button
                            type="button"
                            className="create-group-btn"
                            onClick={() => {
                                setCreatedInvite(null);
                                setShowCreateModal(true);
                            }}
                        >
                            <PlusCircle size={18} />
                            <span>Créer un groupe</span>
                        </button>
                        <button type="button" className="join-code-btn" onClick={() => setShowJoinModal(true)}>
                            <Key size={18} />
                            <span>Rejoindre avec un code</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* MOBILE FILTER NAV - Only visible on small screens */}
            <div className="mobile-filter-nav">
                <button type="button" className={`mobile-filter-item ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                    Tous les réseaux
                </button>
                <button type="button" className={`mobile-filter-item ${filter === 'company' ? 'active' : ''}`} onClick={() => setFilter('company')}>
                    Entreprise
                </button>
                <button type="button" className={`mobile-filter-item ${filter === 'personal' ? 'active' : ''}`} onClick={() => setFilter('personal')}>
                    Salons privés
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
                            {(isOrgAccount ? user.name : user.organization?.name) && (
                                <span className="org-tag">
                                    {isOrgAccount ? user.name : user.organization.name}
                                </span>
                            )}
                        </div>
                        <div className={`pg-nav-item ${filter === 'personal' ? 'active' : ''}`} onClick={() => setFilter('personal')}>
                            <Gem size={20} strokeWidth={2} />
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

                    {/* COMPANY INTRANET */}
                    {hasOrgContext && (filter === 'all' || filter === 'company') && (
                        <section className="pg-section pg-section-intranet">
                            <div className="section-title-elite pg-section-head-pro">
                                <div className="pg-section-icon-wrap">
                                    <Briefcase size={22} aria-hidden />
                                </div>
                                <div className="pg-section-titles">
                                    <h2>Intranet entreprise</h2>
                                    <p className="pg-section-sub">
                                        Espaces rattachés à votre organisation — accès rapide à vos groupes
                                        membres.
                                    </p>
                                </div>
                            </div>

                            {filteredOrgGroups.length === 0 ? (
                                <div className="pg-intranet-empty card-pro">
                                    <Building size={28} aria-hidden />
                                    <p>Aucun groupe intranet n’est listé pour l’instant.</p>
                                </div>
                            ) : (
                                <>
                                    {intranetMyAccess.length > 0 && (
                                        <div className="pg-intranet-quick card-pro">
                                            <div className="pg-intranet-quick-head">
                                                <h3>Vos accès intranet</h3>
                                                <p>Groupes dont vous êtes membre — ouvrez l’espace en un clic.</p>
                                            </div>
                                            <ul className="pg-intranet-list">
                                                {intranetMyAccess.map((group) => (
                                                    <li key={`intranet-access-${group.id}`}>
                                                        <button
                                                            type="button"
                                                            className="pg-intranet-row"
                                                            onClick={() => navigate(`/dashboard/group/${group.id}`)}
                                                        >
                                                            <span className="pg-intranet-row-icon">
                                                                <Building size={20} aria-hidden />
                                                            </span>
                                                            <span className="pg-intranet-row-body">
                                                                <span className="pg-intranet-row-name">{group.name}</span>
                                                                <span className="pg-intranet-row-meta">
                                                                    {group.member_count ?? 0} membre
                                                                    {(group.member_count ?? 0) !== 1 ? 's' : ''}
                                                                </span>
                                                            </span>
                                                            <ChevronRight className="pg-intranet-row-chevron" size={20} aria-hidden />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {intranetOther.length > 0 && (
                                        <>
                                            {intranetMyAccess.length > 0 && (
                                                <h3 className="pg-discovery-title">Autres espaces</h3>
                                            )}
                                            <div className="pg-groups-grid">
                                                {intranetOther.map((group) => (
                                                    <div key={group.id} className="pg-card intranet card-pro">
                                                        <div className="pg-card-header">
                                                            <div className="pg-icon-box">
                                                                <Building size={24} />
                                                            </div>
                                                            <div className="pg-type-label">Intranet</div>
                                                        </div>
                                                        <div className="pg-card-body">
                                                            <h3>{group.name}</h3>
                                                            <p>
                                                                {group.description ||
                                                                    "Espace de travail réservé aux membres de l’organisation."}
                                                            </p>
                                                            <div className="pg-meta">
                                                                <Users size={14} />
                                                                <span>{group.member_count || 0} collaborateurs</span>
                                                            </div>
                                                        </div>
                                                        <div className="pg-card-footer">
                                                            <button
                                                                type="button"
                                                                className="pg-btn-secondary-outline"
                                                                onClick={() => navigate(`/dashboard/group/${group.id}`)}
                                                            >
                                                                <Key size={16} strokeWidth={2} />
                                                                <span>Vérifier l’accès</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}

                                </>
                            )}
                        </section>
                    )}

                    {/* PERSONAL/PRIVATE SALONS SECTION */}
                    {(filter === 'all' || filter === 'personal') && (
                        <section className="pg-section">
                            <div className="section-title-elite pg-section-head-pro">
                                <div className="pg-section-icon-wrap">
                                    <Gem size={22} strokeWidth={2} aria-hidden />
                                </div>
                                <div className="pg-section-titles">
                                    <h2>Salons de confiance</h2>
                                    <p className="pg-section-sub">
                                        Groupes privés à code, hors intranet entreprise.
                                    </p>
                                </div>
                            </div>
                            <div className="pg-groups-grid">
                                {personalSalons.length > 0 ? (
                                    personalSalons.map(g => (
                                        <div key={g.group.id} className="pg-card private card-pro">
                                            <div className="pg-card-header">
                                                <div className="pg-icon-box">
                                                    <Shield size={24} />
                                                </div>
                                                <div className="pg-type-label">Salon privé</div>
                                            </div>
                                            <div className="pg-card-body">
                                                <h3>{g.group.name}</h3>
                                                <p>{g.group.description || "Un salon de discussion privé pour échanges confidentiels."}</p>
                                                <div className="pg-meta">
                                                    <Users size={14} />
                                                    <span>{g.group.member_count || 0} membres</span>
                                                </div>
                                                {isInviteGroupCreator(g) && g.group.invite_code && (
                                                    <div className="pg-invite-inline">
                                                        <span className="pg-invite-inline-label">Code d’invitation</span>
                                                        <div className="pg-invite-inline-row">
                                                            <code className="pg-invite-inline-code">{g.group.invite_code}</code>
                                                            <button
                                                                type="button"
                                                                className="pg-invite-inline-copy"
                                                                onClick={() => copyToClipboard(g.group.invite_code)}
                                                            >
                                                                <Copy size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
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
                                        <p>Créez un groupe ou rejoignez-en un avec un code d’invitation.</p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
                                            <button
                                                className="create-private-trigger"
                                                type="button"
                                                onClick={() => {
                                                    setCreatedInvite(null);
                                                    setShowCreateModal(true);
                                                }}
                                            >
                                                <PlusCircle size={18} />
                                                Créer un groupe
                                            </button>
                                            <button className="create-private-trigger" type="button" onClick={() => setShowJoinModal(true)}>
                                                <Key size={18} />
                                                Rejoindre avec un code
                                            </button>
                                        </div>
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
                            <h2>Code du groupe</h2>
                            <p>Saisissez le code d’invitation du groupe (pas le code entreprise).</p>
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
                                <span>Les codes sont en majuscules ; espaces et tirets sont ignorés.</span>
                            </div>
                        </div>
                        <div className="pg-modal-footer">
                            <button
                                className="pg-join-submit-btn"
                                onClick={handleJoinWithCode}
                                disabled={!accessCode.trim() || joining}
                            >
                                {joining ? 'Vérification…' : 'Rejoindre le groupe'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showCreateModal && (
                <div className="pg-modal-overlay" onClick={() => !creating && closeCreateModal()}>
                    <div className="pg-modal shadow-pro" onClick={e => e.stopPropagation()}>
                        <div className="pg-modal-header">
                            <div className="header-icon">
                                <PlusCircle size={24} />
                            </div>
                            <h2>Nouveau groupe privé</h2>
                            <p>Un code d’invitation sera généré pour inviter d’autres membres.</p>
                            <button type="button" className="close-btn" onClick={() => !creating && closeCreateModal()}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="pg-modal-body">
                            {!createdInvite ? (
                                <>
                                    <div className="code-input-wrapper" style={{ marginBottom: '1rem' }}>
                                        <input
                                            type="text"
                                            placeholder="Nom du groupe"
                                            value={createName}
                                            onChange={(e) => setCreateName(e.target.value)}
                                            disabled={creating}
                                            style={{ textTransform: 'none' }}
                                        />
                                    </div>
                                    <div className="code-input-wrapper">
                                        <textarea
                                            placeholder="Description (optionnel)"
                                            value={createDescription}
                                            onChange={(e) => setCreateDescription(e.target.value)}
                                            disabled={creating}
                                            rows={3}
                                            style={{
                                                width: '100%',
                                                border: 'none',
                                                background: 'transparent',
                                                resize: 'vertical',
                                                fontFamily: 'inherit',
                                                fontSize: '1rem'
                                            }}
                                        />
                                    </div>
                                </>
                            ) : (
                                <div className="pg-invite-code-box">
                                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.95rem' }}>
                                        Partagez ce code pour que d’autres rejoignent « {createdInvite.name} ».
                                    </p>
                                    <div className="pg-invite-code-row">
                                        <span className="pg-invite-code-value">{createdInvite.invite_code}</span>
                                        <button
                                            type="button"
                                            className="pg-copy-code-btn"
                                            onClick={() => copyToClipboard(createdInvite.invite_code)}
                                        >
                                            <Copy size={16} />
                                            Copier
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="pg-modal-footer">
                            {!createdInvite ? (
                                <button
                                    type="button"
                                    className="pg-join-submit-btn"
                                    onClick={handleCreateGroup}
                                    disabled={creating || !createName.trim()}
                                >
                                    {creating ? 'Création…' : 'Créer le groupe'}
                                </button>
                            ) : (
                                <button type="button" className="pg-join-submit-btn" onClick={closeCreateModal}>
                                    Terminé
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateGroups;
