import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Clock,
    BookOpen,
    Zap,
    MapPin,
    MoreHorizontal
} from 'lucide-react';
import './CalendarPage.css';

const CalendarPage = () => {
    const { user } = useAuth();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    // Social Scheduler State
    const [viewMode, setViewMode] = useState('study'); // 'study' or 'social'
    const [scheduledPosts, setScheduledPosts] = useState([]);
    const [showPostModal, setShowPostModal] = useState(false);
    const [newPostData, setNewPostData] = useState({ content: '', date: '', time: '12:00', platform: 'feed' });

    // Popup State
    const [activeMenuId, setActiveMenuId] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTaskData, setNewTaskData] = useState({ title: '', type: 'lesson', time: '09:00', duration: '60 min' });

    // Toast/Feedback state
    const [notifications, setNotifications] = useState([]);

    const addNotification = (msg, type = 'success') => {
        const id = Date.now();
        setNotifications(prev => [...prev, { id, msg, type }]);
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 4000);
    };

    useEffect(() => {
        // Close menu when clicking outside
        const closeMenu = () => setActiveMenuId(null);
        document.addEventListener('click', closeMenu);
        return () => document.removeEventListener('click', closeMenu);
    }, []);

    useEffect(() => {
        fetchTasks();
    }, [user?.id]);

    const fetchTasks = async () => {
        try {
            const res = await axios.get(`/students/${user.id}/enrollments`);
            const enrollments = res.data.filter(e => e.status === 'active');

            // Generate Tasks from Enrollments
            const generatedTasks = [];
            const today = new Date();

            // Load saved custom tasks from local storage
            const storedTasks = JSON.parse(localStorage.getItem(`custom_tasks_${user.id}`)) || [];
            if (storedTasks.length > 0) {
                storedTasks.forEach(t => {
                    t.date = new Date(t.date); // Restore Date object
                    generatedTasks.push(t);
                });
            }

            // Generate synthetic enrollment tasks based on start_date
            enrollments.forEach((enr) => {
                const startDate = new Date(enr.created_at || enr.start_date);
                // Every 2 days schedule
                for (let i = 0; i < 30; i += 2) {
                    const taskDate = new Date(startDate);
                    taskDate.setDate(startDate.getDate() + i);

                    const isEval = (i % 5 === 0 && i !== 0);

                    // Simple logic: if task is in the past, assume done? No, keep it simple.

                    generatedTasks.push({
                        id: `${enr.id}-${i}`,
                        date: taskDate,
                        title: enr.courses.title,
                        type: isEval ? 'exam' : 'lesson',
                        time: '10:00',
                        duration: '45 min',
                        description: isEval ? 'Évaluation de module' : 'Session d\'apprentissage',
                        isGenerated: true,
                        completed: false
                    });
                }
            });

            // Default demo event if empty
            if (generatedTasks.length === 0) {
                generatedTasks.push({
                    id: 'demo-1',
                    date: today,
                    title: 'Découverte de la plateforme',
                    type: 'lesson',
                    time: '09:00',
                    duration: '30 min',
                    description: 'Bienvenue sur Brainet',
                    completed: false
                });
            }

            setTasks(generatedTasks);
            setLoading(false);
        } catch (error) {
            console.error("Calendar fetch failed", error);
            setLoading(false);
        }
    };

    const handleAddTask = () => {
        if (!newTaskData.title) return;

        const newTask = {
            id: `custom-${Date.now()}`,
            date: selectedDate,
            title: newTaskData.title,
            type: newTaskData.type,
            time: newTaskData.time,
            duration: newTaskData.duration,
            description: 'Tâche planifiée manuellement',
            isGenerated: false,
            completed: false
        };

        const newTasks = [...tasks, newTask];
        setTasks(newTasks);

        // Persist only custom tasks
        const customTasks = newTasks.filter(t => !t.isGenerated);
        localStorage.setItem(`custom_tasks_${user.id}`, JSON.stringify(customTasks));

        setShowAddModal(false);
        setNewTaskData({ title: '', type: 'lesson', time: '09:00', duration: '60 min' });
    };

    const handleDeleteTask = (taskId) => {
        const newTasks = tasks.filter(t => t.id !== taskId);
        setTasks(newTasks);

        // Persist update
        const customTasks = newTasks.filter(t => !t.isGenerated);
        localStorage.setItem(`custom_tasks_${user.id}`, JSON.stringify(customTasks));
    };

    const toggleCompletion = (taskId) => {
        const newTasks = tasks.map(t => {
            if (t.id === taskId) return { ...t, completed: !t.completed };
            return t;
        });
        setTasks(newTasks);
    };

    // Helper to send post to backend
    const triggerPostPublication = async (post) => {
        try {
            console.log("Attempting to publish post:", post);
            const res = await axios.post('/social/posts', {
                authorId: user.id,
                authorType: user.role || 'student',
                content: post.content,
                mediaType: 'text',
                mediaUrl: null
            });
            console.log("Post published successfully:", res.data);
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
                // "scheduled" AND time is passed
                return post.status === 'scheduled' && postTime <= now;
            });

            if (postsToPublish.length === 0) return;

            // We found posts to publish.
            // Create a copy to update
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
                // Update State
                setScheduledPosts(updatedPosts);
                localStorage.setItem(`scheduled_posts_${user.id}`, JSON.stringify(updatedPosts));
                addNotification(`Post publié avec succès : ${lastPublishedTitle}`, 'success');
            }
        };

        // Check every 3 seconds for near-instant publishing
        const interval = setInterval(checkAndPublish, 3000);

        return () => clearInterval(interval);
    }, [user.id]); // Run once on mount (re-run only if user changes)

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
    const getTasksForDate = (date) => tasks.filter(t => isSameDay(new Date(t.date), date));

    const renderCalendarGrid = () => {
        const totalDays = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        const startOffset = firstDay === 0 ? 6 : firstDay - 1;

        const days = [];
        for (let i = 0; i < startOffset; i++) days.push(<div key={`empty-${i}`} className="cal-day empty"></div>);

        for (let i = 1; i <= totalDays; i++) {
            const currentDayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), i);
            const dayTasks = getTasksForDate(currentDayDate);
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
                        {dayTasks.slice(0, 3).map((t, idx) => (
                            <div key={idx} className={`cal-dot ${t.type}`}></div>
                        ))}
                    </div>
                </div>
            );
        }
        return days;
    };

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

    const selectedTasks = getTasksForDate(selectedDate);
    const selectedPosts = getPostsForDate(selectedDate);
    const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
    const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

    if (loading) return <div className="calendar-loading">Chargement du planning...</div>;

    return (
        <div className="calendar-page">
            <header className="page-header">
                <div>
                    <h1>Mon Organisation</h1>
                    <div className="view-switcher-pill">
                        <button
                            className={`pill-btn ${viewMode === 'study' ? 'active' : ''}`}
                            onClick={() => setViewMode('study')}
                        >
                            <BookOpen size={16} /> Académique
                        </button>
                        <button
                            className={`pill-btn ${viewMode === 'social' ? 'active social-active' : ''}`}
                            onClick={() => setViewMode('social')}
                        >
                            <Zap size={16} /> Social
                        </button>
                    </div>
                </div>
                <div className="cal-actions">
                    <button className="cal-btn today" onClick={() => {
                        const now = new Date();
                        setCurrentDate(now);
                        setSelectedDate(now);
                    }}>Aujourd'hui</button>
                    {viewMode === 'study' ? (
                        <button className="cal-btn add" onClick={() => setShowAddModal(true)}>
                            Nouvelle Tâche
                        </button>
                    ) : (
                        <button className="cal-btn add social" onClick={() => setShowPostModal(true)}>
                            Planifier Post
                        </button>
                    )}
                </div>
            </header>

            <div className="calendar-layout-pro">
                {/* CALENDAR GRID */}
                <div className="calendar-main shadow-pro">
                    <div className="cal-header">
                        <h2>{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h2>
                        <div className="cal-nav">
                            <button onClick={() => changeMonth(-1)}><ChevronLeft size={20} /></button>
                            <button onClick={() => changeMonth(1)}><ChevronRight size={20} /></button>
                        </div>
                    </div>
                    <div className="cal-weekdays">
                        {dayNames.map(d => <span key={d}>{d}</span>)}
                    </div>
                    <div className="cal-grid">
                        {viewMode === 'study' ? renderCalendarGrid() : renderSocialGrid()}
                    </div>
                </div>

                {/* AGENDA PANEL */}
                <div className="agenda-panel shadow-pro">
                    <div className="agenda-header">
                        <h3>{viewMode === 'study' ? 'Agenda du' : 'Posts du'} {selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                        <span className="task-count-badge">
                            {viewMode === 'study' ? `${selectedTasks.length} événements` : `${selectedPosts.length} posts`}
                        </span>
                    </div>

                    <div className="agenda-timeline">
                        {viewMode === 'study' ? (
                            selectedTasks.length > 0 ? (
                                selectedTasks.map((task, i) => (
                                    <div key={i} className={`agenda-card ${task.type} ${task.completed ? 'completed' : ''}`}>
                                        <div className="a-time-col">
                                            <span className="a-time">{task.time}</span>
                                            <span className="a-dur">{task.duration}</span>
                                        </div>
                                        <div className="a-line-col">
                                            <div className="a-dot"></div>
                                            <div className="a-line"></div>
                                        </div>
                                        <div className="a-content-col">
                                            <div className="a-type-badge">{task.type === 'exam' ? 'Examen' : task.type === 'review' ? 'Révision' : 'Cours'}</div>
                                            <h4 style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>{task.title}</h4>
                                            <p>{task.description}</p>
                                        </div>
                                        <div className="a-actions" onClick={(e) => e.stopPropagation()}>
                                            <button className="a-more-btn" onClick={() => setActiveMenuId(activeMenuId === task.id ? null : task.id)}>
                                                <MoreHorizontal size={16} />
                                            </button>
                                            {activeMenuId === task.id && (
                                                <div className="task-dropdown-menu">
                                                    <div className="menu-item" onClick={() => { toggleCompletion(task.id); setActiveMenuId(null); }}>
                                                        {task.completed ? 'Marquer non fait' : 'Marquer comme fait'}
                                                    </div>
                                                    <div className="menu-item delete" onClick={() => { handleDeleteTask(task.id); setActiveMenuId(null); }}>
                                                        Supprimer
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-agenda">
                                    <div className="empty-icon-box"><CalendarIcon size={32} /></div>
                                    <p>Journée libre</p>
                                    <div className="empty-desc">Aucun événement n'est prévu pour cette date. Profitez-en pour vous reposer !</div>
                                    <button className="add-task-btn" onClick={() => setShowAddModal(true)}>Ajouter une tâche</button>
                                </div>
                            )
                        ) : (
                            selectedPosts.length > 0 ? (
                                selectedPosts.map((post, i) => (
                                    <div key={i} className={`agenda-card social-post-card ${post.status}`}>
                                        <div className="a-time-col">
                                            <span className="a-time">{new Date(post.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            <span className="social-badge-mini">FEED</span>
                                        </div>
                                        <div className="a-line-col">
                                            <div className="a-dot social-dot"></div>
                                            <div className="a-line"></div>
                                        </div>
                                        <div className="a-content-col">
                                            <div className="social-status-badge">{post.status === 'published' ? 'Publié' : 'Planifié'}</div>
                                            <p className="post-preview">"{post.content}"</p>
                                        </div>
                                        <div className="a-actions" onClick={(e) => e.stopPropagation()}>
                                            <button className="a-more-btn" onClick={() => setActiveMenuId(activeMenuId === post.id ? null : post.id)}>
                                                <MoreHorizontal size={16} />
                                            </button>
                                            {activeMenuId === post.id && (
                                                <div className="task-dropdown-menu">
                                                    {post.status === 'scheduled' && (
                                                        <div className="menu-item" onClick={() => { publishNow(post.id); setActiveMenuId(null); }}>
                                                            Publier maintenant
                                                        </div>
                                                    )}
                                                    <div className="menu-item delete" onClick={() => { deletePost(post.id); setActiveMenuId(null); }}>
                                                        Annuler le post
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-agenda">
                                    <div className="empty-icon-box"><Zap size={32} /></div>
                                    <p>Silence radio</p>
                                    <div className="empty-desc">Vous n'avez aucun post planifié pour aujourd'hui. Prêt à partager quelque chose ?</div>
                                    <button className="add-task-btn social" onClick={() => setShowPostModal(true)}>Planifier un post</button>
                                </div>
                            )
                        )}
                    </div>
                </div>
            </div>

            {/* ADD TASK MODAL (Academic) */}
            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content-pro">
                        <h3>Nouvelle Tâche</h3>
                        <div className="modal-form">
                            <div>
                                <label>Titre</label>
                                <input
                                    type="text"
                                    value={newTaskData.title}
                                    onChange={(e) => setNewTaskData({ ...newTaskData, title: e.target.value })}
                                    placeholder="Ex: Révision Mathématiques"
                                />
                            </div>
                            <div className="form-row">
                                <div>
                                    <label>Type</label>
                                    <select
                                        value={newTaskData.type}
                                        onChange={(e) => setNewTaskData({ ...newTaskData, type: e.target.value })}
                                    >
                                        <option value="lesson">Cours</option>
                                        <option value="review">Révision</option>
                                        <option value="exam">Examen</option>
                                    </select>
                                </div>
                                <div>
                                    <label>Heure</label>
                                    <input
                                        type="time"
                                        value={newTaskData.time}
                                        onChange={(e) => setNewTaskData({ ...newTaskData, time: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="modal-actions">
                            <button className="btn-text" onClick={() => setShowAddModal(false)}>Annuler</button>
                            <button className="btn-primary" onClick={handleAddTask}>Ajouter</button>
                        </div>
                    </div>
                </div>
            )}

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
                            <button className="btn-text" onClick={() => setShowPostModal(false)}>Annuler</button>
                            <button className="btn-primary social-btn" onClick={handleSchedulePost}>Planifier</button>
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
