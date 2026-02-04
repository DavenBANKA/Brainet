import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Save,
    Server,
    Shield,
    CreditCard,
    Cpu,
    AlertTriangle,
    ToggleLeft,
    ToggleRight,
    Send,
    XCircle
} from 'lucide-react';

const Settings = () => {
    const [settings, setSettings] = useState({
        maintenanceMode: false,
        commissionRate: 15,
        maxStudentsPerOrg: 500,
        aiTemperature: 0.7,
        globalAnnouncement: ''
    });

    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    useEffect(() => {
        loadSettings();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadSettings, 5000);
        return () => clearInterval(interval);
    }, []);

    const loadSettings = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/admin/settings');
            if (res.data) {
                setSettings({
                    maintenanceMode: res.data.maintenance_mode,
                    commissionRate: res.data.commission_rate,
                    maxStudentsPerOrg: res.data.max_students_per_org,
                    aiTemperature: res.data.ai_temperature,
                    globalAnnouncement: res.data.announcement_message || ''
                });
            }
        } catch (error) {
            console.error("Error loading settings", error);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await axios.put('/admin/settings', settings);
            showToast("Paramètres système mis à jour avec succès.", "success");
        } catch (error) {
            console.error("Error saving settings", error);
            showToast("Erreur lors de la sauvegarde.", "error");
        } finally {
            setIsSaving(false);
        }
    };

    const handleClearAnnouncement = async () => {
        setShowConfirmModal(false);
        setSettings(prev => ({ ...prev, globalAnnouncement: '' }));
        setIsSaving(true);
        try {
            await axios.put('/admin/settings', { ...settings, globalAnnouncement: '' });
            showToast("Annonce supprimée avec succès.", "success");
        } catch (error) {
            console.error("Error clearing announcement", error);
            showToast("Erreur lors de la suppression.", "error");
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Chargement de la configuration...</p>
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
                    {toast.type === 'success' ? <Shield size={20} /> : <XCircle size={20} />}
                    {toast.message}
                </div>
            )}

            {/* Confirm Modal */}
            {showConfirmModal && (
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
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '2rem',
                        maxWidth: '400px',
                        width: '90%',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                        animation: 'scaleIn 0.2s ease'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <AlertTriangle size={24} color="#ef4444" />
                            </div>
                            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Confirmation</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: '1.6' }}>
                            Êtes-vous sûr de vouloir supprimer l'annonce système ? Elle sera immédiatement retirée de tous les dashboards utilisateurs.
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowConfirmModal(false)}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--border-light)',
                                    background: 'white',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    transition: 'all 0.2s'
                                }}
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleClearAnnouncement}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: '#ef4444',
                                    color: 'white',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    transition: 'all 0.2s'
                                }}
                            >
                                Supprimer
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <div className="fade-in">
                <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Paramètres Système</h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Configuration globale du Cerveau Brainet.</p>
                    </div>
                    <button
                        onClick={handleSave}
                        className="premium-btn"
                        disabled={isSaving}
                        style={{ opacity: isSaving ? 0.7 : 1 }}
                    >
                        <Save size={18} /> {isSaving ? 'Enregistrement...' : 'Sauvegarder'}
                    </button>
                </header>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>

                    {/* MAINTENANCE & SECURITY */}
                    <div className="chart-card">
                        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ padding: '10px', background: '#fee2e2', borderRadius: '10px', color: '#ef4444' }}>
                                <Shield size={24} />
                            </div>
                            <div>
                                <h3 style={{ marginBottom: '0' }}>Zone de Danger</h3>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Contrôle d'accès global.</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', background: settings.maintenanceMode ? '#fef2f2' : 'var(--bg-tertiary)', borderRadius: '16px', border: settings.maintenanceMode ? '1px solid #fee2e2' : '1px solid var(--border-light)' }}>
                            <div>
                                <div style={{ fontWeight: 800, fontSize: '1rem', color: settings.maintenanceMode ? '#ef4444' : 'var(--text-primary)' }}>Mode Maintenance</div>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    Bloque l'accès à tous les utilisateurs sauf Admin.
                                </p>
                            </div>
                            <button
                                onClick={() => handleChange('maintenanceMode', !settings.maintenanceMode)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: settings.maintenanceMode ? '#ef4444' : '#cbd5e1' }}
                            >
                                {settings.maintenanceMode ? <ToggleRight size={40} /> : <ToggleLeft size={40} />}
                            </button>
                        </div>
                    </div>

                    {/* FINANCIAL CONFIG */}
                    <div className="chart-card">
                        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ padding: '10px', background: '#ecfdf5', borderRadius: '10px', color: '#10b981' }}>
                                <CreditCard size={24} />
                            </div>
                            <div>
                                <h3 style={{ marginBottom: '0' }}>Trésorerie</h3>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Paramètres de facturation.</p>
                            </div>
                        </div>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Commission Plateforme (%)</label>
                            <input
                                type="number"
                                value={settings.commissionRate}
                                onChange={(e) => handleChange('commissionRate', parseFloat(e.target.value))}
                                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-light)', outline: 'none', fontSize: '1rem', fontWeight: 700, color: 'var(--accent-primary)' }}
                            />
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>Appliqué sur chaque transaction institutionnelle.</p>
                        </div>
                    </div>

                    {/* AI & INFRASTRUCTURE */}
                    <div className="chart-card">
                        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ padding: '10px', background: '#eff6ff', borderRadius: '10px', color: '#3b82f6' }}>
                                <Cpu size={24} />
                            </div>
                            <div>
                                <h3 style={{ marginBottom: '0' }}>IA & Infrastructure</h3>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Configuration du moteur Mistral.</p>
                            </div>
                        </div>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Créativité IA (Température: {settings.aiTemperature})</label>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={settings.aiTemperature}
                                onChange={(e) => handleChange('aiTemperature', parseFloat(e.target.value))}
                                style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                            />
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                <span>Précis (0.0)</span>
                                <span>Créatif (1.0)</span>
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Limite Étudiants / Org</label>
                            <input
                                type="number"
                                value={settings.maxStudentsPerOrg}
                                onChange={(e) => handleChange('maxStudentsPerOrg', parseInt(e.target.value))}
                                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-light)', outline: 'none', fontSize: '1rem' }}
                            />
                        </div>
                    </div>

                </div>
            </div>
        </>
    );
};

export default Settings;
