import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import SEO from '../components/SEO';
import { Loader2 } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';

const PostPage = () => {
    const { postId } = useParams();
    const navigate = useNavigate();
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchPost = async () => {
            try {
                const response = await axios.get(`/social/posts/${postId}`);
                setPost(response.data);
            } catch (err) {
                console.error('Erreur lors du chargement du post:', err);
                setError('Post introuvable');
            } finally {
                setLoading(false);
            }
        };

        if (postId) {
            fetchPost();
        }
    }, [postId]);

    // Redirection automatique vers le feed avec le paramètre post
    useEffect(() => {
        if (post) {
            // Rediriger vers le feed social avec le paramètre post pour le scroll automatique
            navigate(`/dashboard/social?post=${postId}`, { replace: true });
        }
    }, [post, postId, navigate]);

    if (loading) {
        return (
            <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '100vh',
                flexDirection: 'column',
                gap: '20px'
            }}>
                <Loader2 size={48} className="spinner-large" style={{ animation: 'rotate 1.5s linear infinite' }} />
                <p style={{ color: '#64748b', fontSize: '1rem' }}>Chargement du post...</p>
            </div>
        );
    }

    if (error || !post) {
        return (
            <>
                <SEO 
                    title="Post introuvable"
                    description="Ce post n'existe pas ou a été supprimé."
                />
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'center', 
                    alignItems: 'center', 
                    height: '100vh',
                    flexDirection: 'column',
                    gap: '20px'
                }}>
                    <h2 style={{ color: '#ef4444' }}>Post introuvable</h2>
                    <p style={{ color: '#64748b' }}>Ce post n'existe pas ou a été supprimé.</p>
                    <button 
                        onClick={() => navigate('/dashboard/social')}
                        style={{
                            padding: '12px 24px',
                            background: 'var(--accent-primary)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '700'
                        }}
                    >
                        Retour au feed
                    </button>
                </div>
            </>
        );
    }

    // Préparer les données pour les meta tags Open Graph
    const authorName = post.author 
        ? `${post.author.first_name || ''} ${post.author.last_name || ''}`.trim() 
        : 'Utilisateur Brainet';
    
    const postTitle = post.group 
        ? `${post.group.name} - Post de ${authorName}`
        : `Post de ${authorName}`;
    
    // Tronquer le contenu pour la description (max 200 caractères)
    const postDescription = post.content 
        ? post.content.substring(0, 200) + (post.content.length > 200 ? '...' : '')
        : 'Découvrez ce post sur Brainet';
    
    // Image du post ou avatar de l'auteur ou logo par défaut
    const postImage = post.media_url 
        ? getAvatarUrl(post.media_url)
        : post.author?.avatar_url 
            ? getAvatarUrl(post.author.avatar_url)
            : 'https://www.lebrainet.com/logo.png';
    
    const postUrl = `${window.location.origin}/post/${postId}`;

    return (
        <>
            <SEO 
                title={postTitle}
                description={postDescription}
                image={postImage}
                url={postUrl}
                type="article"
                author={authorName}
            />
            {/* Le contenu sera remplacé par la redirection */}
            <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '100vh'
            }}>
                <Loader2 size={48} className="spinner-large" style={{ animation: 'rotate 1.5s linear infinite' }} />
            </div>
        </>
    );
};

export default PostPage;
