import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import axios from 'axios';
import {
    Users,
    Clock,
    User,
    Camera,
    Settings,
    ShieldCheck,
    Lock,
    X,
    Loader2,
    Search,
    UserPlus,
    Check,
    ChevronLeft,
    Info,
    Send,
    MoreVertical
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SocialFeed from '../components/SocialFeed';
import EliteLoading from '../components/EliteLoading';
import LocationPicker from '../components/LocationPicker';
import ComposerToolbar from '../components/ComposerToolbar';
import { getAvatarUrl, getImageUrl, getMediaUrl } from '../utils/imageUtils';
import {
    MAX_VIDEO_DURATION_SEC,
    MAX_VIDEO_SIZE_BYTES,
    formatMaxVideoDurationLabel,
    formatMaxVideoSizeLabel,
    getVideoDurationFromFile
} from '../constants/uploadLimits';
import './StudentGroup.css';
import './MessagingPage.css';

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
    const [accessDenied, setAccessDenied] = useState(false);
    const [membersList, setMembersList] = useState([]);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteBusy, setInviteBusy] = useState(false);
    const [showAddMembersModal, setShowAddMembersModal] = useState(false);
    const [addMembersQuery, setAddMembersQuery] = useState('');
    const [addMembersResults, setAddMembersResults] = useState([]);
    const [addMembersSearching, setAddMembersSearching] = useState(false);
    const [selectedMemberUids, setSelectedMemberUids] = useState([]);
    const [addMembersBatchBusy, setAddMembersBatchBusy] = useState(false);
    const addMembersDebounceRef = useRef(null);
    const [groupAdmin, setGroupAdmin] = useState(null);
    /** Vue mobile messagerie : fil (feed) ou panneau infos / membres */
    const [sgMobilePanel, setSgMobilePanel] = useState('feed');
    const [viewportNarrow, setViewportNarrow] = useState(false);

    // -- Compositeur inline (style messagerie) --
    const [postText, setPostText] = useState('');
    const [postSending, setPostSending] = useState(false);
    const [cmpPanel, setCmpPanel] = useState(null); // null | 'emoji' | 'attach'

    // -- Menu groupe (bottom sheet) --
    const [showGroupMenu, setShowGroupMenu] = useState(false);
    const [leaveLoading, setLeaveLoading] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 1024px)');
        const apply = () => setViewportNarrow(mq.matches);
        apply();
        mq.addEventListener('change', apply);
        return () => mq.removeEventListener('change', apply);
    }, []);

    useEffect(() => {
        setSgMobilePanel('feed');
    }, [groupId]);

    useEffect(() => {
        loadGroupData();

        const interval = setInterval(() => {
            if (!document.hidden) {
                loadGroupData(true);
            }
        }, 10000);

        return () => clearInterval(interval);
    }, [groupId, user?.id]);

    useEffect(() => {
        if ((!isMember && !group?.viewer_is_admin) || !groupId || group?.type !== 'closed') {
            setMembersList([]);
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const { data } = await axios.get(`/students/${user.id}/groups/${groupId}/members`);
                if (!cancelled) setMembersList(data || []);
            } catch {
                if (!cancelled) setMembersList([]);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isMember, group?.viewer_is_admin, groupId, group?.type, user?.id]);

    useEffect(() => {
        if (!showAddMembersModal) return;
        setAddMembersQuery('');
        setAddMembersResults([]);
        setSelectedMemberUids([]);
    }, [showAddMembersModal]);

    useEffect(() => {
        if (!showAddMembersModal) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setShowAddMembersModal(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showAddMembersModal]);

    useEffect(() => {
        if (!showAddMembersModal) return;
        const q = addMembersQuery.trim();
        if (addMembersDebounceRef.current) clearTimeout(addMembersDebounceRef.current);
        if (q.length < 2) {
            setAddMembersResults([]);
            setAddMembersSearching(false);
            return;
        }
        setAddMembersSearching(true);
        addMembersDebounceRef.current = setTimeout(async () => {
            try {
                const { data } = await axios.get(`/students/${user.id}/search`, { params: { q } });
                const students = data?.students || [];
                const memberUidSet = new Set((membersList || []).map((m) => m.id).filter(Boolean));
                const filtered = students.filter(
                    (s) => s.uid && String(s.uid) !== String(user.id) && !memberUidSet.has(s.uid)
                );
                setAddMembersResults(filtered);
            } catch {
                setAddMembersResults([]);
            } finally {
                setAddMembersSearching(false);
            }
        }, 350);
        return () => {
            if (addMembersDebounceRef.current) clearTimeout(addMembersDebounceRef.current);
        };
    }, [addMembersQuery, showAddMembersModal, user?.id, membersList]);

    // Charger le profil de l'admin dès que creator_uid est connu
    useEffect(() => {
        const adminUid = group?.creator_uid || group?.created_by;
        if (!adminUid) return;
        // D'abord chercher dans membersList (déjà chargé pour groupes privés)
        const adminFromList = membersList.find((m) => m.is_admin);
        if (adminFromList) {
            setGroupAdmin(adminFromList);
            return;
        }
        // Sinon appel API avec creator_uid ou created_by
        axios.get(`/students/${adminUid}`)
            .then(({ data }) => setGroupAdmin(data))
            .catch(() => setGroupAdmin(null));
    }, [group?.creator_uid, group?.created_by, membersList]);

    // -- Handlers compositeur inline --
    const handlePostSend = async (e) => {
        if (e) e.preventDefault();
        if (!postText.trim() || postSending) return;
        setPostSending(true);
        const text = postText;
        setPostText('');
        try {
            const res = await axios.post('/social/posts', {
                authorId: user.id,
                authorType: role || 'student',
                content: text,
                groupId
            });
            setLatestPost(res.data);
        } catch (err) {
            console.error('Erreur publication:', err);
            setPostText(text); // restaurer si erreur
        } finally {
            setPostSending(false);
        }
    };

    const handlePostLocation = async (location) => {
        setPostSending(true);
        try {
            const res = await axios.post('/social/posts', {
                authorId: user.id,
                authorType: role || 'student',
                content: location,
                mediaType: 'location',
                groupId
            });
            setLatestPost(res.data);
        } catch (err) {
            console.error('Erreur localisation:', err);
        } finally {
            setPostSending(false);
        }
    };

    const handlePostFileSelect = async (file, type) => {
        if (file.type.startsWith('video/')) {
            if (file.size > MAX_VIDEO_SIZE_BYTES) {
                alert(`Vidéo trop volumineuse (max. ${formatMaxVideoSizeLabel()}).`);
                return;
            }
            try {
                const d = await getVideoDurationFromFile(file);
                if (d > MAX_VIDEO_DURATION_SEC) {
                    alert(`Vidéo trop longue (max. ${formatMaxVideoDurationLabel()}).`);
                    return;
                }
            } catch {
                alert('Impossible de lire la durée de cette vidéo.');
                return;
            }
        }
        const formData = new FormData();
        formData.append('file', file);
        setPostSending(true);
        try {
            const uploadRes = await axios.post('/upload/media', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            });
            const { url, type: t } = uploadRes.data;
            const res = await axios.post('/social/posts', {
                authorId: user.id,
                authorType: role || 'student',
                content: url,
                mediaType: t,
                mediaUrl: url,
                groupId
            });
            setLatestPost(res.data);
        } catch (err) {
            console.error('Erreur upload:', err);
        } finally {
            setPostSending(false);
        }
    };

    // -- Quitter la communauté --
    const handleLeaveGroup = async () => {
        if (leaveLoading) return;
        setLeaveLoading(true);
        setShowGroupMenu(false);
        try {
            await axios.delete(`/students/${user.id}/groups/${groupId}/leave`);
            navigate(hubPath);
        } catch (err) {
            alert(err.response?.data?.error || 'Erreur lors de la sortie du groupe.');
            setLeaveLoading(false);
        }
    };

    const loadGroupData = async (silent = false) => {
        try {
            if (!silent) setLoading(true);            setAccessDenied(false);
            const groupsRes = await axios.get(`/students/${user.id}/groups`);
            setMyGroups(groupsRes.data || []);
            const membership = groupsRes.data.find((g) => String(g.group?.id) === String(groupId));

            if (membership) {
                const { data: detail } = await axios
                    .get(`/students/groups/${groupId}`, { params: { viewer: user.id } })
                    .catch(() => ({ data: null }));
                // detail a la priorité — il contient creator_first_name, creator_last_name, creator_avatar_url
                const merged = { ...membership.group, ...(detail || {}) };
                setGroup(merged);
                setIsMember(true);
                setEditGroupForm({
                    name: merged.name,
                    description: merged.description || ''
                });
            } else {
                const groupRes = await axios.get(`/students/groups/${groupId}`, { params: { viewer: user.id } });
                setGroup(groupRes.data);
                setIsMember(false);
            }
            setLoading(false);
        } catch (error) {
            console.error('Erreur chargement groupe:', error);
            const st = error.response?.status;
            if (st === 403 || st === 401) {
                setAccessDenied(true);
                setIsMember(false);
                setGroup(null);
                setLoading(false);
                return;
            }
            if (role === 'organization') {
                try {
                    const groupRes = await axios.get(`/students/groups/${groupId}`, { params: { viewer: user?.id } });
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

    const handleInviteMember = async (e) => {
        e?.preventDefault();
        const email = inviteEmail.trim();
        if (!email || !isAdmin) return;
        setInviteBusy(true);
        try {
            await axios.post(`/students/${user.id}/groups/${groupId}/members`, { email });
            setInviteEmail('');
            const { data } = await axios.get(`/students/${user.id}/groups/${groupId}/members`);
            setMembersList(data || []);
        } catch (err) {
            alert(err.response?.data?.error || "Impossible d'ajouter ce membre.");
        } finally {
            setInviteBusy(false);
        }
    };

    const toggleSelectMemberUid = (uid) => {
        if (!uid) return;
        setSelectedMemberUids((prev) =>
            prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]
        );
    };

    const handleConfirmAddMembersBatch = async () => {
        if (!isAdmin || !selectedMemberUids.length) return;
        setAddMembersBatchBusy(true);
        try {
            const { data } = await axios.post(`/students/${user.id}/groups/${groupId}/members/batch`, {
                studentUids: selectedMemberUids
            });
            const { added = [], alreadyMember = [], errors = [] } = data || {};
            const { data: fresh } = await axios.get(`/students/${user.id}/groups/${groupId}/members`);
            setMembersList(fresh || []);
            await loadGroupData(true);
            setShowAddMembersModal(false);
            if (errors.length) {
                alert(
                    "Certaines invitations n'ont pas abouti :\n" +
                        errors.map((e) => e.message || e.uid).join('\n')
                );
            } else if (alreadyMember.length && added.length === 0) {
                alert('Ces comptes sont déjà membres du groupe.');
            } else if (alreadyMember.length) {
                alert(
                    `${added.length} membre(s) ajouté(s). ${alreadyMember.length} étaient déjà dans le groupe.`
                );
            }
        } catch (err) {
            alert(err.response?.data?.error || "Impossible d'ajouter ces membres.");
        } finally {
            setAddMembersBatchBusy(false);
        }
    };

    const handleRemoveMember = async (targetUid) => {
        if (!isAdmin || !targetUid) return;
        if (!window.confirm('Retirer ce membre du groupe ?')) return;
        try {
            await axios.delete(`/students/${user.id}/groups/${groupId}/members/${targetUid}`);
            const { data } = await axios.get(`/students/${user.id}/groups/${groupId}/members`);
            setMembersList(data || []);
        } catch (err) {
            alert(err.response?.data?.error || 'Erreur lors du retrait.');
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

    if (loading) return <EliteLoading />;

    if (accessDenied) {
        return (
            <div className="student-group-page">
                <div className="join-cta-card" style={{ margin: '2rem auto', maxWidth: 520, textAlign: 'center' }}>
                    <div className="join-cta-icon">
                        <Lock size={48} />
                    </div>
                    <h2>Groupe privé</h2>
                    <p>
                        Cet espace n’est pas listé comme une communauté ouverte. Vous y accédez uniquement si
                        l’administrateur vous a ajoutée avec un compte utilisateur existant.
                    </p>
                    <button className="join-now-btn" onClick={() => navigate('/dashboard/communities')}>
                        Retour aux communautés
                    </button>
                </div>
            </div>
        );
    }

    const isClosed = group?.type === 'closed';
    /** API + repli si cache : admin = viewer_is_admin ou uid cr�ateur = utilisateur connect� */
    const isAdmin =
        !!group?.viewer_is_admin ||
        (!!group?.creator_uid && !!user?.id && String(group.creator_uid) === String(user.id));

    // L'admin est toujours membre de sa propre communaut�
    const effectiveIsMember = isMember || isAdmin;

    const groupAvatarSrc = group?.avatar_url ? getAvatarUrl(group.avatar_url) : null;
    const memberCount = group?.member_count ?? membersList?.length ?? 0;
    // Sur mobile, la sidebar desktop est toujours cach�e � on utilise le panneau plein �cran � la place
    const shellSidebarHidden = viewportNarrow;
    const shellChatHidden = false; // le chat est toujours visible, le panneau info se superpose
    const hubPath = isClosed ? '/dashboard/private-groups' : '/dashboard/communities';

    /** Mobile : sur le panneau � Infos �, le chevron revient au fil ; sinon on quitte le groupe vers la liste. */
    const handleBackFromSidebar = () => {
        if (viewportNarrow && sgMobilePanel === 'info') {
            setSgMobilePanel('feed');
        } else {
            navigate(hubPath);
        }
    };

    /** Depuis le fil (mobile) : retour = liste des groupes / communaut�s, pas ouverture du panneau infos. */
    const handleBackFromFeed = () => {
        navigate(hubPath);
    };

    const coverHeaderStyle =
        group?.cover_url != null && String(group.cover_url).length > 0
            ? {
                  backgroundImage: `linear-gradient(90deg, rgba(248,250,252,0.97) 0%, rgba(248,250,252,0.9) 50%, rgba(248,250,252,0.78) 100%), url(${getImageUrl(group.cover_url)})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
              }
            : undefined;

    return (
        <>
            {/* -- Bottom sheet menu groupe -- */}
            {showGroupMenu && createPortal(
                <>
                    <div
                        className="post-menu-backdrop post-menu-backdrop--sheet"
                        role="presentation"
                        aria-hidden
                        onClick={() => setShowGroupMenu(false)}
                    />
                    <div
                        className="post-sheet post-sheet--ig"
                        role="dialog"
                        aria-modal="true"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="post-sheet__handle" aria-hidden />
                        <div className="post-dropdown post-dropdown--ig post-dropdown--sheet" role="menu">
                            {!isAdmin && effectiveIsMember && (
                                <button
                                    className="dropdown-item danger"
                                    role="menuitem"
                                    onClick={handleLeaveGroup}
                                    disabled={leaveLoading}
                                >
                                    <span style={{ fontSize: '1.1rem' }}>??</span>
                                    {leaveLoading ? 'D�part en cours�' : 'Quitter la communaut�'}
                                </button>
                            )}
                            <button
                                className="dropdown-item"
                                role="menuitem"
                                onClick={() => setShowGroupMenu(false)}
                            >
                                <span style={{ fontSize: '1.1rem' }}>?</span>
                                Annuler
                            </button>
                        </div>
                    </div>
                </>,
                document.body
            )}

                <div className="messaging-page student-group-messaging-wa">
                    <input
                        type="file"
                        id="community-avatar-upload"
                        hidden
                        accept="image/*"
                        onChange={handleAvatarChange}
                    />
                    <input
                        type="file"
                        id="community-cover-upload"
                        hidden
                        accept="image/*"
                        onChange={handleCoverChange}
                    />
                    <div className="messaging-container">
                        <aside className={`messaging-sidebar ${shellSidebarHidden ? 'hidden-mobile' : ''}`}>
                            <div className="sidebar-header">
                                <button
                                    type="button"
                                    className="messenger-back-dashboard"
                                    onClick={handleBackFromSidebar}
                                    aria-label={
                                        viewportNarrow && sgMobilePanel === 'info'
                                            ? 'Retour au fil d�actualit�'
                                            : 'Retour � la liste'
                                    }
                                    title={
                                        viewportNarrow && sgMobilePanel === 'info'
                                            ? 'Retour au fil d’actualité'
                                            : 'Retour à la liste des groupes'
                                    }
                                >
                                    <ChevronLeft size={22} strokeWidth={2.25} />
                                </button>
                                <div className="sidebar-header-title">
                                    <h1>{group?.name}</h1>
                                    <span className="sidebar-header-sub">
                                        {isClosed ? 'Groupe privé • Brainet' : 'Communauté • Brainet'}
                                    </span>
                                </div>
                                <div className="user-avatar-small">
                                    {groupAvatarSrc ? (
                                        <img src={groupAvatarSrc} alt="" />
                                    ) : (
                                        <div className="avatar-placeholder-small">
                                            <Users size={18} />
                                        </div>
                                    )}
                                </div>
                                <div className="header-actions">
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            className="header-icon-btn"
                                            onClick={() => setShowEditGroupModal(true)}
                                            aria-label="Paramètres"
                                            title="Paramètres"
                                        >
                                            <Settings size={20} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="conversations-list sg-private-sidebar-scroll sg-private-sidebar--pro">
                                <section className="sg-private-section sg-private-section--about" aria-labelledby="sg-about-heading">
                                    <h2 id="sg-about-heading" className="sg-private-section-title">
                                        À propos
                                    </h2>
                                <div className="sg-private-about">
                                    <p className="sg-private-about-text">
                                        {group?.description ||
                                            (isClosed
                                                ? 'Espace de collaboration réservé aux membres invités.'
                                                : "Espace ouvert : partagez, posez des questions et échangez avec les membres.")}
                                    </p>
                                    <div className="sg-private-meta">
                                        <Clock size={14} />
                                        <span>
                                            Créé le{' '}
                                            {group?.created_at
                                                ? new Date(group.created_at).toLocaleDateString('fr-FR', {
                                                      day: 'numeric',
                                                      month: 'long',
                                                      year: 'numeric'
                                                  })
                                                : '—'}
                                        </span>
                                    </div>
                                    {!isClosed && (
                                        <div className="sg-private-meta sg-private-meta--second">
                                            <ShieldCheck size={14} color="#f59e0b" />
                                            <span>Communauté Brainet</span>
                                        </div>
                                    )}
                                    {groupAdmin && (
                                        <div className="sg-private-meta sg-private-meta--admin">
                                            <div className="sg-admin-avatar">
                                                {groupAdmin.avatar_url
                                                    ? <img src={getAvatarUrl(groupAdmin.avatar_url)} alt="" />
                                                    : <User size={14} />
                                                }
                                            </div>
                                            <span>
                                    Admin :{' '}
                                    <strong>
                                        {[groupAdmin.first_name, groupAdmin.last_name].filter(Boolean).join(' ') || groupAdmin.name || groupAdmin.email || '—'}
                                    </strong>
                                </span>
                                        </div>
                                    )}
                                    {isAdmin && group?.cover_url && (
                                        <label htmlFor="community-cover-upload" className="sg-private-cover-link">
                                            <Camera size={14} />
                                            Changer la photo de couverture
                                        </label>
                                    )}
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            className="sg-private-avatar-link"
                                            onClick={() => document.getElementById('community-avatar-upload')?.click()}
                                        >
                                            <Camera size={14} />
                                            Photo du groupe
                                        </button>
                                    )}
                                </div>
                                </section>

                                {isClosed && effectiveIsMember && (
                                    <section className="sg-private-section sg-private-section--members" aria-labelledby="sg-members-heading">
                                    <div className="sg-private-members-block">
                                        <h2 id="sg-members-heading" className="sg-private-section-title">
                                            Membres
                                        </h2>
                                        {isAdmin ? (
                                            <p className="sg-members-hint">
                                                Ajoutez des comptes Brainet : recherche puis sélection, ou par e-mail.
                                            </p>
                                        ) : (
                                            <p className="sg-private-members-sub">Membres invités par l’administrateur.</p>
                                        )}
                                        {isAdmin && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="sg-add-members-btn"
                                                    onClick={() => setShowAddMembersModal(true)}
                                                >
                                                    <UserPlus size={18} strokeWidth={2} />
                                                    Ajouter des membres
                                                </button>
                                                <form onSubmit={handleInviteMember} className="sg-invite-email-form">
                                                    <label className="sg-invite-email-label">Ou par e-mail</label>
                                                    <div className="sg-invite-email-row">
                                                        <input
                                                            type="email"
                                                            className="elite-input"
                                                            placeholder="adresse@exemple.com"
                                                            value={inviteEmail}
                                                            onChange={(e) => setInviteEmail(e.target.value)}
                                                        />
                                                        <button
                                                            type="submit"
                                                            className="join-now-btn sg-invite-email-submit"
                                                            disabled={inviteBusy || !inviteEmail.trim()}
                                                        >
                                                            {inviteBusy ? <Loader2 className="spinner-mini" /> : 'Inviter'}
                                                        </button>
                                                    </div>
                                                </form>
                                            </>
                                        )}
                                        <ul className="sg-private-member-list">
                                            {membersList.map((m) => (
                                                <li key={m.student_pk || m.id} className="sg-private-member-row">
                                                    <span>
                                                        {m.first_name} {m.last_name}
                                                        <small>{m.email}</small>
                                                    </span>
                                                    {m.is_admin ? (
                                                        <span className="meta-item">Admin</span>
                                                    ) : isAdmin ? (
                                                        <button
                                                            type="button"
                                                            className="sg-private-remove-member"
                                                            onClick={() => handleRemoveMember(m.id)}
                                                            title="Retirer ce membre"
                                                        >
                                                            Retirer
                                                        </button>
                                                    ) : null}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    </section>
                                )}

                                {!effectiveIsMember && isClosed && (
                                    <div className="sg-private-locked-hint">
                                        <Lock size={28} />
                                        <p>Accès sur invitation uniquement.</p>
                                    </div>
                                )}

                                {!effectiveIsMember && !isClosed && (
                                    <div className="sg-private-community-join-hint">
                                        <Users size={28} />
                                        <p>
                                            Ouvrez le fil à droite pour découvrir les publications, puis rejoignez la
                                            communauté pour participer.
                                        </p>
                                    </div>
                                )}

                                {effectiveIsMember && isAdmin && (
                                    <section className="sg-private-section sg-private-section--perms" aria-labelledby="sg-perms-heading">
                                    <div className="sg-private-perms">
                                        <h2 id="sg-perms-heading" className="sg-private-section-title">
                                            Publications
                                        </h2>
                                        <p className="sg-private-perms-desc">Qui peut publier dans ce groupe ?</p>
                                        <div className="permission-toggle-group">
                                            <button
                                                type="button"
                                                className={`perm-btn ${group?.who_can_post !== 'admin' ? 'active' : ''}`}
                                                onClick={() => togglePermissions('all')}
                                            >
                                                Tout le monde
                                            </button>
                                            <button
                                                type="button"
                                                className={`perm-btn ${group?.who_can_post === 'admin' ? 'active' : ''}`}
                                                onClick={() => togglePermissions('admin')}
                                            >
                                                Annonce (Admin)
                                            </button>
                                        </div>
                                    </div>
                                    </section>
                                )}
                            </div>

                        </aside>

                        <main className="chat-area">
                            {/* -- Panneau info plein �cran mobile -- */}
                            {viewportNarrow && sgMobilePanel === 'info' && (
                                <div className="sg-info-panel-mobile">
                                    <div className="sg-info-panel-header">
                                        <button
                                            type="button"
                                            className="sg-info-panel-back"
                                            onClick={() => setSgMobilePanel('feed')}
                                            aria-label="Retour au fil"
                                        >
                                            <ChevronLeft size={22} strokeWidth={2.25} />
                                        </button>
                                        <span className="sg-info-panel-title">Infos du groupe</span>
                                    </div>
                                    <div className="sg-info-panel-body">
                                        {/* Avatar + nom */}
                                        <div className="sg-info-hero">
                                            <div className="sg-info-hero-avatar">
                                                {groupAvatarSrc
                                                    ? <img src={groupAvatarSrc} alt="" />
                                                    : <Users size={32} strokeWidth={1.75} />
                                                }
                                            </div>
                                            <h2 className="sg-info-hero-name">{group?.name}</h2>
                                            <span className="sg-info-hero-type">
                                                {isClosed ? 'Groupe privé' : 'Communauté'} • {memberCount} membre{memberCount !== 1 ? 's' : ''}
                                            </span>
                                        </div>

                                        {/* � propos */}
                                        <section className="sg-info-section">
                                            <h3 className="sg-info-section-title">� propos</h3>
                                            <p className="sg-info-about-text">
                                                {group?.description ||
                                                    (isClosed
                                                        ? 'Espace de collaboration réservé aux membres invités.'
                                                        : 'Espace ouvert : partagez, posez des questions et échangez avec les membres.')}
                                            </p>
                                            <div className="sg-info-meta-row">
                                                <Clock size={14} />
                                                <span>
                                                    Créé le{' '}
                                                    {group?.created_at
                                                        ? new Date(group.created_at).toLocaleDateString('fr-FR', {
                                                              day: 'numeric',
                                                              month: 'long',
                                                              year: 'numeric'
                                                          })
                                                        : '—'}
                                                </span>
                                            </div>
                                            {!isClosed && (
                                                <div className="sg-info-meta-row">
                                                    <ShieldCheck size={14} color="#f59e0b" />
                                                    <span>Communauté Brainet</span>
                                                </div>
                                            )}
                                            {groupAdmin && (
                                                <div className="sg-info-meta-row sg-info-meta-row--admin">
                                                    <div className="sg-admin-avatar">
                                                        {groupAdmin.avatar_url
                                                            ? <img src={getAvatarUrl(groupAdmin.avatar_url)} alt="" />
                                                            : <User size={14} />
                                                        }
                                                    </div>
                                                    <span>
                                                        Admin :{' '}
                                                        <strong>
                                                            {[groupAdmin.first_name, groupAdmin.last_name].filter(Boolean).join(' ') || groupAdmin.name || groupAdmin.email || '�'}
                                                        </strong>
                                                    </span>
                                                </div>
                                            )}
                                            {isAdmin && (
                                                <div className="sg-info-admin-actions">
                                                    {group?.cover_url && (
                                                        <label htmlFor="community-cover-upload" className="sg-info-action-link">
                                                            <Camera size={14} />
                                                            Changer la photo de couverture
                                                        </label>
                                                    )}
                                                    <button
                                                        type="button"
                                                        className="sg-info-action-link"
                                                        onClick={() => document.getElementById('community-avatar-upload')?.click()}
                                                    >
                                                        <Camera size={14} />
                                                        Photo du groupe
                                                    </button>
                                                </div>
                                            )}
                                        </section>

                                        {/* Membres (groupe priv�) */}
                                        {isClosed && effectiveIsMember && (
                                            <section className="sg-info-section">
                                                <h3 className="sg-info-section-title">Membres</h3>
                                                {isAdmin ? (
                                                    <>
                                                        <p className="sg-info-hint">
                                                            Ajoutez des comptes Brainet : recherche puis s�lection, ou par e-mail.
                                                        </p>
                                                        <button
                                                            type="button"
                                                            className="sg-add-members-btn"
                                                            onClick={() => setShowAddMembersModal(true)}
                                                        >
                                                            <UserPlus size={18} strokeWidth={2} />
                                                            Ajouter des membres
                                                        </button>
                                                        <form onSubmit={handleInviteMember} className="sg-invite-email-form">
                                                            <label className="sg-invite-email-label">Ou par e-mail</label>
                                                            <div className="sg-invite-email-row">
                                                                <input
                                                                    type="email"
                                                                    className="elite-input"
                                                                    placeholder="adresse@exemple.com"
                                                                    value={inviteEmail}
                                                                    onChange={(e) => setInviteEmail(e.target.value)}
                                                                />
                                                                <button
                                                                    type="submit"
                                                                    className="join-now-btn sg-invite-email-submit"
                                                                    disabled={inviteBusy || !inviteEmail.trim()}
                                                                >
                                                                    {inviteBusy ? <Loader2 className="spinner-mini" /> : 'Inviter'}
                                                                </button>
                                                            </div>
                                                        </form>
                                                    </>
                                                ) : (
                                                    <p className="sg-info-hint">Membres invités par l'administrateur.</p>
                                                )}
                                                <ul className="sg-private-member-list">
                                                    {membersList.map((m) => (
                                                        <li key={m.student_pk || m.id} className="sg-private-member-row">
                                                            <span>
                                                                {m.first_name} {m.last_name}
                                                                <small>{m.email}</small>
                                                            </span>
                                                            {m.is_admin ? (
                                                                <span className="meta-item">Admin</span>
                                                            ) : isAdmin ? (
                                                                <button
                                                                    type="button"
                                                                    className="sg-private-remove-member"
                                                                    onClick={() => handleRemoveMember(m.id)}
                                                                    title="Retirer ce membre"
                                                                >
                                                                    Retirer
                                                                </button>
                                                            ) : null}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </section>
                                        )}

                                        {/* Permissions (admin seulement) */}
                                        {effectiveIsMember && isAdmin && (
                                            <section className="sg-info-section">
                                                <h3 className="sg-info-section-title">Publications</h3>
                                                <p className="sg-info-hint">Qui peut publier dans ce groupe ?</p>
                                                <div className="permission-toggle-group">
                                                    <button
                                                        type="button"
                                                        className={`perm-btn ${group?.who_can_post !== 'admin' ? 'active' : ''}`}
                                                        onClick={() => togglePermissions('all')}
                                                    >
                                                        Tout le monde
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={`perm-btn ${group?.who_can_post === 'admin' ? 'active' : ''}`}
                                                        onClick={() => togglePermissions('admin')}
                                                    >
                                                        Annonce (Admin)
                                                    </button>
                                                </div>
                                            </section>
                                        )}

                                        {/* Quitter le groupe */}
                                        {effectiveIsMember && !isAdmin && (
                                            <section className="sg-info-section sg-info-section--danger">
                                                <button
                                            type="button"
                                            className="sg-info-leave-btn"
                                            onClick={handleLeaveGroup}
                                            disabled={leaveLoading}
                                        >
                                            {leaveLoading ? 'Départ en cours…' : '🚪 Quitter le groupe'}
                                        </button>
                                            </section>
                                        )}
                                    </div>
                                </div>
                            )}
                            <header className="chat-header sg-private-chat-header" style={coverHeaderStyle}>
                                <div className="header-left">
                                    <button
                                        type="button"
                                        className="back-btn sg-private-back-to-sidebar"
                                        onClick={handleBackFromFeed}
                                        aria-label="Retour à la liste des groupes"
                                        title="Retour à la liste"
                                    >
                                        <ChevronLeft size={24} />
                                    </button>
                                    <div className="chat-avatar">
                                        {groupAvatarSrc ? (
                                            <img src={groupAvatarSrc} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder">
                                                <Users size={20} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="chat-user-info">
                                        <div className="chat-user-name-with-badge">
                                            <h3>{group?.name}</h3>
                                        </div>
                                        <span className="chat-user-subtitle">
                                            {isClosed ? 'Groupe privé' : 'Communauté'}
                                            {memberCount > 0
                                                ? ` • ${memberCount} membre${memberCount > 1 ? 's' : ''}`
                                                : ''}
                                        </span>
                                    </div>
                                </div>
                                <div className="header-right">
                                    {isClosed && isAdmin && (
                                        <button
                                            type="button"
                                            className="header-icon-btn"
                                            onClick={() => setShowAddMembersModal(true)}
                                            title="Ajouter des membres"
                                            aria-label="Ajouter des membres"
                                        >
                                            <UserPlus size={20} />
                                        </button>
                                    )}
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            className="header-icon-btn"
                                            onClick={() => setShowEditGroupModal(true)}
                                            title="Paramètres du groupe"
                                            aria-label="Paramètres"
                                        >
                                            <Settings size={20} />
                                        </button>
                                    )}
                                    {viewportNarrow ? (
                                        <button
                                            type="button"
                                            className={`header-icon-btn sg-private-header-info-btn${
                                                sgMobilePanel === 'info' ? ' is-active' : ''
                                            }`}
                                            title="Infos et membres"
                                            aria-label="Voir les infos et les membres"
                                            onClick={() => setSgMobilePanel('info')}
                                        >
                                            <Info size={20} />
                                        </button>
                                    ) : null}
                                    {effectiveIsMember && !isAdmin && (
                                        <button
                                            type="button"
                                            className="header-icon-btn"
                                            title="Options"
                                            aria-label="Options du groupe"
                                            onClick={() => setShowGroupMenu(true)}
                                        >
                                            <MoreVertical size={20} />
                                        </button>
                                    )}
                                </div>
                            </header>

                            <div className="messages-container sg-private-feed-panel">
                                {!effectiveIsMember ? (
                                    <>
                                        {!isClosed ? (
                                            <div className="sg-private-chat-empty sg-private-chat-join">
                                                <Users size={40} />
                                                <h3>Rejoindre la communauté</h3>
                                                <p>
                                                    Vous n&apos;êtes pas encore membre de <strong>{group?.name}</strong>.
                                                    Rejoignez pour publier et commenter.
                                                </p>
                                                <button
                                                    type="button"
                                                    className="join-now-btn"
                                                    onClick={handleJoin}
                                                    disabled={joinLoading}
                                                >
                                                    {joinLoading ? (
                                                        <Loader2 className="spinner-mini" />
                                                    ) : (
                                                        'Rejoindre la communauté'
                                                    )}
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="sg-private-chat-empty">
                                                <Lock size={40} />
                                                <h3>Groupe sur invitation</h3>
                                                <p>
                                                    Les groupes privés ne sont pas ouverts à l'inscription libre.
                                                    Demandez à l'administrateur de vous ajouter avec l'e-mail de votre
                                                    compte Brainet.
                                                </p>
                                            </div>
                                        )}
                                        <div className="feed-stream-wrapper sg-private-feed-inner sg-private-feed-inner--nonmember">
                                            <SocialFeed
                                                user={user}
                                                role={role}
                                                filterMode="groups"
                                                groups={myGroups}
                                                groupId={groupId}
                                                groupAdminId={group?.creator_uid}
                                                externalNewPost={latestPost}
                                                smartFeedEnabled={true}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <div className="feed-stream-wrapper sg-private-feed-inner">
                                        <SocialFeed
                                            user={user}
                                            role={role}
                                            filterMode="groups"
                                            groups={myGroups}
                                            groupId={groupId}
                                            groupAdminId={group?.creator_uid}
                                            externalNewPost={latestPost}
                                            smartFeedEnabled={true}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Barre de composition fixe en bas */}
                            {effectiveIsMember && (
                                <footer className="chat-footer sg-chat-footer-composer">
                                    {(group?.who_can_post !== 'admin' || isAdmin) ? (
                                        <>
                                            <ComposerToolbar.Panel
                                                panel={cmpPanel}
                                                onClose={() => setCmpPanel(null)}
                                                onEmoji={(emoji) => setPostText((prev) => prev + emoji)}
                                                onFileSelect={handlePostFileSelect}
                                                onLocation={handlePostLocation}
                                            />
                                            <div className="modern-input-wrapper">
                                                <ComposerToolbar.Buttons
                                                    panel={cmpPanel}
                                                    onToggle={setCmpPanel}
                                                    disabled={postSending}
                                                />
                                                <form className="modern-input-form" onSubmit={handlePostSend}>
                                                    <input
                                                        type="text"
                                                        placeholder={`Publier dans ${group?.name}`}
                                                        value={postText}
                                                        onChange={(e) => setPostText(e.target.value)}
                                                        disabled={postSending}
                                                    />
                                                </form>
                                                <div className="input-right-actions">
                                                    <button
                                                        className="send-btn-modern"
                                                        type="button"
                                                        onClick={handlePostSend}
                                                        disabled={!postText.trim() || postSending}
                                                        aria-label="Publier"
                                                    >
                                                        {postSending ? <Loader2 size={20} className="spinner-mini" /> : <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />}
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="readonly-notice sg-private-readonly">
                                            <Lock size={20} />
                                            <p>Seul l'administrateur peut publier (mode annonce).</p>
                                        </div>
                                    )}
                                </footer>
                            )}

                                                </main>
                    </div>
                </div>

            {/* Ajouter des membres (groupe priv�, admin) */}
            {showAddMembersModal && isClosed && isAdmin && (
                <div
                    className="sg-modal-pro-overlay"
                    onClick={() => setShowAddMembersModal(false)}
                    role="presentation"
                >
                    <div
                        className="sg-modal-pro sg-modal-pro--add-members"
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="sg-add-members-title"
                    >
                        <div className="sg-modal-pro-accent" aria-hidden />
                        <div className="sg-modal-pro-header">
                            <div className="sg-modal-pro-header-text">
                                <p className="sg-modal-pro-eyebrow">Invitation</p>
                                <h3 id="sg-add-members-title">Ajouter des membres</h3>
                                <p className="sg-modal-pro-subtitle">
                                    Recherchez des comptes Brainet existants. Les membres déjà présents sont exclus de la recherche.
                                    liste.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="sg-modal-pro-close"
                                onClick={() => setShowAddMembersModal(false)}
                                aria-label="Fermer"
                            >
                                <X size={18} strokeWidth={2.25} />
                            </button>
                        </div>
                        <div className="sg-add-members-body sg-modal-pro-body sg-modal-pro-body--add-members">
                            <div className="sg-add-members-search-wrap">
                                <Search size={18} className="sg-add-members-search-icon" aria-hidden />
                                <input
                                    type="search"
                                    className="elite-input sg-add-members-search-input"
                                    placeholder="Prénom, nom ou e-mail…"
                                    value={addMembersQuery}
                                    onChange={(e) => setAddMembersQuery(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <p className="sg-add-members-help">Minimum 2 caractères pour lancer la recherche.</p>
                            <div className="sg-add-members-list" role="listbox" aria-multiselectable="true">
                                {addMembersSearching && (
                                    <div className="sg-add-members-status">
                                        <Loader2 className="spinner-mini" aria-hidden />
                                        Recherche…
                                    </div>
                                )}
                                {!addMembersSearching && addMembersQuery.trim().length >= 2 && addMembersResults.length === 0 && (
                                    <div className="sg-add-members-empty">Aucun résultat.</div>
                                )}
                                {!addMembersSearching &&
                                    addMembersResults.map((s) => {
                                        const uid = s.uid;
                                        const selected = selectedMemberUids.includes(uid);
                                        const name =
                                            `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Membre';
                                        const av = s.avatar_url ? getAvatarUrl(s.avatar_url) : null;
                                        return (
                                            <button
                                                key={uid}
                                                type="button"
                                                role="option"
                                                aria-selected={selected}
                                                className={`sg-add-members-row ${selected ? 'is-selected' : ''}`}
                                                onClick={() => toggleSelectMemberUid(uid)}
                                            >
                                                <span className={`sg-add-members-check ${selected ? 'is-on' : ''}`} aria-hidden>
                                                    {selected ? <Check size={14} strokeWidth={3} /> : null}
                                                </span>
                                                <span className="sg-add-members-avatar">
                                                    {av ? (
                                                        <img src={av} alt="" />
                                                    ) : (
                                                        <User size={18} />
                                                    )}
                                                </span>
                                                <span className="sg-add-members-meta">
                                                    <span className="sg-add-members-name">{name}</span>
                                                    <span className="sg-add-members-email">{s.email || ''}</span>
                                                </span>
                                            </button>
                                        );
                                    })}
                            </div>
                        </div>
                        <div className="sg-modal-pro-footer sg-add-members-footer">
                            <span className="sg-add-members-count">
                                {selectedMemberUids.length > 0
                                    ? `${selectedMemberUids.length} sélectionné${selectedMemberUids.length > 1 ? 's' : ''}`
                                    : 'Aucune sélection'}
                            </span>
                            <div className="sg-add-members-actions">
                                <button
                                    type="button"
                                    className="sg-modal-pro-btn sg-modal-pro-btn--ghost"
                                    onClick={() => setShowAddMembersModal(false)}
                                >
                                    Annuler
                                </button>
                                <button
                                    type="button"
                                    className="sg-modal-pro-btn sg-modal-pro-btn--primary"
                                    onClick={handleConfirmAddMembersBatch}
                                    disabled={addMembersBatchBusy || selectedMemberUids.length === 0}
                                >
                                    {addMembersBatchBusy ? (
                                        <Loader2 className="spinner-mini" aria-hidden />
                                    ) : (
                                        'Ajouter au groupe'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Paramètres du groupe / communauté */}
            {showEditGroupModal && (
                <div
                    className="sg-modal-pro-overlay"
                    onClick={() => setShowEditGroupModal(false)}
                    role="presentation"
                >
                    <div
                        className="sg-modal-pro sg-modal-pro--settings"
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="sg-settings-title"
                    >
                        <div className="sg-modal-pro-accent" aria-hidden />
                        <div className="sg-modal-pro-header">
                            <div className="sg-modal-pro-header-text">
                                <p className="sg-modal-pro-eyebrow">{isClosed ? 'Groupe privé' : 'Communauté'}</p>
                                <h3 id="sg-settings-title">Paramètres</h3>
                                <p className="sg-modal-pro-subtitle">
                                    {isClosed
                                        ? 'Nom et description visibles uniquement par les membres du groupe.'
                                        : 'Ces informations sont visibles par les membres et dans l’exploration des communautés.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="sg-modal-pro-close"
                                onClick={() => setShowEditGroupModal(false)}
                                aria-label="Fermer"
                            >
                                <X size={18} strokeWidth={2.25} />
                            </button>
                        </div>
                        <form className="sg-modal-pro-form" onSubmit={handleUpdateGroup}>
                            <div className="sg-modal-pro-body">
                                <div className="sg-modal-field">
                                    <label htmlFor="sg-edit-name">{isClosed ? 'Nom du groupe' : 'Nom de la communauté'}</label>
                                    <input
                                        id="sg-edit-name"
                                        type="text"
                                        className="sg-modal-pro-input"
                                        value={editGroupForm.name}
                                        onChange={(e) => setEditGroupForm({ ...editGroupForm, name: e.target.value })}
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                                <div className="sg-modal-field">
                                    <label htmlFor="sg-edit-desc">Description</label>
                                    <textarea
                                        id="sg-edit-desc"
                                        className="sg-modal-pro-textarea"
                                        rows={5}
                                        value={editGroupForm.description}
                                        onChange={(e) =>
                                            setEditGroupForm({ ...editGroupForm, description: e.target.value })
                                        }
                                        placeholder={
                                            isClosed
                                                ? 'Objectif du groupe, consignes pour les membres…'
                                                : 'Thème, règles de participation, public visé'
                                        }
                                    />
                                </div>
                            </div>
                            <div className="sg-modal-pro-footer">
                                <button
                                    type="button"
                                    className="sg-modal-pro-btn sg-modal-pro-btn--ghost"
                                    onClick={() => setShowEditGroupModal(false)}
                                >
                                    Annuler
                                </button>
                                <button type="submit" className="sg-modal-pro-btn sg-modal-pro-btn--primary">
                                    Enregistrer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default StudentGroup;
