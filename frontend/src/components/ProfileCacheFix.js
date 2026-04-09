import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const ProfileCacheFix = () => {
    const { user, updateUser, logout } = useAuth();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const clearAllCache = () => {
        try {
            // Vider tous les caches
            localStorage.clear();
            sessionStorage.clear();
            
            // Vider le cache des requêtes axios
            delete axios.defaults.headers.common['Authorization'];
            
            setResult('✅ Cache vidé ! Rechargement de la page...');
            
            // Recharger la page après un court délai
            setTimeout(() => {
                window.location.reload();
            }, 1500);
            
        } catch (error) {
            setResult('❌ Erreur lors du vidage du cache: ' + error.message);
        }
    };

    const forceProfileRefresh = async () => {
        if (!user) return;
        
        setLoading(true);
        setResult('🔄 Actualisation du profil...');

        try {
            // Récupérer le profil frais depuis le serveur
            const response = await axios.get(`/students/${user.uid || user.id}`);
            
            if (response.data) {
                // Mettre à jour le contexte utilisateur
                updateUser(response.data);
                
                // Mettre à jour le localStorage
                localStorage.setItem('user', JSON.stringify({
                    ...user,
                    ...response.data
                }));
                
                setResult('✅ Profil actualisé avec succès !');
            } else {
                setResult('⚠️ Aucune donnée de profil reçue');
            }
        } catch (error) {
            console.error('Erreur actualisation profil:', error);
            setResult('❌ Erreur: ' + (error.response?.data?.error || error.message));
        } finally {
            setLoading(false);
        }
    };

    const updateProfileData = async () => {
        if (!user) return;

        const newFirstName = prompt('Nouveau prénom:', user.firstName || '');
        const newLastName = prompt('Nouveau nom:', user.lastName || '');
        
        if (!newFirstName || !newLastName) return;

        setLoading(true);
        setResult('🔄 Mise à jour du profil...');

        try {
            const response = await axios.put(`/students/${user.uid || user.id}/profile`, {
                firstName: newFirstName,
                lastName: newLastName
            });

            if (response.data) {
                // Mettre à jour immédiatement
                updateUser({
                    firstName: newFirstName,
                    lastName: newLastName,
                    displayName: `${newFirstName} ${newLastName}`
                });

                setResult(`✅ Profil mis à jour: ${newFirstName} ${newLastName}`);
            }
        } catch (error) {
            console.error('Erreur mise à jour:', error);
            setResult('❌ Erreur: ' + (error.response?.data?.error || error.message));
        } finally {
            setLoading(false);
        }
    };

    const debugUserData = () => {
        console.log('🔍 Données utilisateur actuelles:');
        console.log('User object:', user);
        console.log('LocalStorage user:', localStorage.getItem('user'));
        console.log('LocalStorage token:', localStorage.getItem('token'));
        console.log('SessionStorage:', Object.keys(sessionStorage));
        
        setResult('🔍 Données de debug affichées dans la console (F12)');
    };

    if (!user) {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <p>Veuillez vous connecter pour utiliser cet outil.</p>
            </div>
        );
    }

    return (
        <div style={{ 
            padding: '20px', 
            maxWidth: '600px', 
            margin: '0 auto',
            border: '2px solid #ffc107',
            borderRadius: '8px',
            backgroundColor: '#fff3cd'
        }}>
            <h3>🔧 Correction Cache Profil</h3>
            
            <div style={{ 
                backgroundColor: 'white', 
                padding: '15px', 
                borderRadius: '4px', 
                marginBottom: '20px' 
            }}>
                <h4>📊 Informations actuelles:</h4>
                <p><strong>Nom affiché:</strong> {user.displayName || `${user.firstName} ${user.lastName}`}</p>
                <p><strong>Prénom:</strong> {user.firstName}</p>
                <p><strong>Nom:</strong> {user.lastName}</p>
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>UID:</strong> {user.uid || user.id}</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                    onClick={forceProfileRefresh}
                    disabled={loading}
                    style={{
                        padding: '10px 15px',
                        backgroundColor: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: loading ? 'not-allowed' : 'pointer'
                    }}
                >
                    {loading ? '⏳ Chargement...' : '🔄 Actualiser le profil'}
                </button>

                <button
                    onClick={updateProfileData}
                    disabled={loading}
                    style={{
                        padding: '10px 15px',
                        backgroundColor: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: loading ? 'not-allowed' : 'pointer'
                    }}
                >
                    ✏️ Modifier nom/prénom
                </button>

                <button
                    onClick={debugUserData}
                    style={{
                        padding: '10px 15px',
                        backgroundColor: '#6c757d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                    }}
                >
                    🔍 Debug données utilisateur
                </button>

                <button
                    onClick={clearAllCache}
                    style={{
                        padding: '10px 15px',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                    }}
                >
                    🧹 Vider tout le cache (rechargement)
                </button>
            </div>

            {result && (
                <div style={{
                    marginTop: '15px',
                    padding: '10px',
                    backgroundColor: result.includes('✅') ? '#d4edda' : 
                                   result.includes('❌') ? '#f8d7da' : '#d1ecf1',
                    borderRadius: '4px',
                    color: result.includes('✅') ? '#155724' : 
                           result.includes('❌') ? '#721c24' : '#0c5460'
                }}>
                    {result}
                </div>
            )}

            <div style={{ 
                marginTop: '20px', 
                fontSize: '12px', 
                color: '#666',
                backgroundColor: 'white',
                padding: '10px',
                borderRadius: '4px'
            }}>
                <p><strong>💡 Solutions au problème "Pretty Brainet":</strong></p>
                <ol>
                    <li>Cliquer sur "Actualiser le profil" pour récupérer les vraies données</li>
                    <li>Si ça ne marche pas, cliquer sur "Modifier nom/prénom"</li>
                    <li>En dernier recours, "Vider tout le cache" et se reconnecter</li>
                </ol>
            </div>
        </div>
    );
};

export default ProfileCacheFix;