import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import axios from 'axios';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Zap,
    MoreHorizontal
} from 'lucide-react';
import './CalendarPage.css';

const CalendarPage = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    // Core State
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [loading, setLoading] = useState(false);

    // Social Scheduler State
    const [scheduledPosts, setScheduledPosts] = useState([]);
    const [showPostModal, setShowPostModal] = useState(false);
    const [newPostData, setNewPostData] = useState({ content: '', date: '', time: '12:00', platform: 'feed' });

    // Popup State
    const [activeMenuId, setActiveMenuId] = useState(null);

    // Toast/Feedback state
    const [notifications, setNotifications] = useState([]);

    const addNotification = (msg, type = 'info') => {
        const id = Date.now();
        setNotifications(prev => [...prev, { id, msg, type }]);
        setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 3000);
    };

    useEffect(() => {
        // Close menu when clicking outside
        const closeMenu = () => setActiveMenuId(null);
        document.addEventListener('click', closeMenu);
        return () => document.removeEventListener('click', closeMenu);
    }, []);

    // Helper to send post to backend
    const triggerPostPublication = async (post) => {
        try {
            const res = await axios.post('/social/posts', {
                authorId: user.id,
                authorType: user.role || 'student',
                content: post.content,
                mediaType: 'text',
                mediaUrl: null
            });
            return true;
        } catch (err) {
            console.error("Error publishing post:", err);
            addNotification("Erreur lors de la publication du post", "error");
            return false;
        }
    };

    // Use Ref to access latest state inside interval without resetting it
    const scheduledPostsRef = useRef(scheduledPosts);

    useEffect(() => {
        scheduledPostsRef.current = scheduledPosts;
    }, [scheduledPosts]);

    // Automatic Poster Service
    useEffect(() => {
        const checkAndPublish = async () => {
            const now = new Date();
            const currentPosts = scheduledPostsRef.current;

            const postsToPublish = currentPosts.filter(post => {
                const postTime = new Date(post.scheduledDate);
                return post.status === 'scheduled' && postTime <= now;
            });

            if (postsToPublish.length === 0) return;

            const updatedPosts = [...currentPosts];
            let hasChanges = false;
            let lastPublishedTitle = "";

            for (const post of postsToPublish) {
                const success = await triggerPostPublication(post);
                if (success) {
                    const index = updatedPosts.findIndex(p => p.id === post.id);
                    if (index !== -1) {
                        updatedPosts[index] = { ...updatedPosts[index], status: 'published' };
                        hasChanges = true;
                        lastPublishedTitle = post.content.substring(0, 20) + "...";
                    }
                }
            }

            if (hasChanges) {
                setScheduledPosts(updatedPosts);
                localStorage.setItem(`scheduled_posts_${user.id}`, JSON.stringify(updatedPosts));
                addNotification(`Post publié avec succès : ${lastPublishedTitle}`, 'success');
            }
        };

        const interval = setInterval(checkAndPublish, 3000);
        return () => clearInterval(interval);
    }, [user.id]);

    // Social Scheduler Logic
    useEffect(() => {
        const savedPosts = JSON.parse(localStorage.getItem(`scheduled_posts_${user.id}`)) || [];
        setScheduledPosts(savedPosts);
    }, [user?.id]);

    const handleSchedulePost = () => {
        if (!newPostData.content || !newPostData.date) return;

        const newPost = {
            id: `post-${Date.now()}`,
            content: newPostData.content,
            scheduledDate: new Date(`${newPostData.date}T${newPostData.time}`), // string to Date
            platform: newPostData.platform,
            status: 'scheduled',
            createdAt: new Date()
        };

        const updatedPosts = [...scheduledPosts, newPost];
        setScheduledPosts(updatedPosts);
        localStorage.setItem(`scheduled_posts_${user.id}`, JSON.stringify(updatedPosts));

        setShowPostModal(false);
        setNewPostData({ content: '', date: '', time: '12:00', platform: 'feed' });
        addNotification("Post planifié avec succès !", "success");
    };

    const deletePost = (postId) => {
        const updated = scheduledPosts.filter(p => p.id !== postId);
        setScheduledPosts(updated);
        localStorage.setItem(`scheduled_posts_${user.id}`, JSON.stringify(updated));
        addNotification("Post annulé.", "warning");
    };

    const publishNow = async (postId) => {
        const post = scheduledPosts.find(p => p.id === postId);
        if (!post) return;

        const success = await triggerPostPublication(post);

        if (success) {
            const updated = scheduledPosts.map(p => {
                if (p.id === postId) return { ...p, status: 'published', scheduledDate: new Date() };
                return p;
            });
            setScheduledPosts(updated);
            localStorage.setItem(`scheduled_posts_${user.id}`, JSON.stringify(updated));
            addNotification("Post publié immédiatement !", "success");
        }
    };

    const getPostsForDate = (date) => {
        return scheduledPosts.filter(p => isSameDay(new Date(p.scheduledDate), date));
    };

    // Calendar Helpers
    const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    const changeMonth = (offset) => {
        const newDate = new Date(currentDate);
        newDate.setMonth(newDate.getMonth() + offset);
        setCurrentDate(newDate);
    };
    const isSameDay = (d1, d2) => d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();

    const renderSocialGrid = () => {
        const totalDays = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        const startOffset = firstDay === 0 ? 6 : firstDay - 1;

        const days = [];
        for (let i = 0; i < startOffset; i++) days.push(<div key={`empty-${i}`} className="cal-day empty"></div>);

        for (let i = 1; i <= totalDays; i++) {
            const currentDayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), i);
            const posts = getPostsForDate(currentDayDate);
            const isSelected = isSameDay(currentDayDate, selectedDate);
            const isToday = isSameDay(currentDayDate, new Date());

            days.push(
                <div
                    key={i}
                    className={`cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                    onClick={() => setSelectedDate(currentDayDate)}
                >
                    <span className="cal-day-num">{i}</span>
                    <div className="cal-dots">
                        {posts.slice(0, 3).map((p, idx) => (
                            <div key={idx} className="cal-dot social-dot"></div>
                        ))}
                    </div>
                </div>
            );
        }
        return days;
    };

    const selectedPosts = getPostsForDate(selectedDate);
    const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
    const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

    if (loading) return <div className="calendar-loading">Chargement du planning...</div>;

    return (
        <div className="calendar-page-v2">
            <header className="cal-header-v2">
                <div className="cal-title-block">
                    <h1>Planning</h1>
                    <p>Gérez vos publications et votre agenda social</p>
                </div>
                <div className="cal-header-actions">
                    <button className="cal-btn-lite" onClick={() => {
                        const now = new Date();
                        setCurrentDate(now);
                        setSelectedDate(now);
                    }}>{t('cal_today')}</button>
                    <button className="cal-btn-primary" onClick={() => setShowPostModal(true)}>
                        <Zap size={18} />
                        <span>{t('cal_schedule_post')}</span>
                    </button>
                </div>
            </header>

            <main className="cal-main-v2">
                {/* CALENDAR SECTION - Style "Nu" */}
                <section className="cal-section-v2">
                    <div className="cal-month-nav">
                        <h2>{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h2>
                        <div className="cal-nav-btns">
                            <button onClick={() => changeMonth(-1)}><ChevronLeft size={20} /></button>
                            <button onClick={() => changeMonth(1)}><ChevronRight size={20} /></button>
                        </div>
                    </div>
                    <div className="cal-weekdays-v2">
                        {dayNames.map(d => <span key={d}>{d}</span>)}
                    </div>
                    <div className="cal-grid-v2">
                        {renderSocialGrid()}
                    </div>
                </section>

                {/* AGENDA SECTION - Style Social Feed */}
                <section className="agenda-section-v2">
                    <div className="agenda-header-v2">
                        <h3>{selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                        <span className="agenda-count">{selectedPosts.length} {t('cal_posts')}</span>
                    </div>

                    <div className="agenda-feed-v2">
                        {selectedPosts.length > 0 ? (
                            selectedPosts.map((post, i) => (
                                <article key={i} className={`agenda-item-v2 ${post.status}`}>
                                    <div className="item-time">
                                        <Clock size={12} />
                                        <span>{new Date(post.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <div className="item-content">
                                        <div className="item-badge">{post.status === 'published' ? t('cal_published') : t('cal_scheduled')}</div>
                                        <p>"{post.content}"</p>
                                    </div>
                                    <div className="item-actions">
                                        <button onClick={() => setActiveMenuId(activeMenuId === post.id ? null : post.id)}>
                                            <MoreHorizontal size={18} />
                                        </button>
                                        {activeMenuId === post.id && (
                                            <div className="item-dropdown">
                                                <div className="drop-item" onClick={() => { publishNow(post.id); setActiveMenuId(null); }}>{t('cal_publish_now')}</div>
                                                <div className="drop-item delete" onClick={() => { deletePost(post.id); setActiveMenuId(null); }}>{t('cal_cancel_post')}</div>
                                            </div>
                                        )}
                                    </div>
                                </article>
                            ))
                        ) : (
                            <div className="agenda-empty-v2">
                                <div className="empty-icon-v2"><Zap size={32} /></div>
                                <p>{t('cal_no_posts')}</p>
                                <button className="btn-empty-add" onClick={() => setShowPostModal(true)}>{t('cal_schedule_btn')}</button>
                            </div>
                        )}
                    </div>
                </section>
            </main>

            {/* ADD POST MODAL (Social) */}
            {showPostModal && (
                <div className="modal-overlay">
                    <div className="modal-content-pro large">
                        <h3>Planifier un Post Social</h3>
                        <div className="modal-form">
                            <div>
                                <label>Contenu du post</label>
                                <textarea
                                    rows="5"
                                    value={newPostData.content}
                                    onChange={(e) => setNewPostData({ ...newPostData, content: e.target.value })}
                                    placeholder="Quoi de neuf aujourd'hui ?"
                                    className="modal-textarea"
                                />
                            </div>
                            <div className="form-row">
                                <div>
                                    <label>Date</label>
                                    <input
                                        type="date"
                                        value={newPostData.date}
                                        onChange={(e) => setNewPostData({ ...newPostData, date: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label>Heure</label>
                                    <input
                                        type="time"
                                        value={newPostData.time}
                                        onChange={(e) => setNewPostData({ ...newPostData, time: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="post-preview-info">
                                <Zap size={14} color="#8b5cf6" />
                                <span>Ce post sera publié automatiquement au moment choisi.</span>
                            </div>
                        </div>
                        <div className="modal-actions">
                            <button className="btn-text" onClick={() => setShowPostModal(false)}>{t('cal_cancel_post')}</button>
                            <button className="btn-primary social-btn" onClick={handleSchedulePost}>{t('cal_schedule_confirm')}</button>
                        </div>
                    </div>
                </div>
            )}
            {/* TOAST NOTIFICATIONS */}
            <div className="toast-container">
                {notifications.map(n => (
                    <div key={n.id} className={`toast-message ${n.type} slide-in`}>
                        {n.type === 'success' ? <div className="toast-icon">✓</div> : <Zap size={16} />}
                        <span>{n.msg}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CalendarPage;



