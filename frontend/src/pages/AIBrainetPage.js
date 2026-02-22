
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
    ArrowLeft,
    X as CloseIcon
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
    const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (!user?.id) return;
        const savedHistory = JSON.parse(localStorage.getItem(`brainet_ai_history_${user.id}`) || '[]');
        setChatHistory(savedHistory);
        if (savedHistory.length > 0) {
            handleSelectChat(savedHistory[0]);
        }
    }, [user?.id]);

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
        if (window.innerWidth <= 768) {
            setIsSidebarOpen(false);
        }
    };

    const saveChatToHistory = (newMessages) => {
        if (!user?.id) return;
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
        if (!user?.id) return;
        e.stopPropagation();
        const history = chatHistory.filter(h => h.id !== id);
        localStorage.setItem(`brainet_ai_history_${user.id}`, JSON.stringify(history));
        setChatHistory(history);
        if (activeChatId === id) {
            handleNewChat();
        }
    };

    const formatMessage = (content) => {
        if (!content) return null;
        const lines = content.split('\n');
        const elements = [];
        let currentList = [];
        let listType = null;
        let inCodeBlock = false;
        let codeBlockContent = [];
        let currentTableRows = [];

        const flushList = (index) => {
            if (currentList.length > 0) {
                const ListTag = listType === 'ol' ? 'ol' : 'ul';
                elements.push(
                    <ListTag key={`list-${index}`} className="ai-list-refined">
                        {currentList.map((item, idx) => (
                            <li key={idx}>{parseLine(item)}</li>
                        ))}
                    </ListTag>
                );
                currentList = [];
                listType = null;
            }
        };

        const flushTable = (index) => {
            if (currentTableRows.length > 0) {
                const dataRows = currentTableRows.filter(row => !row.trim().match(/^\|?\s*[:\-|\s]+\s*\|?$/));
                if (dataRows.length > 0) {
                    const parseRow = (row) => {
                        const cells = row.split('|');
                        if (row.trim().startsWith('|')) cells.shift();
                        if (row.trim().endsWith('|')) cells.pop();
                        return cells.map(c => c.trim());
                    };

                    elements.push(
                        <div className="table-container-elite" key={`table-${index}`}>
                            <table>
                                <thead>
                                    <tr>
                                        {parseRow(dataRows[0]).map((cell, idx) => (
                                            <th key={idx}>{parseLine(cell)}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {dataRows.slice(1).map((row, rIdx) => (
                                        <tr key={rIdx}>
                                            {parseRow(row).map((cell, cIdx) => (
                                                <td key={cIdx}>{parseLine(cell)}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                }
                currentTableRows = [];
            }
        };

        lines.forEach((line, i) => {
            const trimmedLine = line.trim();

            // 1. Code Blocks
            if (trimmedLine.startsWith('```')) {
                if (inCodeBlock) {
                    elements.push(
                        <div className="code-block-wrapper" key={`code-${i}`}>
                            <pre><code>{codeBlockContent.join('\n')}</code></pre>
                        </div>
                    );
                    codeBlockContent = [];
                    inCodeBlock = false;
                } else {
                    flushList(i); flushTable(i);
                    inCodeBlock = true;
                }
                return;
            }
            if (inCodeBlock) { codeBlockContent.push(line); return; }

            // 2. Horizontal Rules
            if (trimmedLine.match(/^([-*_])\1{2,}$/)) {
                flushList(i); flushTable(i);
                elements.push(<hr key={`hr-${i}`} className="ai-hr" />);
                return;
            }

            // 3. Blockquotes
            if (trimmedLine.startsWith('>')) {
                flushList(i); flushTable(i);
                elements.push(<blockquote key={`bq-${i}`} className="ai-blockquote">{parseLine(trimmedLine.substring(1).trim())}</blockquote>);
                return;
            }

            // 4. Tables
            const isTableRow = trimmedLine.includes('|') && (trimmedLine.startsWith('|') || trimmedLine.match(/.*|.*/));
            if (isTableRow) {
                flushList(i);
                currentTableRows.push(line);
                return;
            } else {
                flushTable(i);
            }

            // 5. Headers
            const headerMatch = trimmedLine.match(/^(#{1,6})\s+(.*)/);
            if (headerMatch) {
                flushList(i);
                const level = headerMatch[1].length;
                const text = headerMatch[2];
                const HeaderTag = `h${level}`;
                elements.push(<HeaderTag key={i} className={`ai-h${level}`}>{parseLine(text)}</HeaderTag>);
                return;
            }

            // 6. Lists
            const bulletMatch = trimmedLine.match(/^[-*•]\s+(.*)/);
            const numberMatch = trimmedLine.match(/^\d+\.\s+(.*)/);
            if (bulletMatch || numberMatch) {
                const newType = numberMatch ? 'ol' : 'ul';
                const text = bulletMatch ? bulletMatch[1] : numberMatch[1];
                if (listType && listType !== newType) flushList(i);
                listType = newType;
                currentList.push(text);
                return;
            }
            flushList(i);

            if (trimmedLine === '') {
                elements.push(<div key={`br-${i}`} className="ai-spacer" />);
                return;
            }

            // 7. Paragraphs
            elements.push(<p key={i}>{parseLine(line)}</p>);
        });

        flushList('final-l'); flushTable('final-t');
        return elements;
    };

    const parseLine = (text) => {
        if (!text) return '';
        let result = [text];

        // 1. Bold **text**
        result = flatMapParts(result, /(\*\*.*?\*\*)/g, (part) => (
            <strong key={Math.random()}>{part.substring(2, part.length - 2)}</strong>
        ));

        // 2. Italics *text* or _text_
        result = flatMapParts(result, /(\*.*?\*|_.*?_)/g, (part) => (
            <em key={Math.random()}>{part.substring(1, part.length - 1)}</em>
        ));

        // 3. Inline Code `text`
        result = flatMapParts(result, /(`.*?`)/g, (part) => (
            <code key={Math.random()} className="ai-inline-code">{part.substring(1, part.length - 1)}</code>
        ));

        return result;
    };

    const flatMapParts = (arr, regex, componentFn) => {
        const newArr = [];
        arr.forEach(item => {
            if (typeof item === 'string') {
                const parts = item.split(regex);
                parts.forEach(part => {
                    if (part.match(regex)) {
                        newArr.push(componentFn(part));
                    } else if (part) {
                        newArr.push(part);
                    }
                });
            } else {
                newArr.push(item);
            }
        });
        return newArr;
    };

    return (
        <div
            className={`ai-brainet-layout ${!isSidebarOpen ? 'sidebar-closed' : ''} ${isSidebarOpen ? 'mobile-sidebar-active' : ''}`}
            onClick={() => {
                if (window.innerWidth <= 768 && isSidebarOpen) setIsSidebarOpen(false);
            }}
        >
            <aside className={`ai-history-sidebar ${!isSidebarOpen ? 'collapsed' : ''} ${isSidebarOpen ? 'mobile-open' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-title-group">
                        <img src="/logo.png" alt="Brainet" className="brainet-mini-logo" />
                        <h2>Historique</h2>
                    </div>
                    <div className="sidebar-header-actions">
                        <button className="btn-new-chat" onClick={handleNewChat}>
                            <Plus size={20} />
                        </button>
                        <button className="btn-close-sidebar-mobile" onClick={() => setIsSidebarOpen(false)}>
                            <CloseIcon size={20} />
                        </button>
                    </div>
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
                                    src={user.avatar_url.startsWith('http') ? user.avatar_url : `${process.env.REACT_APP_API_ORIGIN || 'http://localhost:5000'}${user.avatar_url}`}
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
                            <img src="/logo.png" alt="Brainet" className="brainet-header-logo" />
                            <div className="status-dot"></div>
                        </div>
                        <div className="ai-name-details">
                            <h3>Brainet AI Assistant</h3>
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
