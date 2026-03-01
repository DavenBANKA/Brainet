
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
    Star,
    Send,
    MessageSquare,
    User,
    Clock,
    CheckCircle,
    ArrowRight,
    Search,
    Filter,
    ShieldCheck
} from 'lucide-react';
import { feedbackService } from '../services/feedbackService';
import './FeedbackPage.css';

const FeedbackPage = () => {
    const { user } = useAuth();
    const [feedbacks, setFeedbacks] = useState([]);
    const [newFeedback, setNewFeedback] = useState('');
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        fetchFeedbacks();
    }, []);

    const fetchFeedbacks = async () => {
        setLoading(true);
        try {
            const response = await axios.get('/feedbacks/public');
            setFeedbacks(response.data);
        } catch (error) {
            console.error('Error fetching feedbacks:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newFeedback.trim() || rating === 0) {
            setMessage({ type: 'error', text: 'Veuillez rédiger un commentaire et donner une note.' });
            return;
        }

        setSubmitting(true);
        try {
            await axios.post('/feedbacks', {
                content: newFeedback,
                rating,
                is_public: true
            });

            setMessage({ type: 'success', text: 'Merci ! Votre feedback a été envoyé avec succès.' });
            setNewFeedback('');
            setRating(0);
            fetchFeedbacks();
            feedbackService.success();
        } catch (error) {
            console.error('Error submitting feedback:', error);
            setMessage({ type: 'error', text: 'Une erreur est survenue lors de l\'envoi.' });
        } finally {
            setSubmitting(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    };

    const filteredFeedbacks = feedbacks.filter(fb => {
        const searchLower = searchTerm.toLowerCase();
        const userName = `${fb.student?.first_name} ${fb.student?.last_name}`.toLowerCase();
        const content = fb.content.toLowerCase();
        return userName.includes(searchLower) || content.includes(searchLower);
    });

    return (
        <div className="feedback-page fadeIn">
            <header className="feedback-header-elite">
                <div className="header-content">
                    <h1>Mur des Feedbacks Brainet</h1>
                    <p>Votre expérience compte. Aidez-nous à bâtir l'écosystème ultime du savoir et du social connecté.</p>
                </div>
                <div className="header-stats">
                    <div className="stat-card">
                        <span className="stat-value">{feedbacks.length}</span>
                        <span className="stat-label">Avis partagés</span>
                    </div>
                </div>
            </header>

            <div className="feedback-grid">
                {/* Submit Section */}
                <section className="submit-section-lite">
                    <div className="submit-card-pro">
                        <div className="card-header">
                            <div className="icon-badge">
                                <MessageSquare size={20} />
                            </div>
                            <h3>Donner mon avis</h3>
                        </div>

                        <form onSubmit={handleSubmit} className="feedback-form">
                            <div className="rating-selector">
                                <span>Quelle note donneriez-vous à Brainet ?</span>
                                <div className="stars-row">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            className="star-btn"
                                            onClick={() => setRating(star)}
                                            onMouseEnter={() => setHover(star)}
                                            onMouseLeave={() => setHover(0)}
                                        >
                                            <Star
                                                size={28}
                                                fill={(hover || rating) >= star ? "var(--accent-primary)" : "none"}
                                                color={(hover || rating) >= star ? "var(--accent-primary)" : "#cbd5e1"}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="input-group">
                                <textarea
                                    placeholder="Partagez vos impressions, vos suggestions ou vos critiques constructives..."
                                    value={newFeedback}
                                    onChange={(e) => setNewFeedback(e.target.value)}
                                    rows={4}
                                />
                            </div>

                            {message && (
                                <div className={`message-banner ${message.type}`}>
                                    {message.type === 'success' ? <CheckCircle size={16} /> : <ShieldCheck size={16} />}
                                    <span>{message.text}</span>
                                </div>
                            )}

                            <button
                                type="submit"
                                className="btn-submit-elite"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <div className="spinner-mini"></div>
                                ) : (
                                    <>
                                        <span>Envoyer mon feedback</span>
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                            <p className="submission-note">
                                Votre avis sera visible par toute la communauté Brainet.
                            </p>
                        </form>
                    </div>

                    <div className="info-card-minimal">
                        <ShieldCheck size={24} color="var(--accent-primary)" />
                        <div className="info-text">
                            <h4>Service Support Brainet</h4>
                            <p>Chaque message est lu par notre équipe. Nous vous répondrons par email en cas de besoin spécifique.</p>
                        </div>
                    </div>
                </section>

                {/* Feed Section */}
                <section className="feed-section-pro">
                    <div className="feed-controls">
                        <h3>Avis de la communauté</h3>
                        <div className="feed-search">
                            <Search size={16} />
                            <input
                                type="text"
                                placeholder="Rechercher un avis..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="feedbacks-container">
                        {loading ? (
                            <div className="loading-state">
                                <div className="spinner-royal"></div>
                                <p>Chargement des avis...</p>
                            </div>
                        ) : filteredFeedbacks.length === 0 ? (
                            <div className="empty-feed">
                                <MessageSquare size={48} />
                                <p>{searchTerm ? `Aucun résultat pour "${searchTerm}"` : "Aucun feedback pour le moment. Soyez le premier !"}</p>
                            </div>
                        ) : (
                            filteredFeedbacks.map((fb) => (
                                <div key={fb.id} className="feedback-card-elite">
                                    <div className="fb-user-row">
                                        <div className="fb-avatar">
                                            {fb.student?.avatar_url ? (
                                                <img src={fb.student.avatar_url.startsWith('http') ? fb.student.avatar_url : `${process.env.REACT_APP_API_ORIGIN || 'https://lebrainet.com'}${fb.student.avatar_url}`} alt="" />
                                            ) : (
                                                <User size={18} />
                                            )}
                                        </div>
                                        <div className="fb-user-info">
                                            <strong>{fb.student?.first_name} {fb.student?.last_name}</strong>
                                            <div className="fb-meta">
                                                <Clock size={12} />
                                                <span>{formatDate(fb.created_at)}</span>
                                            </div>
                                        </div>
                                        <div className="fb-rating">
                                            {[...Array(5)].map((_, i) => (
                                                <Star
                                                    key={i}
                                                    size={14}
                                                    fill={i < fb.rating ? "#f59e0b" : "none"}
                                                    color={i < fb.rating ? "#f59e0b" : "#e2e8f0"}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                    <div className="fb-content">
                                        <p>{fb.content}</p>
                                    </div>
                                    {fb.response && (
                                        <div className="fb-admin-response">
                                            <div className="admin-label">
                                                <CheckCircle size={14} />
                                                <span>Réponse de Brainet</span>
                                            </div>
                                            <p>{fb.response}</p>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default FeedbackPage;
