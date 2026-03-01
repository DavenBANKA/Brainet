import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
    Users,
    MessageSquare,
    Send,
    Info,
    ArrowLeft,
    Clock,
    User,
    Camera,
    Settings,
    ShieldCheck,
    Lock,
    X,
    Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SocialFeed from '../components/SocialFeed';
import './StudentGroup.css';

const StudentGroup = () => {
    const { groupId } = useParams();
    const { user, role } = useAuth();
    const navigate = useNavigate();
    const [group, setGroup] = useState(null);
    const [myGroups, setMyGroups] = useState([]); // Store joined groups
    const [loading, setLoading] = useState(true);
    const [isMember, setIsMember] = useState(false);
    const [joinLoading, setJoinLoading] = useState(false);
    const [content, setContent] = useState('');
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [showEditGroupModal, setShowEditGroupModal] = useState(false);
    const [editGroupForm, setEditGroupForm] = useState({ name: '', description: '' });
    const [latestPost, setLatestPost] = useState(null); // Optimistic UI

    useEffect(() => {
        loadGroupData();

        const interval = setInterval(() => {
            if (!document.hidden) {
                loadGroupData(true);
            }
        }, 10000);

        return () => clearInterval(interval);
    }, [groupId]);

    const loadGroupData = async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            // 1. Check membership
            const groupsRes = await axios.get(`/students/${user.id}/groups`);
            setMyGroups(groupsRes.data || []);
            const membership = groupsRes.data.find(g => String(g.group.id) === String(groupId));

            if (membership) {
                setGroup(membership.group);
                setIsMember(true);
                setEditGroupForm({
                    name: membership.group.name,
                    description: membership.group.description || ''
                });
            } else {
                // 2. Load group info anyway if public or permitted
                const groupRes = await axios.get(`/students/groups/${groupId}`);
                setGroup(groupRes.data);
                setIsMember(false);
            }
            setLoading(false);
        } catch (error) {
            console.error('Erreur chargement groupe:', error);
            // Si on est une entreprise et que le call a échoué, on essaie quand même de charger les infos de base du groupe
            if (role === 'organization') {
                try {
                    const groupRes = await axios.get(`/students/groups/${groupId}`);
                    setGroup(groupRes.data);
                    setIsMember(false);
                    setLoading(false);
                    return;
                } catch (e) {
                    navigate('/dashboard');
                }
            } else {
                navigate('/dashboard');
            }
        }
    };

    const handleJoin = async () => {
        setJoinLoading(true);
        try {
            await axios.post(`/students/${user.id}/groups/${groupId}/join`, { accessCode: null });
            setIsMember(true);
            loadGroupData();
        } catch (error) {
            alert(error.response?.data?.error || "Erreur lors de l'adhésion.");
        } finally {
            setJoinLoading(false);
        }
    };

    const handlePost = async () => {
        if (!content.trim()) return;

        try {
            const res = await axios.post(`/social/posts`, {
                authorId: user.id,
                authorType: role || 'student',
                content,
                groupId
            });
            setContent('');

            // Optimistic update via prop injection to SocialFeed
            setLatestPost(res.data);
        } catch (error) {
            console.error('Erreur publication:', error);
            alert(error.response?.data?.error || 'Erreur lors de la publication.');
        }
    };

    const togglePermissions = async (mode) => {
        try {
            await axios.put(`/students/groups/${groupId}/permissions`, {
                userId: user.id,
                whoCanPost: mode
            });
            setGroup(prev => ({ ...prev, who_can_post: mode }));
        } catch (error) {
            alert("Erreur lors du changement de permissions.");
        }
    };

    const handleUpdateGroup = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`/students/groups/${groupId}/permissions`, {
                userId: user.id,
                ...editGroupForm
            });
            setGroup(prev => ({ ...prev, ...editGroupForm }));
            setShowEditGroupModal(false);
        } catch (error) {
            alert("Erreur lors de la mise à jour des informations.");
        }
    };

    const handleCoverChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('groupId', groupId);
        formData.append('cover', file);

        try {
            const res = await axios.post('/upload/community-cover', formData);
            setGroup(prev => ({ ...prev, cover_url: res.data.url }));
        } catch (error) {
            console.error('Cover upload failed', error);
            alert('Erreur lors de la mise à jour de la photo de fond.');
        }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('groupId', groupId);
        formData.append('avatar', file);

        try {
            const res = await axios.post('/upload/community-avatar', formData);
            setGroup(prev => ({ ...prev, avatar_url: res.data.url }));
        } catch (error) {
            console.error('Avatar upload failed', error);
            alert("Erreur lors de la mise à jour de l'image de la communauté.");
        }
    };

    if (loading) return (
        <div className="module-detail-loading">
            <div className="spinner"></div>
            <p>Chargement du flux d'équipe...</p>
        </div>
    );

    return (
        <div className="student-group-page">
            <div className={`group-header-student ${group?.cover_url ? 'has-cover' : ''}`} style={
                group?.cover_url ? { backgroundImage: `url(${process.env.REACT_APP_API_ORIGIN || 'https://lebrainet.com'}${group.cover_url})` } : {}
            }>
                <div className="header-overlay-fb"></div>

                <div className="community-avatar-container">
                    <div className="community-avatar-box shadow-pro">
                        {group?.avatar_url ? (
                            <img src={`${process.env.REACT_APP_API_ORIGIN || 'https://lebrainet.com'}${group.avatar_url}`} alt="Community Avatar" />
                        ) : (
                            <Users size={32} />
                        )}
                        {String(group?.created_by) === String(user.id) && (
                            <div className="avatar-edit-overlay" onClick={() => document.getElementById('community-avatar-upload').click()}>
                                <Camera size={16} />
                            </div>
                        )}
                    </div>
                    <input
                        type="file"
                        id="community-avatar-upload"
                        hidden
                        accept="image/*"
                        onChange={handleAvatarChange}
                    />
                </div>

                <div className="header-info">
                    <div className="group-badge">COMMUNAUTÉ</div>
                    <div className="group-title-row-pro">
                        <h1>{group?.name}</h1>
                        {String(group?.created_by) === String(user.id) && (
                            <button className="edit-group-name-btn" onClick={() => setShowEditGroupModal(true)}>
                                <Settings size={14} />
                            </button>
                        )}
                    </div>
                    <p>{group?.description || "Espace de collaboration et d'échange."}</p>
                </div>

                {String(group?.created_by) === String(user.id) && (
                    <div className="group-cover-edit">
                        <input
                            type="file"
                            id="community-cover-upload"
                            hidden
                            accept="image/*"
                            onChange={handleCoverChange}
                        />
                        <label htmlFor="community-cover-upload" className="edit-cover-label-group">
                            <Camera size={18} />
                            <span>Changer le fond</span>
                        </label>
                    </div>
                )}
            </div>

            <div className="group-layout-student">
                <div className="feed-section-main">
                    {!isMember ? (
                        <div className="join-cta-card shadow-pro">
                            <div className="join-cta-icon">
                                <Users size={48} />
                            </div>
                            <h2>Découvrez cette communauté</h2>
                            <p>Vous n'êtes pas encore membre de <strong>{group?.name}</strong>. Rejoignez-nous pour participer aux échanges et accéder aux ressources exclusives.</p>
                            <button className="join-now-btn" onClick={handleJoin} disabled={joinLoading}>
                                {joinLoading ? <Loader2 className="spinner-mini" /> : "REJOINDRE LA COMMUNAUTÉ"}
                            </button>
                        </div>
                    ) : (group?.who_can_post === 'all' || String(group?.created_by) === String(user.id)) ? (
                        <div className="composer-card shadow-pro">
                            <div className="composer-user-row">
                                <div className="user-avatar-fb sm">
                                    {user?.avatar_url ? (
                                        <img src={`${process.env.REACT_APP_API_ORIGIN || 'https://lebrainet.com'}${user.avatar_url}`} alt="Avatar" />
                                    ) : (
                                        <User size={18} />
                                    )}
                                </div>
                                <textarea
                                    placeholder={`Dites quelque chose à la communauté ${group?.name}...`}
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                />
                            </div>
                            <div className="composer-footer">
                                <button className="btn-post-action" onClick={handlePost} disabled={!content.trim()}>
                                    <Send size={16} /> Publier
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="readonly-notice shadow-pro">
                            <Lock size={20} />
                            <p>Seul l'administrateur peut publier dans cet espace (Mode Annonce).</p>
                        </div>
                    )}

                    <div className="feed-stream-wrapper">
                        <SocialFeed
                            user={user}
                            role={role}
                            filterMode="groups"
                            groups={myGroups} // Pass joined groups here
                            groupId={groupId}
                            groupAdminId={group?.created_by}
                            // key={`${groupId}-${refreshTrigger}`} // Removed to stop mounting/unmounting
                            externalNewPost={latestPost}
                        />
                    </div>
                </div>

                <aside className="group-sidebar-student">
                    <div className="info-card-student shadow-pro">
                        <div className="info-icon-box">
                            <Users size={20} />
                        </div>
                        <h3>À propos</h3>
                        <p>
                            Bienvenue dans <strong>{group?.name}</strong>.
                            Partagez vos découvertes, posez des questions et interagissez avec les autres membres.
                        </p>
                        <div className="group-stats-lite">
                            <div className="stat-row">
                                <Clock size={14} />
                                <span>Créé le {new Date(group?.created_at).toLocaleDateString()}</span>
                            </div>
                            <div className="stat-row">
                                <ShieldCheck size={14} color="#f59e0b" />
                                <span>Administrateur actif</span>
                            </div>
                        </div>
                    </div>

                    {String(group?.created_by) === String(user.id) && (
                        <div className="management-card-student shadow-pro mt-4">
                            <div className="info-icon-box orange">
                                <Settings size={20} />
                            </div>
                            <h3>Gestion des Droits</h3>
                            <p>Définissez qui peut publier dans ce cercle.</p>

                            <div className="permission-toggle-group">
                                <button
                                    className={`perm-btn ${group?.who_can_post === 'all' ? 'active' : ''}`}
                                    onClick={() => togglePermissions('all')}
                                >
                                    Tout le monde
                                </button>
                                <button
                                    className={`perm-btn ${group?.who_can_post === 'admin' ? 'active' : ''}`}
                                    onClick={() => togglePermissions('admin')}
                                >
                                    Annonce (Admin)
                                </button>
                            </div>
                        </div>
                    )}
                </aside>
            </div>

            {/* EDIT GROUP MODAL */}
            {showEditGroupModal && (
                <div className="elite-modal-overlay-fixed">
                    <div className="elite-modal-content-fixed">
                        <div className="modal-header-fb">
                            <h3>Paramètres de la Communauté</h3>
                            <button className="modal-close-btn" onClick={() => setShowEditGroupModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <form className="profile-edit-form" onSubmit={handleUpdateGroup}>
                            <div className="form-group-elite">
                                <label>Nom du Cercle</label>
                                <input
                                    type="text"
                                    className="elite-input"
                                    value={editGroupForm.name}
                                    onChange={e => setEditGroupForm({ ...editGroupForm, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Description</label>
                                <textarea
                                    className="elite-textarea"
                                    rows="4"
                                    value={editGroupForm.description}
                                    onChange={e => setEditGroupForm({ ...editGroupForm, description: e.target.value })}
                                />
                            </div>
                            <div className="modal-footer-fb">
                                <button type="button" className="cancel-btn-elite" onClick={() => setShowEditGroupModal(false)}>Annuler</button>
                                <button type="submit" className="save-btn-elite">Enregistrer les modifications</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentGroup;
