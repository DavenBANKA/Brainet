
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Send,
    Plus,
    MessageCircle,
    Clock,
    Trash2,
    BrainCircuit,
    Lightbulb,
    Search,
    BookOpen,
    PanelLeftClose,
    PanelLeftOpen,
    Brain,
    ArrowLeft
} from 'lucide-react';
import { feedbackService } from '../services/feedbackService';
import './AIBrainetPage.css';

const AIBrainetPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatId, setActiveChatId] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const savedHistory = JSON.parse(localStorage.getItem(`brainet_ai_history_${user.id}`) || '[]');
        setChatHistory(savedHistory);
        if (savedHistory.length > 0) {
            handleSelectChat(savedHistory[0]);
        }
    }, [user.id]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, loading]);

    const handleNewChat = () => {
        setMessages([]);
        setActiveChatId(null);
        setInput('');
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);
    };

    const handleSelectChat = (historyItem) => {
        setMessages(historyItem.messages);
        setActiveChatId(historyItem.id);
    };

    const saveChatToHistory = (newMessages) => {
        const history = JSON.parse(localStorage.getItem(`brainet_ai_history_${user.id}`) || '[]');
        let updatedHistory;

        if (activeChatId) {
            updatedHistory = history.map(h =>
                h.id === activeChatId ? { ...h, messages: newMessages, lastUpdate: new Date() } : h
            );
        } else {
            const newChat = {
                id: Date.now().toString(),
                title: newMessages[0]?.content.substring(0, 40) + '...' || 'Nouvelle conversation',
                messages: newMessages,
                date: new Date().toLocaleDateString(),
                lastUpdate: new Date()
            };
            updatedHistory = [newChat, ...history];
            setActiveChatId(newChat.id);
        }

        localStorage.setItem(`brainet_ai_history_${user.id}`, JSON.stringify(updatedHistory));
        setChatHistory(updatedHistory);
    };

    const handleSend = async (forcedInput) => {
        const messageText = forcedInput || input.trim();
        if (!messageText || loading) return;

        const newUserMessage = { role: 'user', content: messageText };
        const updatedMessages = [...messages, newUserMessage];

        setMessages(updatedMessages);
        setInput('');
        setLoading(true);

        try {
            const response = await axios.post('/ai/chat', {
                message: messageText,
                conversationHistory: messages.slice(-10)
            });

            const aiMessage = { role: 'assistant', content: response.data.response };
            const finalMessages = [...updatedMessages, aiMessage];

            setMessages(finalMessages);
            saveChatToHistory(finalMessages);
            feedbackService.play('SUCCESS');
        } catch (error) {
            console.error('AI Error:', error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "Désolé, la connexion avec le noyau de Brainet a été interrompue. Veuillez réessayer."
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleSuggestionClick = (text) => {
        handleSend(text);
    };

    const deleteChat = (id, e) => {
        e.stopPropagation();
        const history = chatHistory.filter(h => h.id !== id);
        localStorage.setItem(`brainet_ai_history_${user.id}`, JSON.stringify(history));
        setChatHistory(history);
        if (activeChatId === id) {
            handleNewChat();
        }
    };

    const formatMessage = (content) => {
        const elements = [];
        const lines = content.split('\n');
        let currentList = [];
        let listType = null;
        let inCodeBlock = false;
        let codeBlockContent = [];

        lines.forEach((line, i) => {
            // Handle code blocks
            if (line.trim().startsWith('```')) {
                if (inCodeBlock) {
                    elements.push(
                        <pre key={`code-${i}`}>
                            <code>{codeBlockContent.join('\n')}</code>
                        </pre>
                    );
                    codeBlockContent = [];
                    inCodeBlock = false;
                } else {
                    inCodeBlock = true;
                }
                return;
            }

            if (inCodeBlock) {
                codeBlockContent.push(line);
                return;
            }

            // Flush current list if needed
            const isListItem = line.trim().match(/^[-*•]\s/) || line.trim().match(/^\d+\.\s/);
            if (!isListItem && currentList.length > 0) {
                elements.push(
                    <ul key={`list-${i}`}>
                        {currentList.map((item, idx) => (
                            <li key={idx}>{parseLine(item)}</li>
                        ))}
                    </ul>
                );
                currentList = [];
                listType = null;
            }

            // Handle list items
            if (line.trim().match(/^[-*•]\s/)) {
                currentList.push(line.replace(/^[-*•]\s/, '').trim());
                return;
            }

            if (line.trim().match(/^\d+\.\s/)) {
                currentList.push(line.replace(/^\d+\.\s/, '').trim());
                listType = 'ol';
                return;
            }

            // Handle headers
            if (line.trim().startsWith('### ')) {
                elements.push(<h3 key={i}>{parseLine(line.replace(/^###\s/, ''))}</h3>);
                return;
            }
            if (line.trim().startsWith('## ')) {
                elements.push(<h2 key={i}>{parseLine(line.replace(/^##\s/, ''))}</h2>);
                return;
            }
            if (line.trim().startsWith('# ')) {
                elements.push(<h1 key={i}>{parseLine(line.replace(/^#\s/, ''))}</h1>);
                return;
            }

            // Empty lines
            if (line.trim() === '') {
                return; // Skip empty lines for cleaner output
            }

            // Regular paragraphs
            elements.push(<p key={i}>{parseLine(line)}</p>);
        });

        // Flush remaining list
        if (currentList.length > 0) {
            const ListTag = listType === 'ol' ? 'ol' : 'ul';
            elements.push(
                <ListTag key={`list-end`}>
                    {currentList.map((item, idx) => (
                        <li key={idx}>{parseLine(item)}</li>
                    ))}
                </ListTag>
            );
        }

        return elements;
    };

    const parseLine = (text) => {
        if (!text) return '';

        // Replace **bold** with <strong>
        let parts = text.split(/(\*\*.*?\*\*)/g);
        parts = parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={`b-${i}`}>{part.substring(2, part.length - 2)}</strong>;
            }
            return part;
        });

        // Replace inline `code` with <code>
        const result = [];
        parts.forEach((part, i) => {
            if (typeof part === 'string') {
                const codeParts = part.split(/(`.*?`)/g);
                codeParts.forEach((cp, j) => {
                    if (cp.startsWith('`') && cp.endsWith('`')) {
                        result.push(<code key={`c-${i}-${j}`}>{cp.substring(1, cp.length - 1)}</code>);
                    } else if (cp) {
                        result.push(<span key={`s-${i}-${j}`}>{cp}</span>);
                    }
                });
            } else {
                result.push(part);
            }
        });

        return result;
    };

    return (
        <div className={`ai-brainet-layout ${!isSidebarOpen ? 'sidebar-closed' : ''}`}>
            <aside className={`ai-history-sidebar ${!isSidebarOpen ? 'collapsed' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-title-group">
                        <img src="/logo.png" alt="Brainet" className="brainet-mini-logo" />
                        <h2>Historique</h2>
                    </div>
                    <button className="btn-new-chat" onClick={handleNewChat}>
                        <Plus size={20} />
                    </button>
                </div>

                <div className="history-list">
                    {chatHistory.length === 0 ? (
                        <div className="empty-history-note">
                            <Clock size={32} />
                            <p>Aucun historique.</p>
                        </div>
                    ) : (
                        chatHistory.map(chat => (
                            <div
                                key={chat.id}
                                className={`history-item ${activeChatId === chat.id ? 'active' : ''}`}
                                onClick={() => handleSelectChat(chat)}
                            >
                                <MessageCircle size={16} className="history-item-icon" />
                                <div className="history-item-content">
                                    <span className="history-title">{chat.title}</span>
                                    <span className="history-date">{chat.date}</span>
                                </div>
                                <button className="delete-chat-btn" onClick={(e) => deleteChat(chat.id, e)}>
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>

                <div className="sidebar-footer-elite">
                    <div className="user-profile-lite">
                        <div className={`user-avatar-small ${user?.avatar_url ? 'has-img' : ''}`}>
                            {user?.avatar_url ? (
                                <img
                                    src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:3000${user.avatar_url}`}
                                    alt={user.firstName}
                                />
                            ) : (
                                <>{user.firstName?.[0]}{user.lastName?.[0]}</>
                            )}
                        </div>
                        <div className="user-text-small">
                            <strong>{user.firstName} {user.lastName}</strong>
                            <span>Plan Premium</span>
                        </div>
                    </div>
                </div>
            </aside>

            <main className="ai-main-chat">
                <header className="chat-header">
                    <div className="ai-profile-info">
                        <button className="toggle-sidebar-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
                            {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                        </button>
                        <div className="ai-avatar-glow">
                            <div className="brainet-logo-minimal">
                                <img src="/logo.png" alt="Brainet" className="brainet-header-logo" />
                            </div>
                            <div className="status-dot"></div>
                        </div>
                        <div className="ai-name-details">
                            <h3>Brainet AI Assistant</h3>
                            <div className="ai-badge-pro">CORE ENGINE V4.0</div>
                        </div>
                    </div>

                    <div className="header-actions-elite">
                        <button className="btn-exit-ai" onClick={() => navigate('/dashboard')}>
                            <ArrowLeft size={16} />
                            <span>Quitter</span>
                        </button>
                    </div>
                </header>

                <div className="messages-container">
                    {messages.length === 0 ? (
                        <div className="empty-chat-state">
                            <div className="ai-large-icon-wrapper">
                                <img src="/logo.png" alt="Brainet AI" className="brainet-large-logo" />
                            </div>
                            <h2>Comment puis-je vous aider ?</h2>
                            <div className="ai-suggestions">
                                <div className="suggestion-card" onClick={() => handleSuggestionClick("Explique-moi les bases de la neuroscience.")}>
                                    <strong>Neuroscience</strong>
                                    <span>Comprendre le cerveau</span>
                                </div>
                                <div className="suggestion-card" onClick={() => handleSuggestionClick("Aide-moi à organiser mon temps d'étude.")}>
                                    <strong>Organisation</strong>
                                    <span>Planifier mes études</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        messages.map((msg, index) => (
                            <div key={index} className={`message-row ${msg.role}`}>
                                <div className="message-bubble">
                                    {msg.role === 'assistant' && (
                                        <div className="ai-badge-label">
                                            <img src="/logo.png" alt="Brainet" className="notif-badge-logo" />
                                            <span>Brainet AI</span>
                                        </div>
                                    )}
                                    <div className="message-content">
                                        {formatMessage(msg.content)}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                    {loading && (
                        <div className="message-row ai">
                            <div className="message-bubble">
                                <div className="thinking-status">
                                    <span></span><span></span><span></span>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className="chat-input-area">
                    <div className="input-container-elite">
                        <textarea
                            ref={inputRef}
                            placeholder="Écrivez votre message..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            rows={1}
                        />
                        <button
                            className="btn-send-elite"
                            disabled={!input.trim() || loading}
                            onClick={() => handleSend()}
                        >
                            <Send size={20} />
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AIBrainetPage;
