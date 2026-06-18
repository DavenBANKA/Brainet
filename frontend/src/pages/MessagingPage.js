import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
    Search,
    Send,
    MoreVertical,
    Info,
    ChevronLeft,
    Check,
    CheckCheck,
    Shield,
    Mic,
    X,
    Download,
    Trash2,
    File as FileIcon,
    MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNavUnread } from '../context/NavUnreadContext';
import formatDistanceToNow from 'date-fns/formatDistanceToNow';
import AudioPlayer from '../components/AudioPlayer';
import { fr } from 'date-fns/locale/fr';
import BadgeIcon from '../components/BadgeIcon';
import LocationPicker from '../components/LocationPicker';
import ComposerToolbar from '../components/ComposerToolbar';
import { getAvatarUrl, getMediaUrl } from '../utils/imageUtils';
import { BrainetLoadCard } from '../components/RouteTransitionLoader';
import {
    MAX_VIDEO_DURATION_SEC,
    MAX_VIDEO_SIZE_BYTES,
    formatMaxVideoDurationLabel,
    formatMaxVideoSizeLabel,
    getVideoDurationFromFile
} from '../constants/uploadLimits';
import './MessagingPage.css';

/**
 * Compl�te les noms depuis les m�mes routes que le profil (uid ou id PK).
 * Utile si l�API messagerie renvoie encore � Membre � (mismatch id / RLS, etc.).
 */
async function enrichConversationsWithPeerNames(conversations) {
    const list = Array.isArray(conversations) ? conversations : [];
    return Promise.all(
        list.map(async (conv) => {
            const p = conv?.otherParticipant;
            if (!p?.id) return conv;

            const rawName = p.name && String(p.name).trim();
            const hasFirstName = p.first_name && String(p.first_name).trim();
            const isPlaceholder =
                !rawName ||
                rawName === 'Membre' ||
                rawName === 'Utilisateur Brainet' ||
                /^Brainet ID:/i.test(rawName);

            // Enrichir si nom placeholder OU si first_name manquant
            if (!isPlaceholder && hasFirstName) return conv;

            try {
                if (p.user_type === 'organization') {
                    const { data } = await axios.get(`/organization/${p.id}`);
                    if (data?.name) {
                        return {
                            ...conv,
                            otherParticipant: {
                                ...p,
                                name: data.name,
                                avatar_url: data.avatar_url || p.avatar_url
                            }
                        };
                    }
                } else {
                    // Essayer par uid d'abord, puis par id
                    let data = null;
                    try {
                        const res = await axios.get(`/students/${p.id}`);
                        data = res.data;
                    } catch {
                        // Si l'id ne marche pas, essayer avec uid si disponible
                        if (p.uid && p.uid !== p.id) {
                            try {
                                const res2 = await axios.get(`/students/${p.uid}`);
                                data = res2.data;
                            } catch { /* ignore */ }
                        }
                    }

                    if (data) {
                        const firstName = data.firstName || data.first_name || '';
                        const lastName = data.lastName || data.last_name || '';
                        const fullName =
                            (data.displayName && String(data.displayName).trim()) ||
                            [firstName, lastName].filter(Boolean).join(' ').trim() ||
                            (data.email && data.email.split('@')[0]) ||
                            rawName;

                        return {
                            ...conv,
                            otherParticipant: {
                                ...p,
                                name: fullName,
                                first_name: firstName,
                                last_name: lastName,
                                avatar_url: data.avatar_url || p.avatar_url
                            }
                        };
                    }
                }
            } catch {
                /* ignore */
            }
            return conv;
        })
    );
}

