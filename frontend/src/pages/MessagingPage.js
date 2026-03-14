import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import EmojiPicker from 'emoji-picker-react';
import {
    Search,
    Send,
    MoreVertical,
    Image as ImageIcon,
    Paperclip,
    Smile,
    Phone,
    Video,
    Info,
    ChevronLeft,
    User,
    Check,
    CheckCheck,
    Clock,
    Shield,
    Mic,
    MoreHorizontal,
    X,
    File as FileIcon,
    Download
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import formatDistanceToNow from 'date-fns/formatDistanceToNow';
import { fr } from 'date-fns/locale/fr';
import BadgeIcon from '../components/BadgeIcon';
import './MessagingPage.css';

const MessagingPage = () => {
    const { user, role } = useAuth();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [conversations, setConversations] = useState([]);
    const [activeConv, setActiveConv] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const messagesEndRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
                setShowEmojiPicker(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const initHandledRef = useRef(false);

    useEffect(() => {
        const initialize = async () => {
            if (!user?.id) return;

            // On ne veut le loading screen que pour le tout premier chargement
            if (conversations.length === 0) setLoading(true);

            try {
                // 1. Récupération de la liste
                const res = await axios.get(`/messages/conversations/${user.id}`);
                const currentConvs = res.data;
                setConversations(currentConvs);

                // 2. Vérification s'il y a une demande d'ouverture automatique
                const targetId = searchParams.get('userId');
                const targetType = searchParams.get('userType') || 'student';

                if (targetId && targetId !== 'null' && targetId !== 'undefined' && targetId !== user.id && !initHandledRef.current) {
                    console.log('🔵 Auto-init messaging with:', targetId);

                    const initRes = await axios.post('/messages/conversations/init', {
                        userId1: user.id,
                        type1: role || 'student',
                        userId2: targetId,
                        type2: targetType
                    });

                    const conversationId = initRes.data.conversationId;
                    const refreshRes = await axios.get(`/messages/conversations/${user.id}`);
                    const updatedConvs = refreshRes.data;
                    setConversations(updatedConvs);

                    const targetConv = updatedConvs.find(c => String(c.id) === String(conversationId));
                    if (targetConv) {
                        console.log('🎯 Basculement vers la conversation:', targetConv.id);
                        setActiveConv(targetConv);
                        initHandledRef.current = true;
                        // Nettoyage URL
                        navigate('/dashboard/messages', { replace: true });
                    }
                }
            } catch (err) {
                console.error("❌ Erreur d'initialisation messagerie:", err);
            } finally {
                setLoading(false);
            }
        };

        initialize();
    }, [user?.id, searchParams, role, navigate]);

    useEffect(() => {
        if (activeConv) {
            fetchMessages(activeConv.id);
            const interval = setInterval(() => fetchMessages(activeConv.id, true), 5000);
            return () => clearInterval(interval);
        }
    }, [activeConv]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchConversations = async () => {
        try {
            const res = await axios.get(`/messages/conversations/${user.id}`);
            setConversations(res.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching conversations:', error);
            setLoading(false);
        }
    };

    const fetchMessages = async (convId, silent = false) => {
        try {
            const res = await axios.get(`/messages/messages/${convId}`);
            setMessages(res.data);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const handleSendMessage = async (e, type = 'text', content = null) => {
        if (e) e.preventDefault();
        const finalContent = content || newMessage;
        if (!finalContent.trim() && type === 'text' && !content) return;
        if (!activeConv) return;

        setSending(true);
        if (type === 'text') setNewMessage('');

        try {
            const res = await axios.post('/messages/messages', {
                conversationId: activeConv.id,
                senderId: user.id,
                senderType: role || 'student',
                content: finalContent,
                mediaType: type
            });
            setMessages([...messages, res.data]);
            setSending(false);
            fetchConversations();
        } catch (error) {
            console.error('Error sending message:', error);
            setSending(false);
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file || !activeConv) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            setSending(true);
            const uploadRes = await axios.post('/upload/media', formData);
            const { url, type, filename } = uploadRes.data;

            await handleSendMessage(null, type, url);
        } catch (error) {
            console.error('File upload error:', error);
        } finally {
            setSending(false);
        }
    };

    const onEmojiClick = (emojiData) => {
        setNewMessage(prev => prev + emojiData.emoji);
    };

    // Helper for User ID display
    const getDisplayName = (participant) => {
        if (participant?.name && participant.name.trim() !== '' && participant.name !== 'Utilisateur Brainet') {
            return participant.name;
        }
        return `Brainet ID: ${participant?.id?.substring(0, 8).toUpperCase() || '#'}`;
    };

    const getAvatarLetter = (participant) => {
        const displayName = getDisplayName(participant);
        if (displayName.startsWith('Brainet ID:')) {
            return '#';
        }
        return displayName[0]?.toUpperCase() || '#';
    };

    const filteredConversations = (conversations || []).filter(conv => {
        const name = getDisplayName(conv.otherParticipant).toLowerCase();
        const search = searchTerm.toLowerCase();
        const lastMsg = conv.lastMessage?.content?.toLowerCase() || '';
        return name.includes(search) || lastMsg.includes(search);
    });

    const clearSearch = () => setSearchTerm('');

    if (loading) return (
        <div className="messaging-loading">
            <div className="elite-spinner"></div>
            <p className="loading-text">SÉCURISATION DU RÉSEAU BRAINET...</p>
        </div>
    );

    return (
        <div className="messaging-page">
            <div className="messaging-container shadow-pro">
                {/* SIDEBAR */}
                <aside className={`messaging-sidebar ${activeConv ? 'hidden-mobile' : ''}`}>
                    <div className="sidebar-header">
                        <div className="user-avatar-small">
                            {user?.avatar_url ? (
                                <img src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:5000${user.avatar_url}`} alt="Moi" />
                            ) : (
                                <div className="avatar-placeholder-small">{user?.name?.[0]?.toUpperCase() || 'M'}</div>
                            )}
                        </div>
                        <div className="header-actions">
                            <Clock size={20} title="Statut" className="action-icon" />
                            <Smile size={20} title="Nouveaux message" className="action-icon" />
                            <MoreVertical size={20} title="Menu" className="action-icon" />
                        </div>
                    </div>

                    <div className="search-box">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Rechercher ou démarrer une discussion"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="conversations-list">
                        {filteredConversations.length > 0 ? (
                            filteredConversations.map(conv => (
                                <div
                                    key={conv.id}
                                    className={`conversation-item ${activeConv?.id === conv.id ? 'active' : ''}`}
                                    onClick={() => setActiveConv(conv)}
                                >
                                    <div className="conv-avatar">
                                        {conv.otherParticipant.avatar_url ? (
                                            <img src={conv.otherParticipant.avatar_url.startsWith('http') ? conv.otherParticipant.avatar_url : `http://localhost:5000${conv.otherParticipant.avatar_url}`} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder">{getAvatarLetter(conv.otherParticipant)}</div>
                                        )}
                                    </div>
                                    <div className="conv-info">
                                        <div className="conv-top">
                                            <div className="conv-name-with-badge">
                                                <span className="conv-name">{getDisplayName(conv.otherParticipant)}</span>
                                                {conv.otherParticipant.badge_type && (
                                                    <BadgeIcon type={conv.otherParticipant.badge_type} size={28} />
                                                )}
                                            </div>
                                            <span className="conv-time">
                                                {conv.last_message_at ? formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: false, locale: fr }) : ''}
                                            </span>
                                        </div>
                                        <div className="conv-bottom">
                                            <p className="last-message">
                                                {conv.lastMessage ? conv.lastMessage.content : 'Nouvelle conversation'}
                                            </p>
                                            {conv.unread_count > 0 && <span className="unread-badge">{conv.unread_count}</span>}
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="empty-convs">
                                <Shield size={32} />
                                <p>Aucune discussion trouvée.</p>
                            </div>
                        )}
                    </div>
                </aside>

                {/* CHAT AREA */}
                <main className={`chat-area ${!activeConv ? 'hidden-mobile chat-empty-state' : ''}`}>
                    {activeConv ? (
                        <>
                            <header className="chat-header">
                                <div 
                                    className="header-left" 
                                    onClick={() => navigate(`/dashboard/profile?user=${activeConv.otherParticipant.id}`)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <button className="back-btn" onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveConv(null);
                                    }}>
                                        <ChevronLeft size={24} />
                                    </button>
                                    <div className="chat-avatar">
                                        {activeConv.otherParticipant.avatar_url ? (
                                            <img src={activeConv.otherParticipant.avatar_url.startsWith('http') ? activeConv.otherParticipant.avatar_url : `http://localhost:5000${activeConv.otherParticipant.avatar_url}`} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder">{getAvatarLetter(activeConv.otherParticipant)}</div>
                                        )}
                                    </div>
                                    <div className="chat-user-info">
                                        <div className="chat-user-name-with-badge">
                                            <h3>{getDisplayName(activeConv.otherParticipant)}</h3>
                                            {activeConv.otherParticipant.badge_type && (
                                                <BadgeIcon type={activeConv.otherParticipant.badge_type} size={35} />
                                            )}
                                        </div>
                                        <span>Cliquez ici pour plus d'infos</span>
                                    </div>
                                </div>
                                <div className="header-right">
                                    <Info size={20} className="action-icon" />
                                </div>
                            </header>

                            <div className="messages-container">
                                {messages.map((msg, idx) => {
                                    // Debug log to check IDs
                                    // console.log('Msg check:', msg.sender_id, user.id, user.uid);

                                    const isOwn = String(msg.sender_id) === String(user.id) ||
                                        (user.uid && String(msg.sender_id) === String(user.uid));

                                    return (
                                        <div key={msg.id} className={`message-row ${isOwn ? 'own' : 'other'}`}>
                                            <div className="message-bubble-wrapper">
                                                {!isOwn && (
                                                    <div className="message-sender-header">
                                                        <div className="message-sender-name-with-badge">
                                                            <span className="message-sender-name">{getDisplayName(activeConv.otherParticipant)}</span>
                                                            {activeConv.otherParticipant.badge_type && (
                                                                <BadgeIcon type={activeConv.otherParticipant.badge_type} size={25} />
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                                <div className="message-bubble">
                                                    {msg.media_type === 'image' ? (
                                                        <div className="message-image">
                                                            <img src={msg.content.startsWith('http') ? msg.content : `http://localhost:5000${msg.content}`} alt="Envoi" />
                                                        </div>
                                                    ) : msg.media_type === 'video' ? (
                                                        <div className="message-video">
                                                            <video controls src={msg.content.startsWith('http') ? msg.content : `http://localhost:5000${msg.content}`} />
                                                        </div>
                                                    ) : msg.media_type === 'document' ? (
                                                        <a href={msg.content.startsWith('http') ? msg.content : `http://localhost:5000${msg.content}`} target="_blank" rel="noopener noreferrer" className="message-file">
                                                            <FileIcon size={24} />
                                                            <span>Document</span>
                                                            <Download size={18} />
                                                        </a>
                                                    ) : (
                                                        <p>{msg.content}</p>
                                                    )}
                                                    <div className="message-meta">
                                                        <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                        {isOwn && (
                                                            msg.read ? <CheckCheck size={14} className="status-read" /> : <Check size={14} />
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            <footer className="chat-footer">
                                <div className="input-actions-left">
                                    <input
                                        type="file"
                                        style={{ display: 'none' }}
                                        ref={fileInputRef}
                                        onChange={handleFileUpload}
                                    />
                                    <ImageIcon size={22} className="action-icon" onClick={() => fileInputRef.current.click()} />
                                    <Paperclip size={22} className="action-icon" onClick={() => fileInputRef.current.click()} />
                                    <div className="emoji-picker-container" ref={emojiPickerRef}>
                                        <Smile
                                            size={22}
                                            className={`action-icon ${showEmojiPicker ? 'active' : ''}`}
                                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                        />
                                        {showEmojiPicker && (
                                            <div className="emoji-picker-overlay animate-slide-up">
                                                <EmojiPicker
                                                    onEmojiClick={onEmojiClick}
                                                    width={320}
                                                    height={400}
                                                    searchPlaceholder="Rechercher..."
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <form className="chat-input-form" onSubmit={handleSendMessage}>
                                    <input
                                        type="text"
                                        placeholder="Écrivez votre message..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                    />
                                    <button type="submit" disabled={!newMessage.trim() || sending}>
                                        <Send size={20} />
                                    </button>
                                </form>
                            </footer>
                        </>
                    ) : (
                        <div className="empty-chat-visual">
                            <div className="empty-icon-box">
                                <Shield size={54} />
                            </div>
                            <h2>Vos Messages Sécurisés</h2>
                            <p>Sélectionnez une discussion pour commencer à échanger en toute confidentialité sur Brainet.</p>
                            <div className="secure-badge">
                                <CheckCheck size={18} />
                                <span>Chiffrement de bout en bout actif</span>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default MessagingPage;
