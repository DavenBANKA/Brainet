
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Star, Send, MessageSquare, User, Clock, CheckCircle, ArrowRight, Search, Filter, ShieldCheck, Info } from 'lucide-react';
import { feedbackService } from '../services/feedbackService';
import { getAvatarUrl } from '../utils/imageUtils';
import './FeedbackPage.css';

const FeedbackPage = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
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
            setMessage({ type: 'error', text: t('fb_error_required') });
            return;
        }

        setSubmitting(true);
        try {
            await axios.post('/feedbacks', {
                content: newFeedback,
                rating,
                is_public: true
            });

            setMessage({ type: 'success', text: t('fb_success') });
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
        <div className="feedback-page-v2">
            <header className="fb-header-v2">
                <div className="fb-header-badge">
                    <ShieldCheck size={14} />
                    <span>Communauté Vérifiée</span>
                </div>
                <h1>Feedbacks & Expériences</h1>
                <p>Contribuez à l'évolution de Brainet. Votre voix forge l'avenir de notre écosystème professionnel.</p>
                
                <div className="fb-stats-v2">
                    <div className="fb-stat-item">
                        <span className="fb-stat-num">{feedbacks.length}</span>
                        <span className="fb-stat-txt">Témoignages</span>
                    </div>
                    <div className="fb-stat-divider"></div>
                    <div className="fb-stat-item">
                        <span className="fb-stat-num">4.9</span>
                        <span className="fb-stat-txt">Note Moyenne</span>
                    </div>
                </div>
            </header>

            <main className="fb-main-v2">
                {/* Formulaire Elite - Style "Nu" */}
                <section className="fb-form-section-v2">
                    <div className="fb-form-container-v2">
                        <div className="fb-section-title-v2">
                            <MessageSquare size={18} />
                            <h2>Partager mon avis</h2>
                        </div>

                        <form onSubmit={handleSubmit} className="fb-form-v2">
                            <div className="fb-rating-v2">
                                <p>Quelle note donneriez-vous à votre expérience ?</p>
                                <div className="fb-stars-v2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            className={`fb-star-btn-v2 ${ (hover || rating) >= star ? 'active' : '' }`}
                                            onClick={() => setRating(star)}
                                            onMouseEnter={() => setHover(star)}
                                            onMouseLeave={() => setHover(0)}
                                        >
                                            <Star
                                                size={24}
                                                fill={(hover || rating) >= star ? "currentColor" : "none"}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="fb-input-v2">
                                <textarea
                                    placeholder={t("fb_placeholder")}
                                    value={newFeedback}
                                    onChange={(e) => setNewFeedback(e.target.value)}
                                    rows={1}
                                    onInput={(e) => {
                                        e.target.style.height = 'auto';
                                        e.target.style.height = e.target.scrollHeight + 'px';
                                    }}
                                />
                            </div>

                            {message && (
                                <div className={`fb-alert-v2 ${message.type}`}>
                                    {message.type === 'success' ? <CheckCircle size={14} /> : <Info size={14} />}
                                    <span>{message.text}</span>
                                </div>
                            )}

                            <button
                                type="submit"
                                className="fb-submit-btn-v2"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <div className="fb-loader-v2"></div>
                                ) : (
                                    <>
                                        <span>Publier mon témoignage</span>
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </section>

                {/* Flux des Témoignages - Style Elite Organisation */}
                <section className="fb-feed-section-v2">
                    <div className="fb-feed-header-v2">
                        <div className="fb-section-title-v2">
                            <User size={18} />
                            <h2>Témoignages récents</h2>
                        </div>
                        <div className="fb-search-v2">
                            <Search size={16} />
                            <input
                                type="text"
                                placeholder={t("fb_filter")}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="fb-list-v2">
                        {loading ? (
                            <div className="fb-loading-v2">
                                <div className="fb-loader-large"></div>
                                <p>Chargement des témoignages...</p>
                            </div>
                        ) : filteredFeedbacks.length === 0 ? (
                            <div className="fb-empty-v2">
                                <MessageSquare size={40} strokeWidth={1.5} />
                                <p>Aucun témoignage trouvé.</p>
                            </div>
                        ) : (
                            filteredFeedbacks.map((fb) => (
                                <article key={fb.id} className="fb-card-v2">
                                    <div className="fb-card-header-v2">
                                        <div className="fb-user-v2">
                                            <div className="fb-user-avatar-v2">
                                                {fb.student?.avatar_url ? (
                                                    <img src={getAvatarUrl(fb.student.avatar_url)} alt="" />
                                                ) : (
                                                    <div className="fb-avatar-placeholder">{fb.student?.first_name?.charAt(0)}</div>
                                                )}
                                            </div>
                                            <div className="fb-user-meta-v2">
                                                <h3>{fb.student?.first_name} {fb.student?.last_name}</h3>
                                                <div className="fb-date-v2">
                                                    <Clock size={10} />
                                                    <span>{formatDate(fb.created_at)}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="fb-card-rating-v2">
                                            {[...Array(5)].map((_, i) => (
                                                <Star
                                                    key={i}
                                                    size={12}
                                                    fill={i < fb.rating ? "#f59e0b" : "none"}
                                                    color={i < fb.rating ? "#f59e0b" : "#e2e8f0"}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                    <div className="fb-card-content-v2">
                                        <p>{fb.content}</p>
                                    </div>
                                    {fb.response && (
                                        <div className="fb-response-v2">
                                            <div className="fb-response-label-v2">
                                                <CheckCircle size={12} />
                                                <span>Réponse officielle</span>
                                            </div>
                                            <p>{fb.response}</p>
                                        </div>
                                    )}
                                </article>
                            ))
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
};

export default FeedbackPage;


