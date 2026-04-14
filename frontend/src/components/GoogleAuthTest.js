import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const GoogleAuthTest = () => {
    const { loginWithGoogle, user, logout } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError(null);
        setSuccess(null);

        try {
            const result = await loginWithGoogle();
            setSuccess(`✅ Connexion réussie ! Bienvenue ${result.user.displayName || result.user.email}`);
            console.log('Résultat connexion Google:', result);
        } catch (error) {
            setError(`❌ Erreur: ${error.message}`);
            console.error('Erreur connexion Google:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
            setSuccess('✅ Déconnexion réussie');
            setError(null);
        } catch (error) {
            setError(`❌ Erreur déconnexion: ${error.message}`);
        }
    };

    const testProfileUpdate = async () => {
        if (!user) return;

        try {
            const response = await fetch(`/api/students/${user.uid}/profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    firstName: 'Test',
                    lastName: 'Modifié',
                    headline: 'Profil test modifié via Google Auth'
                })
            });

            if (response.ok) {
                const updatedProfile = await response.json();
                setSuccess('✅ Profil mis à jour avec succès !');
                console.log('Profil mis à jour:', updatedProfile);
            } else {
                const errorData = await response.json();
                setError(`❌ Erreur mise à jour: ${errorData.error}`);
            }
        } catch (error) {
            setError(`❌ Erreur réseau: ${error.message}`);
        }
    };

    return (
        <div style={{
            padding: '20px',
            border: '2px solid #ddd',
            borderRadius: '8px',
            margin: '20px',
            backgroundColor: '#f9f9f9'
        }}>
            <h3>🧪 Test Authentification Google</h3>
            
            {!user ? (
                <div>
                    <p>Testez la connexion Google pour vérifier que le profil se crée correctement.</p>
                    <button 
                        onClick={handleGoogleLogin}
                        disabled={loading}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#4285f4',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: loading ? 'not-allowed' : 'pointer'
                        }}
                    >
                        {loading ? '⏳ Connexion...' : '🔐 Se connecter avec Google'}
                    </button>
                </div>
            ) : (
                <div>
                    <h4>✅ Utilisateur connecté :</h4>
                    <div style={{ backgroundColor: 'white', padding: '10px', borderRadius: '4px', marginBottom: '10px' }}>
                        <p><strong>Nom :</strong> {user.displayName || `${user.firstName} ${user.lastName}`}</p>
                        <p><strong>Email :</strong> {user.email}</p>
                        <p><strong>UID :</strong> {user.uid}</p>
                        <p><strong>Avatar :</strong> {user.avatar_url ? '✅ Oui' : '❌ Non'}</p>
                        <p><strong>Rôle :</strong> {user.role}</p>
                        {user.avatar_url && (
                            <img 
                                src={user.avatar_url} 
                                alt="Avatar" 
                                style={{ width: '50px', height: '50px', borderRadius: '50%' }}
                            />
                        )}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button 
                            onClick={testProfileUpdate}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#28a745',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            🔧 Tester mise à jour profil
                        </button>
                        
                        <button 
                            onClick={handleLogout}
                            style={{
                                padding: '8px 16px',
                                backgroundColor: '#dc3545',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            🚪 Se déconnecter
                        </button>
                    </div>
                </div>
            )}

            {error && (
                <div style={{
                    marginTop: '10px',
                    padding: '10px',
                    backgroundColor: '#f8d7da',
                    color: '#721c24',
                    borderRadius: '4px'
                }}>
                    {error}
                </div>
            )}

            {success && (
                <div style={{
                    marginTop: '10px',
                    padding: '10px',
                    backgroundColor: '#d4edda',
                    color: '#155724',
                    borderRadius: '4px'
                }}>
                    {success}
                </div>
            )}

            <div style={{ marginTop: '15px', fontSize: '12px', color: '#666' }}>
                <p><strong>Instructions :</strong></p>
                <ol>
                    <li>Exécutez le script SQL migrate-students-table.sql dans Supabase</li>
                    <li>Redémarrez le serveur backend</li>
                    <li>Testez la connexion Google ci-dessus</li>
                    <li>Vérifiez que le profil se crée avec le bon nom (pas "Utilisateur Brainet")</li>
                </ol>
            </div>
        </div>
    );
};

export default GoogleAuthTest;