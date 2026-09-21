import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const RepostCommentsTest = () => {
    const { user } = useAuth();
    const [posts, setPosts] = useState([]);
    const [reposts, setReposts] = useState([]);
    const [comments, setComments] = useState({});
    const [loading, setLoading] = useState(false);
    const [testResults, setTestResults] = useState([]);

    useEffect(() => {
        if (user) {
            loadTestData();
        }
    }, [user]);

    const loadTestData = async () => {
        setLoading(true);
        try {
            // Charger les posts récents
            const postsRes = await axios.get('/social/feed?limit=10');
            setPosts(postsRes.data || []);

            // Filtrer les reposts
            const repostsList = (postsRes.data || []).filter(p => p.media_type === 'repost');
            setReposts(repostsList);

            // Charger les commentaires pour chaque repost
            const commentsData = {};
            for (const repost of repostsList) {
                try {
                    const commentsRes = await axios.get(`/social/posts/${repost.id}/comments`);
                    commentsData[repost.id] = commentsRes.data || [];
                } catch (error) {
                    console.error(`Erreur commentaires pour ${repost.id}:`, error);
                    commentsData[repost.id] = [];
                }
            }
            setComments(commentsData);

        } catch (error) {
            console.error('Erreur chargement données test:', error);
        } finally {
            setLoading(false);
        }
    };

    const testRepost = async () => {
        if (!user || posts.length === 0) return;

        const testResult = { action: 'Création repost', status: 'En cours...', details: '' };
        setTestResults(prev => [...prev, testResult]);

        try {
            // Prendre le premier post qui n'est pas un repost
            const originalPost = posts.find(p => p.media_type !== 'repost');
            if (!originalPost) {
                testResult.status = '❌ Échec';
                testResult.details = 'Aucun post original trouvé';
                return;
            }

            // Créer un repost
            const repostRes = await axios.post(`/social/posts/${originalPost.id}/repost`, {
                authorId: user.uid || user.id,
                authorType: user.role || 'student',
                content: `Test repost - ${new Date().toLocaleTimeString()}`
            });

            testResult.status = '✅ Succès';
            testResult.details = `Repost créé: ${repostRes.data.id}`;
            
            // Recharger les données
            await loadTestData();

        } catch (error) {
            testResult.status = '❌ Échec';
            testResult.details = error.response?.data?.error || error.message;
        }

        setTestResults(prev => prev.map(r => r === testResult ? testResult : r));
    };

    const testComment = async (postId) => {
        if (!user) return;

        const testResult = { action: `Commentaire sur ${postId.slice(0, 8)}...`, status: 'En cours...', details: '' };
        setTestResults(prev => [...prev, testResult]);

        try {
            const commentRes = await axios.post(`/social/posts/${postId}/comments`, {
                authorId: user.uid || user.id,
                authorType: user.role || 'student',
                content: `Test commentaire - ${new Date().toLocaleTimeString()}`
            });

            testResult.status = '✅ Succès';
            testResult.details = `Commentaire créé: ${commentRes.data.id}`;
            
            // Recharger les commentaires
            const commentsRes = await axios.get(`/social/posts/${postId}/comments`);
            setComments(prev => ({
                ...prev,
                [postId]: commentsRes.data || []
            }));

        } catch (error) {
            testResult.status = '❌ Échec';
            testResult.details = error.response?.data?.error || error.message;
        }

        setTestResults(prev => prev.map(r => r === testResult ? testResult : r));
    };

    if (!user) {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <p>Veuillez vous connecter pour tester les reposts et commentaires.</p>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <h2>🧪 Test Reposts et Commentaires</h2>
            
            <div style={{ 
                backgroundColor: '#f8f9fa', 
                padding: '15px', 
                borderRadius: '8px', 
                marginBottom: '20px' 
            }}>
                <h3>📊 Statistiques</h3>
                <p>Posts totaux: {posts.length}</p>
                <p>Reposts: {reposts.length}</p>
                <p>Utilisateur connecté: {user.displayName || `${user.firstName} ${user.lastName}`}</p>
            </div>

            <div style={{ marginBottom: '20px' }}>
                <button 
                    onClick={testRepost}
                    disabled={loading || posts.length === 0}
                    style={{
                        padding: '10px 20px',
                        backgroundColor: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        marginRight: '10px',
                        cursor: loading ? 'not-allowed' : 'pointer'
                    }}
                >
                    {loading ? '⏳ Chargement...' : '🔄 Créer un repost test'}
                </button>
                
                <button 
                    onClick={loadTestData}
                    disabled={loading}
                    style={{
                        padding: '10px 20px',
                        backgroundColor: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: loading ? 'not-allowed' : 'pointer'
                    }}
                >
                    🔄 Recharger données
                </button>
            </div>

            {/* Liste des reposts */}
            <div style={{ marginBottom: '20px' }}>
                <h3>📝 Reposts existants</h3>
                {reposts.length === 0 ? (
                    <p>Aucun repost trouvé</p>
                ) : (
                    reposts.map(repost => (
                        <div key={repost.id} style={{
                            border: '1px solid #ddd',
                            borderRadius: '8px',
                            padding: '15px',
                            marginBottom: '10px',
                            backgroundColor: 'white'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <strong>Repost par:</strong> {repost.author?.name || 'Utilisateur'}
                                    <br />
                                    <strong>Contenu:</strong> {repost.content || '(Repost sans texte)'}
                                    <br />
                                    <strong>Commentaires:</strong> {repost.comments_count || 0}
                                </div>
                                <button
                                    onClick={() => testComment(repost.id)}
                                    style={{
                                        padding: '5px 10px',
                                        backgroundColor: '#ffc107',
                                        color: 'black',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    💬 Tester commentaire
                                </button>
                            </div>
                            
                            {/* Afficher les commentaires */}
                            {comments[repost.id] && comments[repost.id].length > 0 && (
                                <div style={{ 
                                    marginTop: '10px', 
                                    paddingTop: '10px', 
                                    borderTop: '1px solid #eee' 
                                }}>
                                    <strong>Commentaires ({comments[repost.id].length}):</strong>
                                    {comments[repost.id].map(comment => (
                                        <div key={comment.id} style={{ 
                                            marginLeft: '20px', 
                                            marginTop: '5px',
                                            fontSize: '14px',
                                            color: '#666'
                                        }}>
                                            <strong>{comment.author?.name || 'Utilisateur'}:</strong> {comment.content}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Résultats des tests */}
            {testResults.length > 0 && (
                <div>
                    <h3>📋 Résultats des tests</h3>
                    {testResults.map((result, index) => (
                        <div key={index} style={{
                            padding: '10px',
                            marginBottom: '5px',
                            backgroundColor: result.status.includes('✅') ? '#d4edda' : 
                                           result.status.includes('❌') ? '#f8d7da' : '#fff3cd',
                            borderRadius: '4px',
                            fontSize: '14px'
                        }}>
                            <strong>{result.action}:</strong> {result.status}
                            {result.details && <div style={{ marginTop: '5px' }}>{result.details}</div>}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default RepostCommentsTest;