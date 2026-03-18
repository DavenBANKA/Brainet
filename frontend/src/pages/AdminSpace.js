import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar
} from 'recharts';
import {
    Building2,
    Users,
    Layers,
    RefreshCw,
    Copy,
    CheckCheck,
    Plus,
    ArrowRight,
    ShieldCheck,
    X,
    Edit2,
    Image as ImageIcon,
    BarChart3,
    TrendingUp,
    Award,
    Settings
} from 'lucide-react';
import { resolveMediaUrl } from '../utils/mediaUrl';
import './AdminSpace.css';

const AdminSpace = () => {
    const { user } = useAuth();
    const [organization, setOrganization] = useState(null);
    const [groups, setGroups] = useState([]);
    const [totalStudents, setTotalStudents] = useState(0);
    const [globalScore, setGlobalScore] = useState(0);
    const [activityData, setActivityData] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modals
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showOrgModal, setShowOrgModal] = useState(false);

    // Form data
    const [editingGroup, setEditingGroup] = useState(null);
    const [newGroupData, setNewGroupData] = useState({ name: '', description: '', image_url: '' });
    const [orgData, setOrgData] = useState({ name: '', logo_url: '' });

    const [copied, setCopied] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);

    const groupProgressData = groups.map(g => ({
        name: g.name.substring(0, 10) + (g.name.length > 10 ? '..' : ''),
        étudiants: g.member_count || 0
    }));

    const sampleImages = [
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&q=80',
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&q=80',
        'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=400&q=80',
        'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=400&q=80'
    ];

    useEffect(() => {
        fetchData();
    }, [user]);

    const fetchData = async () => {
        try {
            const orgId = user.id;
            const [orgRes, groupsRes, statsRes] = await Promise.all([
                axios.get(`/organization/${orgId}`),
                axios.get(`/organization/${orgId}/groups`),
                axios.get(`/organization/${orgId}/stats`)
            ]);

            setOrganization(orgRes.data);
            setGroups(groupsRes.data);
            setTotalStudents(statsRes.data.studentsCount);
            setGlobalScore(statsRes.data.globalScore);
            setActivityData(statsRes.data.weeklyActivity);
        } catch (error) {
            console.error("Error fetching admin data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRegenerateCode = async () => {
        if (!window.confirm("Attention : Générer un nouveau code rendra l'ancien invalide. Continuer ?")) return;
        try {
            const res = await axios.post(`/organization/${user.id}/regenerate-code`);
            setOrganization(prev => ({ ...prev, access_code: res.data.access_code }));
        } catch (error) {
            console.error("Error regenerating code", error);
        }
    };

    const handleCopyCode = () => {
        navigator.clipboard.writeText(organization.access_code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleCreateGroup = async (e) => {
        e.preventDefault();
        setCreateLoading(true);
        try {
            await axios.post(`/organization/${user.id}/groups`, newGroupData);
            setShowCreateModal(false);
            setNewGroupData({ name: '', description: '', image_url: '' });
            fetchData();
        } catch (error) {
            console.error("Error creating group", error);
        } finally {
            setCreateLoading(false);
        }
    };

    const handleUpdateGroup = async (e) => {
        e.preventDefault();
        setCreateLoading(true);
        try {
            await axios.put(`/organization/${user.id}/groups/${editingGroup.id}`, newGroupData);
            setShowEditModal(false);
            setEditingGroup(null);
            setNewGroupData({ name: '', description: '', image_url: '' });
            fetchData();
        } catch (error) {
            console.error("Error updating group", error);
        } finally {
            setCreateLoading(false);
        }
    };

    const handleUpdateOrg = async (e) => {
        e.preventDefault();
        setCreateLoading(true);
        try {
            await axios.put(`/organization/${user.id}`, orgData);
            setShowOrgModal(false);
            fetchData();
        } catch (error) {
            console.error("Error updating organization", error);
        } finally {
            setCreateLoading(false);
        }
    };

    const openEditModal = (group) => {
        setEditingGroup(group);
        setNewGroupData({
            name: group.name,
            description: group.description || '',
            image_url: group.image_url || ''
        });
        setShowEditModal(true);
    };

    const openOrgModal = () => {
        setOrgData({
            name: organization.name,
            logo_url: organization.logo_url || ''
        });
        setShowOrgModal(true);
    };

    if (loading) {
        return <div className="admin-space-container"><div className="spinner"></div></div>;
    }

    return (
        <div className="admin-space-container">
            {/* HERO HEADER */}
            <header className="admin-header-elite">
                <div className="admin-header-content">
                    <div className="admin-brand-badge">
                        <div className="brand-logo-placeholder">
                            {organization?.logo_url ? (
<<<<<<< HEAD
                                <img src={resolveMediaUrl(organization.logo_url)} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }} />
=======
                                <img src={organization.logo_url.startsWith('http') ? organization.logo_url : getAvatarUrl(organization.logo_url)} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }} />
>>>>>>> origin/main
                            ) : (
                                organization?.name ? organization.name.charAt(0).toUpperCase() : <Building2 size={24} />
                            )}
                        </div>
                        <div className="brand-badge-info">
                            <h1 className="company-name">{organization?.name || "Votre Entreprise"}</h1>
                            <div className="verification-pill">
                                <CheckCheck size={14} /> Compte Entreprise Vérifié
                            </div>
                        </div>
                    </div>
                    <div className="admin-actions-bar">
                        <span className="admin-greeting">Bonjour, Administrateur</span>
                        <button className="btn-org-settings" onClick={openOrgModal} title="Paramètres de l'entreprise">
                            <Settings size={20} />
                        </button>
                        <div className="admin-avatar">
                            <ShieldCheck size={20} />
                        </div>
                    </div>
                </div>
                <div className="header-decoration-circle"></div>
            </header>

            {/* STATS OVERVIEW */}
            <section className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon-wrapper blue">
                        <Layers size={24} />
                    </div>
                    <div className="stat-content">
                        <h3>Groupes Actifs</h3>
                        <div className="stat-value">{groups.length}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon-wrapper purple">
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <h3>Collaborateurs</h3>
                        <div className="stat-value">{totalStudents}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon-wrapper orange">
                        <Award size={24} />
                    </div>
                    <div className="stat-content">
                        <h3>Score Global</h3>
                        <div className="stat-value">{globalScore}%</div>
                    </div>
                </div>
            </section>

            {/* ANALYTICS SECTION */}
            <section className="analytics-dashboard-section">
                <div className="analytics-card">
                    <h2><TrendingUp color="#2563eb" /> Engagement Hebdomadaire</h2>
                    <div className="chart-container-pro">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={activityData}>
                                <defs>
                                    <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                    itemStyle={{ fontWeight: 'bold' }}
                                />
                                <Area type="monotone" dataKey="activity" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorActivity)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="performance-legend">
                        <div className="legend-item"><div className="dot-l blue"></div> Activité des apprenants (%)</div>
                    </div>
                </div>

                <div className="analytics-card">
                    <h2><BarChart3 color="#8b5cf6" /> Répartition</h2>
                    <div className="chart-container-pro">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={groupProgressData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                <YAxis hide />
                                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                                <Bar dataKey="étudiants" fill="#8b5cf6" radius={[6, 6, 0, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '1rem', textAlign: 'center' }}>Membres par groupe</p>
                </div>
            </section>

            {/* ACCESS CODE CARD ELITE (WHITE THEME) */}
            <section className="access-code-section">
                <div className="access-code-bg-pattern"></div>
                <div className="access-content">
                    <div className="access-info">
                        <h2><ShieldCheck /> Code d'accès Intranet</h2>
                        <p>
                            Ce code unique à 12 caractères permet à vos collaborateurs de rejoindre automatiquement
                            votre espace entreprise lors de leur inscription. Partagez-le de manière sécurisée.
                        </p>
                    </div>
                    <div className="code-display-box">
                        <div className="code-visual" onClick={handleCopyCode} title="Cliquer pour copier">
                            {organization?.access_code || "GEN-CODE-..."}
                        </div>
                        <div className="code-actions">
                            <button className="btn-action btn-copy" onClick={handleCopyCode}>
                                {copied ? <CheckCheck size={16} /> : <Copy size={16} />}
                                {copied ? "Copié !" : "Copier le code"}
                            </button>
                            <button className="btn-action btn-regenerate" onClick={handleRegenerateCode}>
                                <RefreshCw size={16} />
                                Générer nouveau
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* GROUPS MANAGEMENT */}
            <section className="groups-section">
                <div className="groups-section-header">
                    <div className="groups-title">
                        <h2>Vos Groupes de Formation</h2>
                    </div>
                    <button className="btn-create-group" onClick={() => setShowCreateModal(true)}>
                        <Plus size={20} />
                        Créer un groupe
                    </button>
                </div>

                <div className="groups-grid">
                    {groups.map(group => (
                        <div key={group.id} className="group-card">
                            <button className="edit-action-btn" onClick={() => openEditModal(group)}>
                                <Edit2 size={16} />
                            </button>
                            <div className="group-card-header-img">
                                {group.image_url ? (
<<<<<<< HEAD
                                    <img src={resolveMediaUrl(group.image_url)} alt={group.name} />
=======
                                    <img src={group.image_url.startsWith('http') ? group.image_url : getAvatarUrl(group.image_url)} alt={group.name} />
>>>>>>> origin/main
                                ) : (
                                    <div style={{ width: '100%', height: '100%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <ImageIcon size={32} color="#cbd5e1" />
                                    </div>
                                )}
                            </div>
                            <div className="group-card-header">
                                <div className="group-info">
                                    <h3>{group.name}</h3>
                                    <div className="group-meta">
                                        <span>Créé le {new Date(group.created_at).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="group-card-body">
                                <div className="group-stat-row">
                                    <div className="g-stat">
                                        <span className="label">Membres</span>
                                        <span className="val">{group.student_count || group.member_count || 0}</span>
                                    </div>
                                    <div className="g-stat">
                                        <span className="label">Statut</span>
                                        <span className="val" style={{ color: '#10b981', fontSize: '1rem' }}>Actif</span>
                                    </div>
                                </div>
                            </div>
                            <div className="group-card-footer">
                                <div className="group-avatars">
                                    {[1, 2, 3].map(i => (
                                        <div key={i} className="g-avatar">{String.fromCharCode(64 + i)}</div>
                                    ))}
                                    {(group.student_count || 0) > 3 && <div className="g-avatar">+{(group.student_count || 0) - 3}</div>}
                                </div>
                                <button className="btn-view-group">
                                    Gérer <ArrowRight size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* CREATE/EDIT MODAL ELITE */}
            {(showCreateModal || showEditModal) && (
                <div className="modal-overlay">
                    <div className="modal-content-elite">
                        <div className="modal-header-pro">
                            <div className="modal-header-info">
                                <div className="modal-icon-bg">
                                    {showEditModal ? <Edit2 size={24} color="#2563eb" /> : <Plus size={24} color="#2563eb" />}
                                </div>
                                <div>
                                    <h2>{showEditModal ? "Modifier le Groupe" : "Nouveau Groupe"}</h2>
                                    <p>{showEditModal ? "Mettez à jour les informations et l'identité du groupe." : "Structurez votre formation en créant un espace dédié."}</p>
                                </div>
                            </div>
                            <button className="btn-close-elite" onClick={() => { setShowCreateModal(false); setShowEditModal(false); }}><X size={20} /></button>
                        </div>

                        <form onSubmit={showEditModal ? handleUpdateGroup : handleCreateGroup} className="modal-form-elite">
                            <div className="form-group-pro">
                                <label>Nom de la session / Groupe</label>
                                <div className="input-with-icon">
                                    <Users size={18} className="input-icon" />
                                    <input
                                        type="text"
                                        autoFocus
                                        placeholder="Ex: Marketing Digital - Cohorte A"
                                        value={newGroupData.name}
                                        onChange={(e) => setNewGroupData({ ...newGroupData, name: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group-pro">
                                <label>Description du parcours</label>
                                <div className="input-with-icon align-top">
                                    <Layers size={18} className="input-icon" />
                                    <textarea
                                        rows="3"
                                        placeholder="Précisez les objectifs ou le département concerné..."
                                        value={newGroupData.description}
                                        onChange={(e) => setNewGroupData({ ...newGroupData, description: e.target.value })}
                                    ></textarea>
                                </div>
                            </div>

                            <div className="form-group-pro">
                                <label>Image de couverture</label>
                                <div className="group-image-preview">
                                    {newGroupData.image_url ? (
                                        <img src={newGroupData.image_url} alt="Preview" />
                                    ) : (
                                        <span>Aucune image sélectionnée</span>
                                    )}
                                </div>
                                <div className="image-picker-pro">
                                    {sampleImages.map((img, i) => (
                                        <div
                                            key={i}
                                            className={`image-option ${newGroupData.image_url === img ? 'selected' : ''}`}
                                            onClick={() => setNewGroupData({ ...newGroupData, image_url: img })}
                                        >
                                            <img src={img} alt={`Option ${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="modal-footer-pro">
                                <button type="button" className="btn-secondary-elite" onClick={() => { setShowCreateModal(false); setShowEditModal(false); }}>
                                    Annuler
                                </button>
                                <button type="submit" className="btn-primary-elite" disabled={createLoading}>
                                    {createLoading ? (
                                        <><RefreshCw size={18} className="spinner-icon" /> Envoi...</>
                                    ) : (
                                        <>{showEditModal ? "Enregistrer" : "Lancer le groupe"} <ArrowRight size={18} /></>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ORGANIZATION SETTINGS MODAL */}
            {showOrgModal && (
                <div className="modal-overlay">
                    <div className="modal-content-elite">
                        <div className="modal-header-pro">
                            <div className="modal-header-info">
                                <div className="modal-icon-bg">
                                    <Settings size={24} color="#2563eb" />
                                </div>
                                <div>
                                    <h2>Paramètres Entreprise</h2>
                                    <p>Gérez l'identité visuelle de votre établissement.</p>
                                </div>
                            </div>
                            <button className="btn-close-elite" onClick={() => setShowOrgModal(false)}><X size={20} /></button>
                        </div>

                        <form onSubmit={handleUpdateOrg} className="modal-form-elite">
                            <div className="form-group-pro">
                                <label>Nom de l'établissement</label>
                                <div className="input-with-icon">
                                    <Building2 size={18} className="input-icon" />
                                    <input
                                        type="text"
                                        value={orgData.name}
                                        onChange={(e) => setOrgData({ ...orgData, name: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group-pro">
                                <label>Logo / Image de marque</label>
                                <div className="group-image-preview">
                                    {orgData.logo_url ? (
                                        <img src={orgData.logo_url} alt="Logo Preview" />
                                    ) : (
                                        <span>Aucun logo sélectionné</span>
                                    )}
                                </div>
                                <div className="image-picker-pro">
                                    {sampleImages.map((img, i) => (
                                        <div
                                            key={i}
                                            className={`image-option ${orgData.logo_url === img ? 'selected' : ''}`}
                                            onClick={() => setOrgData({ ...orgData, logo_url: img })}
                                        >
                                            <img src={img} alt={`Option ${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="modal-footer-pro">
                                <button type="button" className="btn-secondary-elite" onClick={() => setShowOrgModal(false)}>
                                    Annuler
                                </button>
                                <button type="submit" className="btn-primary-elite" disabled={createLoading}>
                                    {createLoading ? (
                                        <><RefreshCw size={18} className="spinner-icon" /> Envoi...</>
                                    ) : (
                                        <>Mettre à jour <ArrowRight size={18} /></>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminSpace;