const MessagingPage = () => {
    const { user, role } = useAuth();
    const { t } = useLanguage();
    const { clearSection } = useNavUnread();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [conversations, setConversations] = useState([]);
    const [activeConv, setActiveConv] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [cmpPanel, setCmpPanel] = useState(null); // null | 'emoji' | 'attach'
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [showConvMenu, setShowConvMenu] = useState(false);
    const [convMenuAction, setConvMenuAction] = useState(null);
    const convMenuRef = useRef(null);
    const [deletingId, setDeletingId] = useState(null);
    const [pageNotice, setPageNotice] = useState(null);
    const pageNoticeTimerRef = useRef(null);
    const messagesEndRef = useRef(null);
    const recordingIntervalRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    const showPageNotice = (message, tone = 'error') => {
        if (pageNoticeTimerRef.current) clearTimeout(pageNoticeTimerRef.current);
        setPageNotice({ message, tone });
        pageNoticeTimerRef.current = setTimeout(() => setPageNotice(null), 4000);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (convMenuRef.current && !convMenuRef.current.contains(event.target)) {
                setShowConvMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const initHandledRef = useRef(false);

    // Effacer le badge messages dès l'entrée dans la messagerie
    useEffect(() => {
        clearSection('messages');
    }, [clearSection]);

    useEffect(() => {
        const initialize = async () => {
            if (!user?.id) return;

            // On ne veut le loading screen que pour le tout premier chargement
            if (conversations.length === 0) setLoading(true);

            try {
                // 1. R�cup�ration de la liste
                const res = await axios.get(`/messages/conversations/${user.id}`);
                const currentConvs = await enrichConversationsWithPeerNames(res.data);
                setConversations(currentConvs);

                // 2. V�rification s'il y a une demande d'ouverture automatique
                const targetId = searchParams.get('userId');
                const targetType = searchParams.get('userType') || 'student';

                if (targetId && targetId !== 'null' && targetId !== 'undefined' && targetId !== user.id && !initHandledRef.current) {
                    console.log('?? Auto-init messaging with:', targetId);

                    const initRes = await axios.post('/messages/conversations/init', {
                        userId1: user.id,
                        type1: role || 'student',
                        userId2: targetId,
                        type2: targetType
                    });

                    const conversationId = initRes.data.conversationId;
                    const refreshRes = await axios.get(`/messages/conversations/${user.id}`);
                    const updatedConvs = await enrichConversationsWithPeerNames(refreshRes.data);
                    setConversations(updatedConvs);

                    const targetConv = updatedConvs.find(c => String(c.id) === String(conversationId));
                    if (targetConv) {
                        console.log('?? Basculement vers la conversation:', targetConv.id);
                        setActiveConv(targetConv);
                        initHandledRef.current = true;
                        // Nettoyage URL
                        navigate('/dashboard/messages', { replace: true });
                    }
                }
            } catch (err) {
                console.error("? Erreur d'initialisation messagerie:", err);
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
            const enriched = await enrichConversationsWithPeerNames(res.data);
            setConversations(enriched);
            setActiveConv((prev) => {
                if (!prev) return null;
                const next = enriched.find((c) => String(c.id) === String(prev.id));
                return next || prev;
            });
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
        if (type === 'text') {
            if (!finalContent.trim() && !content) return;
        } else if (!String(finalContent || '').trim()) {
            return;
        }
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

    const handleFileUpload = async (fileOrEvent, mediaType = 'document') => {
        // Accepte soit un File directement (depuis ComposerToolbar), soit un event input
        const file = fileOrEvent instanceof File ? fileOrEvent : fileOrEvent?.target?.files?.[0];
        if (!file || !activeConv) return;

        const resetInput = () => {
            if (!(fileOrEvent instanceof File) && fileOrEvent?.target) fileOrEvent.target.value = '';
        };

        if (file.type.startsWith('video/')) {
            if (file.size > MAX_VIDEO_SIZE_BYTES) {
                showPageNotice(`Vidéo trop volumineuse (max. ${formatMaxVideoSizeLabel()}).`, 'error');
                resetInput();
                return;
            }
            try {
                const d = await getVideoDurationFromFile(file);
                if (d > MAX_VIDEO_DURATION_SEC) {
                    showPageNotice(`Vidéo trop longue (max. ${formatMaxVideoDurationLabel()}).`, 'error');
                    resetInput();
                    return;
                }
            } catch {
                showPageNotice('Impossible de lire la durée de cette vidéo. Essayez le format MP4.', 'error');
                resetInput();
                return;
            }
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
            setSending(true);
            const uploadRes = await axios.post('/upload/media', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            });
            const { url, type, filename } = uploadRes.data;

            await handleSendMessage(null, type, url);
        } catch (error) {
            console.error('File upload error:', error);
        } finally {
            setSending(false);
        }
    };

    const handleLocationSelect = async (location) => {
        if (!activeConv) return;
        
        try {
            setSending(true);
            
            // Envoyer la localisation comme message sp�cial
            const locationText = `?? ${location.address}\n${location.latitude}, ${location.longitude}`;
            await handleSendMessage(null, 'location', locationText);
            
            setSelectedLocation(null);
        } catch (error) {
            console.error('Location send error:', error);
        } finally {
            setSending(false);
        }
    };

    const startRecording = async () => {
        if (isRecording) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            // Essayer d'utiliser un codec compatible
            let options = { mimeType: 'audio/webm;codecs=opus' };
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                console.log('?? audio/webm;codecs=opus non support�, essai audio/webm');
                options = { mimeType: 'audio/webm' };
                if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                    console.log('?? audio/webm non support�, utilisation du format par d�faut');
                    options = {};
                }
            }
            
            const mediaRecorder = new MediaRecorder(stream, options);
            console.log('?? MediaRecorder cr�� avec:', mediaRecorder.mimeType);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];
            
            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                console.log('?? Enregistrement arr�t�, chunks:', audioChunksRef.current.length);
                console.log('?? Type MIME utilis�:', mediaRecorder.mimeType);
                
                // Arr�ter le stream
                stream.getTracks().forEach(track => track.stop());
                
                // R�initialiser le compteur
                setRecordingTime(0);
                if (recordingIntervalRef.current) {
                    clearInterval(recordingIntervalRef.current);
                    recordingIntervalRef.current = null;
                }
                
                // Upload seulement si on a des donn�es
                if (audioChunksRef.current.length > 0) {
                    // Utiliser le type MIME du MediaRecorder
                    const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
                    console.log('?? Blob cr��, taille:', audioBlob.size, 'type:', audioBlob.type);
                    await uploadAudio(audioBlob);
                } else {
                    console.log('?? Pas de donn�es audio � uploader');
                }
                
                // Nettoyer
                audioChunksRef.current = [];
            };

            // D�marrer avec un timeslice de 100ms pour collecter les donn�es r�guli�rement
            mediaRecorder.start(100);
            setIsRecording(true);
            setRecordingTime(0);
            
            console.log('?? Enregistrement d�marr�');
            
            // D�marrer le compteur
            recordingIntervalRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } catch (error) {
            console.error('Erreur enregistrement audio:', error);
            showPageNotice('Impossible d�acc�der au microphone. V�rifiez les permissions.', 'error');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
                recordingIntervalRef.current = null;
            }
        }
    };

    const cancelRecording = () => {
        console.log('? Annulation de l\'enregistrement');
        if (mediaRecorderRef.current && isRecording) {
            // Vider les chunks avant de stopper pour ne pas uploader
            audioChunksRef.current = [];
            
            // Arr�ter l'enregistrement
            if (mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.stop();
            }
            setIsRecording(false);
            setRecordingTime(0);
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
                recordingIntervalRef.current = null;
            }
        }
    };

    const uploadAudio = async (blob) => {
        if (!activeConv) return;

        const formData = new FormData();
        formData.append('file', blob, `audio_${Date.now()}.webm`);

        try {
            setSending(true);
            console.log('?? Upload audio, taille:', blob.size);
            const uploadRes = await axios.post('/upload/audio', formData);
            console.log('? Upload r�ussi:', uploadRes.data);
            const { url } = uploadRes.data;
            console.log('?? URL audio:', url);

            await handleSendMessage(null, 'audio', url);
        } catch (error) {
            console.error('Audio upload error:', error);
            showPageNotice('Erreur lors de l�envoi du vocal.', 'error');
        } finally {
            setSending(false);
        }
    };

    const getDisplayName = (participant) => {
        if (!participant) return '?';
        // Pr�nom + Nom en priorit� (champs directs)
        const fromParts = [participant.first_name, participant.last_name].filter(Boolean).join(' ').trim();
        if (fromParts) return fromParts;
        // Nom complet d�j� calcul� par le backend
        const n = participant.name?.trim();
        if (n && n !== 'Utilisateur Brainet' && n !== 'Membre' && n !== '?') return n;
        // displayName
        const dn = participant.displayName?.trim();
        if (dn && dn !== 'Utilisateur Brainet' && dn !== 'Membre') return dn;
        // Email local part
        if (participant.email) return String(participant.email).split('@')[0];
        // Dernier recours : nom brut m�me si placeholder
        if (n) return n;
        return '?';
    };

    const getAvatarLetter = (participant) => {
        const displayName = getDisplayName(participant);
        return displayName[0]?.toUpperCase() || 'M';
    };

    const filteredConversations = (conversations || []).filter(conv => {
        const name = getDisplayName(conv.otherParticipant).toLowerCase();
        const search = searchTerm.toLowerCase();
        const lastMsg = conv.lastMessage?.content?.toLowerCase() || '';
        return name.includes(search) || lastMsg.includes(search);
    });

    const clearSearch = () => setSearchTerm('');

    const getConversationPreview = (conv) => {
        const lm = conv?.lastMessage;
        if (!lm) return 'Nouvelle conversation';
        const mt = lm.media_type || lm.mediaType;
        const c = lm.content || '';
        if (mt === 'audio' || (!mt && /\.webm($|\?)/i.test(c))) return 'Message vocal';
        if (mt === 'image') return 'Photo';
        if (mt === 'video') return 'Vid�o';
        if (mt === 'document') return 'Document';
        if (mt === 'location') return 'Position';
        if (c.length > 80) return `${c.slice(0, 77)}�`;
        return c || 'Message';
    };

    const handleMicOrSendClick = (e) => {
        e.preventDefault();
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    const handleDeleteMessage = async (messageId) => {
        try {
            setDeletingId(messageId);
            await axios.delete(`/messages/message/${messageId}`, {
                params: { userId: user.id }
            });
            setMessages((prev) => prev.filter((m) => m.id !== messageId));
            fetchConversations();
        } catch (error) {
            const msg = error.response?.data?.error || error.message || 'Suppression impossible';
            showPageNotice(msg, 'error');
        } finally {
            setDeletingId(null);
        }
    };

    const handleBlockConversation = async () => {
        if (!activeConv) return;
        try {
            await axios.post(`/messages/conversations/${activeConv.id}/block`, { userId: user.id });
            setConversations(prev => prev.map(c =>
                c.id === activeConv.id ? { ...c, blockedByMe: true } : c
            ));
            setActiveConv(prev => ({ ...prev, blockedByMe: true }));
            showPageNotice('Contact bloqu�. Vous ne pouvez plus �changer de messages.', 'success');
        } catch (error) {
            showPageNotice(error.response?.data?.error || 'Erreur lors du blocage', 'error');
        }
        setShowConvMenu(false);
    };

    const handleUnblockConversation = async () => {
        if (!activeConv) return;
        try {
            await axios.post(`/messages/conversations/${activeConv.id}/unblock`, { userId: user.id });
            setConversations(prev => prev.map(c =>
                c.id === activeConv.id ? { ...c, blockedByMe: false } : c
            ));
            setActiveConv(prev => ({ ...prev, blockedByMe: false }));
            showPageNotice('Contact d�bloqu�.', 'success');
        } catch (error) {
            showPageNotice(error.response?.data?.error || 'Erreur lors du d�blocage', 'error');
        }
        setShowConvMenu(false);
    };

    const handleDeleteConversation = async (alsoBlock = false) => {
        if (!activeConv) return;
        try {
            if (alsoBlock) {
                await axios.post(`/messages/conversations/${activeConv.id}/block`, { userId: user.id });
            }
            await axios.delete(`/messages/conversations/${activeConv.id}`, {
                params: { userId: user.id }
            });
            setConversations(prev => prev.filter(c => c.id !== activeConv.id));
            setActiveConv(null);
            showPageNotice(alsoBlock ? 'Conversation supprimee et contact bloque.' : 'Conversation supprimee.', 'success');
        } catch (error) {
            showPageNotice(error.response?.data?.error || 'Erreur lors de la suppression', 'error');
        }
        setShowConvMenu(false);
    };

    if (loading) {
        return (
            <div className="brainet-page-loading-shell messaging-loading-pro">
                <BrainetLoadCard message="Chargement des conversations" title="Messenger" />
            </div>
        );
    }

    // Bottom sheet conv menu (style SocialFeed)
    const convMenuSheet = showConvMenu && activeConv ? createPortal(
        <>
            <div
                className="post-menu-backdrop post-menu-backdrop--sheet"
                role="presentation"
                aria-hidden
                onClick={() => setShowConvMenu(false)}
            />
            <div
                className="post-sheet post-sheet--ig"
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="post-sheet__handle" aria-hidden />
                <div className="post-dropdown post-dropdown--ig post-dropdown--sheet" role="menu">
                    {activeConv.blockedByMe ? (
                        <button className="dropdown-item" role="menuitem" onClick={handleUnblockConversation}>
                            <span style={{ fontSize: '1.1rem' }}>??</span>
                            Debloquer le contact
                        </button>
                    ) : (
                        <button className="dropdown-item danger" role="menuitem" onClick={handleBlockConversation}>
                            <span style={{ fontSize: '1.1rem' }}>??</span>
                            Bloquer le contact
                        </button>
                    )}
                    <button className="dropdown-item danger" role="menuitem" onClick={() => handleDeleteConversation(false)}>
                        <span style={{ fontSize: '1.1rem' }}>???</span>
                        Supprimer la conversation
                    </button>
                    <button className="dropdown-item danger" role="menuitem" onClick={() => handleDeleteConversation(true)}>
                        <span style={{ fontSize: '1.1rem' }}>?</span>
                        Bloquer et supprimer
                    </button>
                </div>
            </div>
        </>,
        document.body
    ) : null;

    return (
        <div className="messaging-page">
            {convMenuSheet}
            {pageNotice && (
                <div className={`messaging-page-notice messaging-page-notice--${pageNotice.tone}`} role="status">
                    {pageNotice.message}
                </div>
            )}
            <div className="messaging-container">
                {/* SIDEBAR */}
                <aside className={`messaging-sidebar ${activeConv ? 'hidden-mobile' : ''}`}>
                    <div className="sidebar-header">
                        <button
                            type="button"
                            className="messenger-back-dashboard"
                            onClick={() => navigate('/dashboard')}
                            aria-label="Retour au tableau de bord"
                            title="Retour"
                        >
                            <ChevronLeft size={22} strokeWidth={2.25} />
                        </button>
                        <div className="sidebar-header-title">
                            <h1>{t('msg_title')}</h1>
                            <span className="sidebar-header-sub">{t('msg_subtitle')}</span>
                        </div>
                    </div>

                    <div className="search-box">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            placeholder={t("msg_search")}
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
                                            <img src={getAvatarUrl(conv.otherParticipant.avatar_url) || undefined} alt="" />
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
                                                {getConversationPreview(conv)}
                                            </p>
                                            {conv.unread_count > 0 && <span className="unread-badge">{conv.unread_count}</span>}
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="empty-convs">
                                <Shield size={32} />
                                <p>{t('msg_no_convs')}</p>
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
                                            <img src={getAvatarUrl(activeConv.otherParticipant.avatar_url) || undefined} alt="" />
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
                                        <span className="chat-user-subtitle">{t('msg_online')}</span>
                                    </div>
                                </div>
                                <div className="header-right" ref={convMenuRef} style={{ position: 'relative' }}>
                                    <button
                                        type="button"
                                        className="header-icon-btn"
                                        aria-label="Options"
                                        title="Options"
                                        onClick={() => setShowConvMenu(v => !v)}
                                    >
                                        <MoreVertical size={20} />
                                    </button>
                                </div>                            </header>

                            <div className="messages-container">
                                {messages.map((msg, idx) => {
                                    // Debug log to check IDs
                                    // console.log('Msg check:', msg.sender_id, user.id, user.uid);

                                    const isOwn = String(msg.sender_id) === String(user.id) ||
                                        (user.uid && String(msg.sender_id) === String(user.uid));

                                    return (
                                        <div key={msg.id} className={`message-row ${isOwn ? 'own' : 'other'}`}>
                                            {/* Avatar � gauche pour les messages re�us */}
                                            {!isOwn && (
                                                <div className="message-avatar">
                                                    {activeConv.otherParticipant.avatar_url ? (
                                                        <img src={getAvatarUrl(activeConv.otherParticipant.avatar_url) || undefined} alt="" />
                                                    ) : (
                                                        <div className="message-avatar-placeholder">{getAvatarLetter(activeConv.otherParticipant)}</div>
                                                    )}
                                                </div>
                                            )}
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
                                                <div className={`message-bubble ${isOwn ? 'message-bubble-own' : ''}`}>
                                                    {isOwn && (
                                                        <button
                                                            type="button"
                                                            className="message-delete-btn"
                                                            title="Supprimer le message"
                                                            aria-label="Supprimer le message"
                                                            disabled={deletingId === msg.id}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteMessage(msg.id);
                                                            }}
                                                        >
                                                            <Trash2 size={15} strokeWidth={2} />
                                                        </button>
                                                    )}
                                                    {msg.media_type === 'image' ? (
                                                        <div className="message-image">
                                                            <img src={getMediaUrl(msg.content)} alt="Envoi" />
                                                        </div>
                                                    ) : msg.media_type === 'video' ? (
                                                        <div className="message-video">
                                                            <video controls src={getMediaUrl(msg.content)} />
                                                        </div>
                                                    ) : msg.media_type === 'document' ? (
                                                        <a href={getMediaUrl(msg.content)} target="_blank" rel="noopener noreferrer" className="message-file">
                                                            <FileIcon size={24} />
                                                            <span>Document</span>
                                                            <Download size={18} />
                                                        </a>
                                                    ) : msg.media_type === 'audio' ? (
                                                        <AudioPlayer 
                                                            src={msg.content}
                                                            isSent={String(msg.sender_id) === String(user?.id) || String(msg.sender_id) === String(user?.uid)}
                                                        />
                                                    ) : msg.media_type === 'location' ? (
                                                        <div className="message-location">
                                                            <MapPin size={20} />
                                                            <div className="location-text">
                                                                {msg.content.split('\n').map((line, i) => (
                                                                    <div key={i}>{line}</div>
                                                                ))}
                                                            </div>
                                                        </div>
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

                            <footer className="chat-footer sg-chat-footer-composer">
                                {activeConv.blockedByMe ? (
                                    <div className="conv-blocked-banner">
                                        <span>?? Vous avez bloque ce contact.</span>
                                        <button className="conv-unblock-btn" onClick={handleUnblockConversation}>Debloquer</button>
                                    </div>
                                ) : (
                                <>
                                    <ComposerToolbar.Panel
                                        panel={cmpPanel}
                                        onClose={() => setCmpPanel(null)}
                                        onEmoji={(emoji) => setNewMessage((prev) => prev + emoji)}
                                        onFileSelect={(file, type) => handleFileUpload(file, type)}
                                        onLocation={handleLocationSelect}
                                    />
                                    <div className="modern-input-wrapper">
                                        <ComposerToolbar.Buttons
                                            panel={cmpPanel}
                                            onToggle={setCmpPanel}
                                            disabled={sending || isRecording}
                                        />

                                        {/* Input Form */}
                                        <form className="modern-input-form" onSubmit={handleSendMessage}>
                                            {isRecording ? (
                                                <div className="recording-interface">
                                                    <button 
                                                        type="button"
                                                        className="cancel-recording-btn"
                                                        onClick={cancelRecording}
                                                        aria-label="Annuler le vocal"
                                                        title="Supprimer"
                                                    >
                                                        <X size={20} />
                                                    </button>
                                                    <div className="recording-indicator">
                                                        <div className="recording-dot" aria-hidden />
                                                        <span className="recording-time">
                                                            {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                                                        </span>
                                                    </div>
                                                    <span className="recording-text">Enregistrement… appuyez sur <strong>Envoyer</strong> pour terminer</span>
                                                </div>
                                            ) : (
                                                <input
                                                    type="text"
                                                    placeholder="Ecrivez votre message..."
                                                    value={newMessage}
                                                    onChange={(e) => setNewMessage(e.target.value)}
                                                />
                                            )}
                                        </form>

                                        {/* Right Actions */}
                                        <div className="input-right-actions">
                                            {!newMessage.trim() && !sending ? (
                                                <button 
                                                    className={`audio-btn ${isRecording ? 'recording send-mode' : ''}`}
                                                    type="button"
                                                    onClick={handleMicOrSendClick}
                                                    title={isRecording ? 'Envoyer le message vocal' : 'Enregistrer un message vocal'}
                                                    aria-label={isRecording ? 'Envoyer le vocal' : 'Démarrer l\'enregistrement vocal'}
                                                >
                                                    {isRecording ? <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} /> : <Mic size={22} />}
                                                </button>
                                            ) : (
                                                <button 
                                                    className="send-btn-modern"
                                                    onClick={handleSendMessage}
                                                    disabled={!newMessage.trim() || sending}
                                                    type="button"
                                                >
                                                <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                            </button>
                                        )}
                                    </div>
                                    </div>
                                </>
                                )}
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


