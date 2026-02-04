import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Users,
    UserPlus,
    XCircle,
    Shield,
    CheckCircle2,
    Lock,
    Mail
} from 'lucide-react';

const Team = () => {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newAdmin, setNewAdmin] = useState({
        name: '',
        email: '',
        password: '',
        role: 'admin' // admin or super_admin
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        loadAdmins();
        // Real-time polling every 5 seconds
        const interval = setInterval(loadAdmins, 5000);
        return () => clearInterval(interval);
    }, []);

    const loadAdmins = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/admin/admins');
            setAdmins(res.data);
        } catch (error) {
            console.error("Error loading admins", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        if (!newAdmin.name || !newAdmin.email || !newAdmin.password) {
            alert("Veuillez remplir tous les champs obligatoires.");
            return;
        }

        try {
            setIsSubmitting(true);
            await axios.post('/admin/admins', newAdmin);
            setNewAdmin({ name: '', email: '', password: '', role: 'admin' });
            loadAdmins();
            alert("Administrateur ajouté avec succès.");
        } catch (error) {
            console.error("Error creating admin", error);
            alert("Erreur lors de la création de l'administrateur.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteAdmin = async (id) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet administrateur ?")) return;

        try {
            await axios.delete(`/admin/admins/${id}`);
            loadAdmins();
        } catch (error) {
            console.error("Error deleting admin", error);
            alert("Erreur lors de la suppression.");
        }
    };

    if (loading) return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
            <div className="search-spinner-mini" style={{ width: '40px', height: '40px', marginBottom: '1rem' }}></div>
            <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Chargement de l'équipe...</p>
        </div>
    );

    return (
        <div className="fade-in">
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', letterSpacing: '-0.03em', marginBottom: '0.5rem' }}>Gestion de l'Équipe</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Administrez les accès et rôles de la plateforme Brainet.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'white', borderRadius: '12px', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                        <Users size={18} color="var(--accent-primary)" />
                        <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{admins.length} MEMBRES</span>
                    </div>
                </div>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
                {/* Formulaire d'ajout */}
                <div className="chart-card" style={{ height: 'fit-content' }}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <UserPlus size={20} color="var(--accent-primary)" />
                            Nouveau Accès
                        </h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Ajouter un collaborateur à l'équipe.</p>
                    </div>

                    <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Nom Complet</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="text"
                                    value={newAdmin.name}
                                    onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                                    placeholder="Ex: Sophie Martin"
                                    style={{ width: '100%', padding: '12px 12px 12px 40px', borderRadius: '12px', border: '1px solid var(--border-light)', outline: 'none', fontSize: '0.95rem' }}
                                />
                                <Users size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Email Professionnel</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="email"
                                    value={newAdmin.email}
                                    onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                                    placeholder="email@brainet.com"
                                    style={{ width: '100%', padding: '12px 12px 12px 40px', borderRadius: '12px', border: '1px solid var(--border-light)', outline: 'none', fontSize: '0.95rem' }}
                                />
                                <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Mot de Passe (Accès)</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="password"
                                    value={newAdmin.password}
                                    onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                                    placeholder="••••••••"
                                    style={{ width: '100%', padding: '12px 12px 12px 40px', borderRadius: '12px', border: '1px solid var(--border-light)', outline: 'none', fontSize: '0.95rem' }}
                                />
                                <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            </div>
                        </div>

                        <div style={{ padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '0.5rem' }}>
                            <input
                                type="checkbox"
                                id="roleCheck"
                                checked={newAdmin.role === 'super_admin'}
                                onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.checked ? 'super_admin' : 'admin' })}
                                style={{
                                    width: '18px', height: '18px', accentColor: 'var(--accent-primary)', cursor: 'pointer'
                                }}
                            />
                            <label htmlFor="roleCheck" style={{ fontSize: '0.9rem', color: 'var(--text-primary)', cursor: 'pointer', flex: 1 }}>
                                <span style={{ fontWeight: 700, display: 'block' }}>Super Admin</span>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Peut aussi gérer les autres accès.</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            className="premium-btn"
                            disabled={isSubmitting}
                            style={{ justifyContent: 'center', marginTop: '1rem', opacity: isSubmitting ? 0.7 : 1 }}
                        >
                            {isSubmitting ? 'Création...' : <><CheckCircle2 size={18} /> Donner l'accès</>}
                        </button>
                    </form>
                </div>

                {/* Liste des admins */}
                <div className="chart-card">
                    <div style={{ marginBottom: '1.5rem' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Shield size={20} color="var(--accent-primary)" />
                            Membres de l'Équipe
                        </h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Liste des personnes ayant accès au dashboard.</p>
                    </div>

                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {admins.map(admin => (
                            <div key={admin.id} className="stat-card" style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: admin.role === 'super_admin' ? '4px solid var(--accent-primary)' : '4px solid #cbd5e1' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: admin.role === 'super_admin' ? 'var(--grad-intel)' : '#f1f5f9', color: admin.role === 'super_admin' ? 'white' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', fontWeight: 800 }}>
                                        {admin.name?.[0] || 'A'}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                                            {admin.name}
                                            {admin.role === 'super_admin' && (
                                                <span style={{ marginLeft: '8px', fontSize: '0.7rem', background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: '10px' }}>SUPER ADMIN</span>
                                            )}
                                        </div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{admin.email}</div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleDeleteAdmin(admin.id)}
                                    className="premium-btn btn-danger"
                                    style={{ padding: '8px', width: '36px', height: '36px', justifyContent: 'center' }}
                                    title="Supprimer l'accès"
                                >
                                    <XCircle size={18} />
                                </button>
                            </div>
                        ))}
                        {admins.length === 0 && (
                            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                Aucun autre administrateur.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Team;
