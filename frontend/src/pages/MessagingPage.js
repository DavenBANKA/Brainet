import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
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
    X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import formatDistanceToNow from 'date-fns/formatDistanceToNow';
import { fr } from 'date-fns/locale/fr';
import './MessagingPage.css';

const MessagingPage = () => {
    const { user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [activeConv, setActiveConv] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showStickerPicker, setShowStickerPicker] = useState(false);
    const messagesEndRef = useRef(null);
    const stickerPickerRef = useRef(null);

    const STICKERS = [
        { id: 's1', char: '🚀', name: 'Rocket' }, { id: 's2', char: '💎', name: 'Diamond' },
        { id: 's3', char: '🔥', name: 'Fire' }, { id: 's4', char: '🧠', name: 'Brain' },
        { id: 's5', char: '⚡', name: 'Zap' }, { id: 's6', char: '🏆', name: 'Trophy' },
        { id: 's7', char: '🌟', name: 'Star' }, { id: 's8', char: '💻', name: 'Tech' },
        { id: 's9', char: '🦁', name: 'Lion' }, { id: 's10', char: '👑', name: 'Crown' },
        { id: 's11', char: '🦄', name: 'Unicorn' }, { id: 's12', char: '🌈', name: 'Rainbow' },
        { id: 's13', char: '🎨', name: 'Art' }, { id: 's14', char: '🍕', name: 'Pizza' },
        { id: 's15', char: '📈', name: 'Chart' }, { id: 's16', char: '🛡️', name: 'Shield' },
        { id: 's17', char: '🌍', name: 'World' }, { id: 's18', char: '🎮', name: 'Game' },
        { id: 's19', char: '🦾', name: 'Power' }, { id: 's20', char: '🧘', name: 'Zen' },
        { id: 's21', char: '🥂', name: 'Cheers' }, { id: 's22', char: '🎁', name: 'Gift' },
        { id: 's23', char: '🎭', name: 'Drama' }, { id: 's24', char: '🛸', name: 'UFO' },
        { id: 's25', char: '🎸', name: 'Rock' }, { id: 's26', char: '🧩', name: 'Puzzle' },
        { id: 's27', char: '🤖', name: 'Robot' }, { id: 's28', char: '🧜', name: 'Magic' },
        { id: 's29', char: '🦅', name: 'Eagle' }, { id: 's30', char: '🌋', name: 'Volcano' }
    ];

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (stickerPickerRef.current && !stickerPickerRef.current.contains(event.target)) {
                setShowStickerPicker(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        fetchConversations();
    }, []);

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
        if (!finalContent.trim() || !activeConv) return;

        setSending(true);
        if (type === 'text') setNewMessage('');
        if (type === 'sticker') setShowStickerPicker(false);

        try {
            const res = await axios.post('/messages/messages', {
                conversationId: activeConv.id,
                senderId: user.id,
                senderType: 'student',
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

    const handleSendSticker = (sticker) => {
        handleSendMessage(null, 'sticker', sticker.char);
    };

    const filteredConversations = (conversations || []).filter(conv => {
        const name = conv.otherParticipant?.name?.toLowerCase() || '';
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
                        <h2>Messages</h2>
                        <div className="header-actions">
                            <MoreHorizontal size={20} className="action-icon" />
                        </div>
                    </div>

                    <div className="search-box">
                        <input
                            type="text"
                            placeholder="Rechercher une discussion..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search size={18} className="search-icon" />
                        {searchTerm && (
                            <button className="clear-search-btn" onClick={clearSearch}>
                                <X size={16} />
                            </button>
                        )}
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
                                            <img src={conv.otherParticipant.avatar_url.startsWith('http') ? conv.otherParticipant.avatar_url : `http://localhost:3000${conv.otherParticipant.avatar_url}`} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder">{conv.otherParticipant.name[0]}</div>
                                        )}
                                        <div className="online-status"></div>
                                    </div>
                                    <div className="conv-info">
                                        <div className="conv-top">
                                            <span className="conv-name">{conv.otherParticipant.name}</span>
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
                                <div className="header-left">
                                    <button className="back-btn" onClick={() => setActiveConv(null)}>
                                        <ChevronLeft size={24} />
                                    </button>
                                    <div className="chat-avatar">
                                        {activeConv.otherParticipant.avatar_url ? (
                                            <img src={activeConv.otherParticipant.avatar_url.startsWith('http') ? activeConv.otherParticipant.avatar_url : `http://localhost:3000${activeConv.otherParticipant.avatar_url}`} alt="" />
                                        ) : (
                                            <div className="avatar-placeholder">{activeConv.otherParticipant.name[0]}</div>
                                        )}
                                    </div>
                                    <div className="chat-user-info">
                                        <h3>{activeConv.otherParticipant.name}</h3>
                                        <span>En ligne</span>
                                    </div>
                                </div>
                                <div className="header-right">
                                    <Phone size={20} className="action-icon" />
                                    <Video size={20} className="action-icon" />
                                    <Info size={20} className="action-icon" />
                                </div>
                            </header>

                            <div className="messages-container">
                                {messages.map((msg, idx) => (
                                    <div key={msg.id} className={`message-row ${msg.sender_id === user.id ? 'own' : 'other'} ${msg.media_type === 'sticker' ? 'sticker-row' : ''}`}>
                                        <div className={`message-bubble ${msg.media_type === 'sticker' ? 'sticker-bubble' : ''}`}>
                                            {msg.media_type === 'sticker' ? (
                                                <span className="sticker-content">{msg.content}</span>
                                            ) : (
                                                <p>{msg.content}</p>
                                            )}
                                            <div className="message-meta">
                                                <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                {msg.sender_id === user.id && (
                                                    msg.read ? <CheckCheck size={14} className="status-read" /> : <Check size={14} />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>

                            <footer className="chat-footer">
                                <div className="input-actions-left">
                                    <ImageIcon size={22} className="action-icon" />
                                    <Paperclip size={22} className="action-icon" />
                                    <div className="sticker-picker-container" ref={stickerPickerRef}>
                                        <Smile
                                            size={22}
                                            className={`action-icon ${showStickerPicker ? 'active' : ''}`}
                                            onClick={() => setShowStickerPicker(!showStickerPicker)}
                                        />
                                        {showStickerPicker && (
                                            <div className="sticker-picker-overlay animate-slide-up">
                                                <div className="picker-header">
                                                    <h4>Stickers Brainet</h4>
                                                </div>
                                                <div className="stickers-grid">
                                                    {STICKERS.map(s => (
                                                        <div
                                                            key={s.id}
                                                            className="sticker-item"
                                                            onClick={() => handleSendSticker(s)}
                                                        >
                                                            {s.char}
                                                        </div>
                                                    ))}
                                                </div>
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
