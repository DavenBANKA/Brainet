import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Send,
    XCircle,
    Plus,
    Clock,
    AlertTriangle,
    Edit2,
    Trash2,
    ToggleLeft,
    ToggleRight,
    Calendar
} from 'lucide-react';

const Announcements = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [announcementToDelete, setAnnouncementToDelete] = useState(null);
    const [editingAnnouncement, setEditingAnnouncement] = useState(null);
    const [formData, setFormData] = useState({
        message: '',
        start_time: '',
        end_time: '',
        priority: 5,
        is_active: true,
        recurrence_type: 'daily',
        recurrence_interval: 1,
        recurrence_days: []
    });
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    useEffect(() => {
        loadAnnouncements();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadAnnouncements, 5000);
        return () => clearInterval(interval);
    }, []);

    const loadAnnouncements = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/announcements/all');
            setAnnouncements(res.data || []);
        } catch (error) {
            console.error("Error loading announcements", error);
            showToast("Erreur lors du chargement", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingAnnouncement) {
                await axios.put(`/announcements/${editingAnnouncement.id}`, formData);
                showToast("Annonce mise à jour avec succès", "success");
            } else {
                await axios.post('/announcements', formData);
                showToast("Annonce créée avec succès", "success");
            }
            setShowModal(false);
            setEditingAnnouncement(null);
            setFormData({ message: '', start_time: '', end_time: '', priority: 5, is_active: true, recurrence_type: 'daily', recurrence_interval: 1, recurrence_days: [] });
            loadAnnouncements();
        } catch (error) {
            console.error("Error saving announcement", error);
            showToast("Erreur lors de la sauvegarde", "error");
        }
    };

    const handleDeleteClick = (id) => {
        setAnnouncementToDelete(id);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!announcementToDelete) return;
        try {
            await axios.delete(`/announcements/${announcementToDelete}`);
            showToast("Annonce supprimée", "success");
            setShowDeleteModal(false);
            setAnnouncementToDelete(null);
            loadAnnouncements();
        } catch (error) {
            console.error("Error deleting announcement", error);
            showToast("Erreur lors de la suppression", "error");
        }
    };

    const handleToggleActive = async (announcement) => {
        try {
            await axios.put(`/announcements/${announcement.id}`, {
                is_active: !announcement.is_active
            });
            showToast(`Annonce ${!announcement.is_active ? 'activée' : 'désactivée'}`, "success");
            loadAnnouncements();
        } catch (error) {
            console.error("Error toggling announcement", error);
            showToast("Erreur lors du changement de statut", "error");
        }
    };

    const openEditModal = (announcement) => {
        setEditingAnnouncement(announcement);
        setFormData({
            message: announcement.message,
            start_time: announcement.start_time || '',
            end_time: announcement.end_time || '',
            priority: announcement.priority || 5,
            is_active: announcement.is_active,
            recurrence_type: announcement.recurrence_type || 'daily',
            recurrence_interval: announcement.recurrence_interval || 1,
            recurrence_days: announcement.recurrence_days || []
        });
        setShowModal(true);
    };

    const openCreateModal = () => {
        setEditingAnnouncement(null);
        setFormData({ message: '', start_time: '', end_time: '', priority: 5, is_active: true, recurrence_type: 'daily', recurrence_interval: 1, recurrence_days: [] });
        setShowModal(true);
    };

    if (loading) return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Chargement des annonces...</p>
        </div>
    );

    return (
        <>
            {/* Toast Notification */}
            {toast && (
                <div style={{
                    position: 'fixed',
                    top: '2rem',
                    right: '2rem',
                    zIndex: 9999,
                    padding: '1rem 1.5rem',
                    background: toast.type === 'success' ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    color: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    fontWeight: 600,
                    animation: 'slideInRight 0.3s ease'
                }}>
                    {toast.message}
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    animation: 'fadeIn 0.2s ease'
                }} onClick={() => setShowDeleteModal(false)}>
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '2rem',
                        maxWidth: '400px',
                        width: '90%',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                        animation: 'scaleIn 0.2s ease'
                    }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <AlertTriangle size={24} color="#ef4444" />
                            </div>
                            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Supprimer ?</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: '1.6' }}>
                            Êtes-vous sûr de vouloir supprimer cette annonce ? Cette action est irréversible.
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowDeleteModal(false)}
                                style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'white', cursor: 'pointer', fontWeight: 600 }}
                            >
                                Annuler
                            </button>
                            <button
                                onClick={confirmDelete}
                                style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: 600 }}
                            >
                                Supprimer
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9998,
                    animation: 'fadeIn 0.2s ease'
                }} onClick={() => setShowModal(false)}>
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '2rem',
                        maxWidth: '600px',
                        width: '90%',
                        maxHeight: '90vh',
                        overflow: 'auto',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                        animation: 'scaleIn 0.2s ease'
                    }} onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: '1.5rem' }}>{editingAnnouncement ? 'Modifier l\'annonce' : 'Nouvelle annonce'}</h2>
                        <form onSubmit={handleSubmit}>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem' }}>Message</label>
                                <textarea
                                    value={formData.message}
                                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                    placeholder="Votre annonce (supportez les @mentions)"
                                    required
                                    style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-light)', minHeight: '100px', fontSize: '0.95rem' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem' }}>Heure de début</label>
                                    <input
                                        type="time"
                                        value={formData.start_time}
                                        onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                                        style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--border-light)' }}
                                    />
                                    <small style={{ color: 'var(--text-muted)' }}>Optionnel</small>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem' }}>Heure de fin</label>
                                    <input
                                        type="time"
                                        value={formData.end_time}
                                        onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                                        style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--border-light)' }}
                                    />
                                    <small style={{ color: 'var(--text-muted)' }}>Optionnel</small>
                                </div>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem' }}>Répétition</label>
                                <select
                                    value={formData.recurrence_type}
                                    onChange={(e) => setFormData({ ...formData, recurrence_type: e.target.value })}
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--border-light)', marginBottom: '0.5rem' }}
                                >
                                    <option value="daily">Tous les jours</option>
                                    <option value="interval_days">Tous les X jours</option>
                                    <option value="weekly">Certains jours de la semaine</option>
                                    <option value="monthly">Un jour spécifique du mois</option>
                                </select>

                                {formData.recurrence_type === 'interval_days' && (
                                    <div style={{ marginTop: '0.5rem' }}>
                                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Répéter tous les (jours):</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={formData.recurrence_interval}
                                            onChange={(e) => setFormData({ ...formData, recurrence_interval: parseInt(e.target.value) })}
                                            style={{ width: '80px', padding: '8px', borderRadius: '8px', border: '1px solid var(--border-light)' }}
                                        />
                                    </div>
                                )}

                                {formData.recurrence_type === 'weekly' && (
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                                        {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map((day, idx) => (
                                            <button
                                                key={day}
                                                type="button"
                                                onClick={() => {
                                                    const days = [...formData.recurrence_days];
                                                    if (days.includes(idx)) {
                                                        setFormData({ ...formData, recurrence_days: days.filter(d => d !== idx) });
                                                    } else {
                                                        setFormData({ ...formData, recurrence_days: [...days, idx] });
                                                    }
                                                }}
                                                style={{
                                                    padding: '6px 12px',
                                                    borderRadius: '8px',
                                                    border: '1px solid var(--border-light)',
                                                    background: formData.recurrence_days.includes(idx) ? 'var(--accent-primary)' : 'white',
                                                    color: formData.recurrence_days.includes(idx) ? 'white' : 'var(--text-primary)',
                                                    cursor: 'pointer',
                                                    fontSize: '0.8rem'
                                                }}
                                            >
                                                {day}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {formData.recurrence_type === 'monthly' && (
                                    <div style={{ marginTop: '0.5rem' }}>
                                        <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Jour du mois (1-31):</label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="31"
                                            value={formData.recurrence_interval}
                                            onChange={(e) => setFormData({ ...formData, recurrence_interval: parseInt(e.target.value) })}
                                            style={{ width: '80px', padding: '8px', borderRadius: '8px', border: '1px solid var(--border-light)' }}
                                        />
                                    </div>
                                )}
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem' }}>Priorité: {formData.priority}</label>
                                <input
                                    type="range"
                                    min="0"
                                    max="10"
                                    value={formData.priority}
                                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                                    style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                                />
                                <small style={{ color: 'var(--text-muted)' }}>Plus élevée = affichée en premier</small>
                            </div>

                            <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <label style={{ fontWeight: 700 }}>Active</label>
                                <button
                                    type="button"
                                    onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: formData.is_active ? '#10b981' : '#cbd5e1' }}
                                >
                                    {formData.is_active ? <ToggleRight size={40} /> : <ToggleLeft size={40} />}
                                </button>
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'white', cursor: 'pointer', fontWeight: 600 }}
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    className="premium-btn"
                                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                                >
                                    <Send size={18} />
                                    {editingAnnouncement ? 'Mettre à jour' : 'Créer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="fade-in">
                <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Annonces Planifiées</h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Gérez vos annonces avec rotation automatique toutes les 5 minutes.</p>
                    </div>
                    <button
                        onClick={openCreateModal}
                        className="premium-btn"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <Plus size={18} />
                        Nouvelle annonce
                    </button>
                </header>

                {announcements.length === 0 ? (
                    <div className="chart-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                        <AlertTriangle size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                        <h3>Aucune annonce</h3>
                        <p style={{ color: 'var(--text-muted)' }}>Créez votre première annonce pour commencer.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {announcements.map((announcement) => (
                            <div key={announcement.id} className="chart-card" style={{ padding: '1.5rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.5rem' }}>
                                            <span style={{
                                                padding: '4px 12px',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                background: announcement.is_active ? '#d1fae5' : '#fee2e2',
                                                color: announcement.is_active ? '#065f46' : '#991b1b'
                                            }}>
                                                {announcement.is_active ? 'ACTIVE' : 'INACTIVE'}
                                            </span>
                                            <span style={{
                                                padding: '4px 12px',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                background: '#e0e7ff',
                                                color: '#3730a3'
                                            }}>
                                                PRIORITÉ {announcement.priority}
                                            </span>
                                            <span style={{
                                                padding: '4px 12px',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                background: '#f3e8ff',
                                                color: '#6b21a8'
                                            }}>
                                                {announcement.recurrence_type === 'daily' && 'TOUS LES JOURS'}
                                                {announcement.recurrence_type === 'interval_days' && `TOUS LES ${announcement.recurrence_interval} JOURS`}
                                                {announcement.recurrence_type === 'weekly' && 'HEBDOMADAIRE'}
                                                {announcement.recurrence_type === 'monthly' && `LE ${announcement.recurrence_interval} DU MOIS`}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '1.05rem', lineHeight: '1.6', marginBottom: '0.75rem' }}>{announcement.message}</p>
                                        <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Clock size={14} />
                                                {announcement.start_time ? announcement.start_time.slice(0, 5) : '00:00'} - {announcement.end_time ? announcement.end_time.slice(0, 5) : '23:59'}
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Calendar size={14} />
                                                {new Date(announcement.created_at).toLocaleDateString('fr-FR')}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button
                                            onClick={() => handleToggleActive(announcement)}
                                            style={{
                                                padding: '8px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: announcement.is_active ? '#fef2f2' : '#d1fae5',
                                                color: announcement.is_active ? '#dc2626' : '#059669',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            title={announcement.is_active ? 'Désactiver' : 'Activer'}
                                        >
                                            {announcement.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                                        </button>
                                        <button
                                            onClick={() => openEditModal(announcement)}
                                            style={{
                                                padding: '8px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: '#eff6ff',
                                                color: '#3b82f6',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            title="Modifier"
                                        >
                                            <Edit2 size={20} />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClick(announcement.id)}
                                            style={{
                                                padding: '8px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: '#fee2e2',
                                                color: '#dc2626',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            title="Supprimer"
                                        >
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
};

export default Announcements;
