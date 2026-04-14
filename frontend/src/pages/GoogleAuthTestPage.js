import React from 'react';
import GoogleAuthTest from '../components/GoogleAuthTest';

const GoogleAuthTestPage = () => {
    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <h1>🧪 Page de Test - Authentification Google</h1>
            
            <div style={{ 
                backgroundColor: '#fff3cd', 
                border: '1px solid #ffeaa7', 
                borderRadius: '8px', 
                padding: '15px', 
                marginBottom: '20px' 
            }}>
                <h3>⚠️ Instructions importantes</h3>
                <p>Avant de tester, assurez-vous d'avoir :</p>
                <ol>
                    <li>Exécuté le script SQL <code>migrate-students-table.sql</code> dans Supabase</li>
                    <li>Redémarré le serveur backend</li>
                    <li>Vérifié que les nouvelles routes API fonctionnent</li>
                </ol>
            </div>

            <GoogleAuthTest />

            <div style={{ 
                marginTop: '30px', 
                padding: '15px', 
                backgroundColor: '#f8f9fa', 
                borderRadius: '8px' 
            }}>
                <h3>📋 Ce qui sera testé :</h3>
                <ul>
                    <li>✅ Connexion avec compte Google</li>
                    <li>✅ Création automatique du profil étudiant</li>
                    <li>✅ Affichage du vrai nom (pas "Utilisateur Brainet")</li>
                    <li>✅ Synchronisation de l'avatar Google</li>
                    <li>✅ Mise à jour du profil</li>
                    <li>✅ Déconnexion propre</li>
                </ul>
            </div>

            <div style={{ 
                marginTop: '20px', 
                padding: '15px', 
                backgroundColor: '#e7f3ff', 
                borderRadius: '8px' 
            }}>
                <h3>🔧 En cas de problème :</h3>
                <ul>
                    <li>Vérifiez la console du navigateur pour les erreurs</li>
                    <li>Contrôlez les logs du serveur backend</li>
                    <li>Assurez-vous que Supabase a les nouvelles colonnes</li>
                    <li>Vérifiez que Firebase est correctement configuré</li>
                </ul>
            </div>
        </div>
    );
};

export default GoogleAuthTestPage;