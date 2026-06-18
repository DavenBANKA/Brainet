import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Heart, Trash2 } from 'lucide-react';
import axios from 'axios';
import { getAvatarUrl } from '../utils/imageUtils';
import ComposerToolbar from './ComposerToolbar';
import { feedbackService } from '../services/feedbackService';
import './PostCommentSheet.css';

const formatTwitterDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  
  const diffMs = now - date;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  if (diffHours < 24) {
    if (diffHours < 1) {
        const diffMins = Math.floor(diffMs / (1000 * 60));
        if (diffMins < 1) return 'À l\'instant';
        return `${diffMins}m`;
    }
    return `${diffHours}h`;
  }
  
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  return `${months[date.getMonth()]}, ${date.getDate()}`;
};

const PostCommentSheet = ({ 
    isOpen, 
    onClose, 
    postId, 
    user, 
    authorId, 
    authorType,
    navigate,
    onCountChange = () => {}
}) => {
    const [comments, setComments] = useState([]);
    const [commentText, setCommentText] = useState('');
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const [cmpCommentPanel, setCmpCommentPanel] = useState(null);

    const loadComments = useCallback(async () => {
        if (!postId) return;
        try {
            const res = await axios.get(`/social/posts/${postId}/comments`, {
                params: { userId: authorId, userType: authorType }
            });
            setComments(res.data || []);
        } catch (error) {
            console.error('Erreur chargement commentaires:', error);
        }
    }, [postId, authorId, authorType]);

    useEffect(() => {
        if (isOpen && postId) {
            loadComments();
        }
    }, [isOpen, postId, loadComments]);

    const handleAddComment = async (e) => {
        if (e) e.preventDefault();
        const trimmed = commentText.replace(/^@reply:\{.*?\}\s*/, '').trim();
        if (!trimmed) return;

        const textToSend = commentText;
        setCommentText('');

        try {
            await axios.post(`/social/posts/${postId}/comments`, { 
                authorId, 
                authorType, 
                content: textToSend 
            });
            loadComments();
            onCountChange(1);
        } catch (error) {
            console.error('Erreur envoi commentaire:', error);
        }
    };

    const handleDeleteComment = async (commentId) => {
        try {
            await axios.delete(`/social/posts/${postId}/comments/${commentId}`, { 
                data: { authorId, authorType } 
            });
            setComments(prev => prev.filter(c => c.id !== commentId));
            onCountChange(-1);
        } catch (error) {
            console.error('Erreur suppression commentaire:', error);
        }
    };

    const handleLikeComment = async (commentId) => {
        // Optimistic toggle
        setComments(prev => prev.map(c =>
            c.id === commentId
                ? { ...c, is_liked: !c.is_liked, likes_count: (c.likes_count || 0) + (c.is_liked ? -1 : 1) }
                : c
        ));
        
        try {
            await axios.post(`/social/posts/${postId}/comments/${commentId}/like`, { 
                userId: authorId, 
                userType: authorType 
            });
            if (feedbackService) feedbackService.play('CLICK');
        } catch (error) {
            if (feedbackService) feedbackService.play('ERROR');
            // Revert on error
            setComments(prev => prev.map(c =>
                c.id === commentId
                    ? { ...c, is_liked: !c.is_liked, likes_count: Math.max(0, (c.likes_count || 0) + (c.is_liked ? -1 : 1)) }
                    : c
            ));
        }
    };

    if (!isOpen) return null;

    const parseComment = (c) => {
        const match = c.content?.match(/^@reply:(\{.*?\})\s*/);
        if (match) {
            try {
                const meta = JSON.parse(match[1]);
                return { 
                    ...c, 
                    isReply: true, 
                    replyTo: meta, 
                    displayContent: c.content.replace(/^@reply:\{.*?\}\s*/, '') 
                };
            } catch { /* ignore */ }
        }
        return { ...c, isReply: false, displayContent: c.content };
    };

    const parsed = comments.map(parseComment);
    const roots = parsed.filter(c => !c.isReply);
    const replies = parsed.filter(c => c.isReply);
    const replyMap = {};
    replies.forEach(r => {
        const pid = r.replyTo?.to;
        if (!replyMap[pid]) replyMap[pid] = [];
        replyMap[pid].push(r);
    });

    const renderComment = (comment, isReply = false) => (
        <div key={comment.id} className={`ig-comment${isReply ? ' ig-comment--reply' : ''}`}>
            <div 
                className="ig-comment__avatar" 
                onClick={() => navigate(`/dashboard/profile?user=${comment.author_id}`)}
            >
                {comment.author?.avatar_url ? (
                    <img 
                        src={comment.author.avatar_url.startsWith('http') ? comment.author.avatar_url : getAvatarUrl(comment.author.avatar_url)} 
                        alt="" 
                    />
                ) : (
                    <span>{(comment.author?.first_name || comment.author?.name || '?')[0]}</span>
                )}
            </div>
            <div className="ig-comment__body">
                <div className="ig-comment__header">
                    <span 
                        className="ig-comment__name" 
                        onClick={() => navigate(`/dashboard/profile?user=${comment.author_id}`)}
                    >
                        {comment.author?.first_name 
                            ? `${comment.author.first_name} ${comment.author.last_name || ''}`.trim() 
                            : comment.author?.name || 'Utilisateur'}
                    </span>
                    <span className="ig-comment__time">{formatTwitterDate(comment.created_at)}</span>
                </div>
                <p className="ig-comment__text">
                    {comment.isReply && comment.replyTo?.name && (
                        <span className="ig-comment__mention">@{comment.replyTo.name} </span>
                    )}
                    {comment.displayContent}
                </p>
                <div className="ig-comment__actions">
                    {!isReply && (
                        <button className="ig-comment__reply-btn" onClick={() => {
                            const name = comment.author?.first_name 
                                ? `${comment.author.first_name}${comment.author.last_name ? '_' + comment.author.last_name : ''}` 
                                : comment.author?.name || 'user';
                            setCommentText(`@reply:{"to":"${comment.id}","name":"${name}"} @${name} `);
                            setTimeout(() => document.querySelector('.post-comments-section--sheet input')?.focus(), 50);
                        }}>Répondre</button>
                    )}
                    <button 
                        className={`comment-like-btn ${comment.is_liked ? 'liked' : ''}`} 
                        onClick={() => handleLikeComment(comment.id)}
                    >
                        <Heart 
                            size={14} 
                            fill={comment.is_liked ? "currentColor" : "none"} 
                            color={comment.is_liked ? "#fe2c55" : "currentColor"} 
                        />
                        {comment.likes_count > 0 && <span className="comment-like-count">{comment.likes_count}</span>}
                    </button>
                    {String(comment.author_id) === String(authorId) && (
                        <button 
                            className="ig-comment__delete-btn" 
                            onClick={() => handleDeleteComment(comment.id)}
                        >
                            <Trash2 size={16} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    return createPortal(
        <>
            <div className="post-menu-backdrop post-menu-backdrop--sheet" role="presentation" aria-hidden onClick={onClose} />
            <div 
                className={`post-sheet post-sheet--ig post-sheet--comments${keyboardOpen ? ' keyboard-open' : ''}`} 
                role="dialog" 
                aria-modal="true" 
                onClick={(e) => e.stopPropagation()}
            >
                <div className="post-sheet__handle" aria-hidden />
                <div className="post-comments-section post-comments-section--sheet fadeInFast">
                    <div className="comments-list">
                        {roots.length === 0 ? (
                            <div className="no-comments-yet">Aucun commentaire pour le moment.</div>
                        ) : roots.map(root => (
                            <div key={root.id} className="ig-comment-thread">
                                {renderComment(root, false)}
                                {(replyMap[root.id] || []).map(reply => renderComment(reply, true))}
                            </div>
                        ))}
                    </div>
                    <div className="chat-footer sg-chat-footer-composer comment-chat-footer">
                        {commentText.startsWith('@reply:') && (() => {
                            const match = commentText.match(/^@reply:(\{.*?\})/);
                            if (!match) return null;
                            try {
                                const meta = JSON.parse(match[1]);
                                return (
                                    <div className="ig-reply-indicator">
                                        <span>Réponse à <strong>@{meta.name}</strong></span>
                                        <button onClick={() => setCommentText('')}><X size={14} /></button>
                                    </div>
                                );
                            } catch { return null; }
                        })()}
                        <ComposerToolbar.Panel 
                            panel={cmpCommentPanel} 
                            onClose={() => setCmpCommentPanel(null)} 
                            onEmoji={(emoji) => {
                                if (commentText.startsWith('@reply:')) {
                                    const match = commentText.match(/^(@reply:\{.*?\}\s*@\S+\s*)/);
                                    const prefix = match ? match[1] : '';
                                    setCommentText(prefix + emoji);
                                } else {
                                    setCommentText(prev => prev + emoji);
                                }
                            }} 
                            onFileSelect={null} 
                            onLocation={null} 
                        />
                        <div className="modern-input-wrapper">
                            <ComposerToolbar.Buttons panel={cmpCommentPanel} onToggle={setCmpCommentPanel} />
                            <form className="modern-input-form" onSubmit={handleAddComment}>
                                <input 
                                    type="text" 
                                    placeholder="Ajouter un commentaire…" 
                                    value={commentText.startsWith('@reply:') 
                                        ? commentText.replace(/^@reply:\{.*?\}\s*@\S+\s*/, '') 
                                        : commentText} 
                                    onChange={(e) => {
                                        if (commentText.startsWith('@reply:')) {
                                            const match = commentText.match(/^(@reply:\{.*?\}\s*@\S+\s*)/);
                                            setCommentText((match ? match[1] : '') + e.target.value);
                                        } else {
                                            setCommentText(e.target.value);
                                        }
                                    }} 
                                    onFocus={() => setKeyboardOpen(true)} 
                                    onBlur={() => setKeyboardOpen(false)} 
                                />
                            </form>
                            <button 
                                className="send-btn-modern" 
                                onClick={handleAddComment} 
                                disabled={!commentText.replace(/^@reply:\{.*?\}\s*/, '').trim()}
                            >
                                <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>,
        document.body
    );
};

export default PostCommentSheet;
