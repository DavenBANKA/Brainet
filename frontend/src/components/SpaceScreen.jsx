import React, { useState, useEffect, useRef } from 'react';
import { 
    X, 
    ChevronLeft, 
    Send, 
    Heart, 
    ThumbsUp, 
    Smile, 
    Flame,
    Users,
    MoreVertical,
    Hand,
    Mic,
    MicOff
} from 'lucide-react';
import { Room, RoomEvent } from 'livekit-client';
import axios from 'axios';
import { getAvatarUrl } from '../utils/imageUtils';
import { useAuth } from '../context/AuthContext';
import SpaceParticipantsSheet from './SpaceParticipantsSheet';
import '../pages/SpacesPage.css';

const SpaceScreen = ({ space, initialToken, onClose }) => {
    const { user } = useAuth();
    const [room, setRoom] = useState(null);
    const [token, setToken] = useState(initialToken);
    const [loading, setLoading] = useState(!initialToken);
    const [isMuted, setIsMuted] = useState(false);
    const [participants, setParticipants] = useState([]);
    
    const [commentText, setCommentText] = useState('');
    const [liveComments, setLiveComments] = useState([
        { id: 1, author: { name: 'Brainet IA', avatar_url: null }, content: 'Bienvenue dans le Space !' }
    ]);
    const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
    const [isHandRaised, setIsHandRaised] = useState(false);
    const commentsEndRef = useRef(null);
    
    const extra = typeof space.extra === 'string' ? JSON.parse(space.extra) : space.extra;
    const author = space.author || {};
    const authorName = author.first_name ? `${author.first_name} ${author.last_name || ''}`.trim() : (author.name || 'Membre');
    const isHost = String(user?.id) === String(space.author_id);

    // Initialisation du Space (LiveKit)
    useEffect(() => {
        let currentRoom = null;

        const initSpace = async () => {
            try {
                let currentToken = token;
                
                // Si on n'a pas de token (ex: on rejoint un space existant), on en demande un
                if (!currentToken) {
                    const res = await axios.post(`/api/spaces/join/${space.id}`);
                    currentToken = res.data.token;
                    setToken(currentToken);
                }

                const r = new Room({
                    adaptiveStream: true,
                    dynacast: true,
                });

                currentRoom = r;
                setRoom(r);

                // Événements de participants
                const updateParticipants = () => {
                    const all = Array.from(r.participants.values()).map(p => ({
                        identity: p.identity,
                        name: p.name || p.identity,
                        metadata: p.metadata ? JSON.parse(p.metadata) : { role: 'listener' },
                        isSpeaking: p.isSpeaking
                    }));
                    
                    // Ajouter soi-même
                    all.push({
                        identity: r.localParticipant.identity,
                        name: r.localParticipant.name || 'Moi',
                        metadata: r.localParticipant.metadata ? JSON.parse(r.localParticipant.metadata) : { role: isHost ? 'host' : 'listener' },
                        isSpeaking: r.localParticipant.isSpeaking
                    });

                    setParticipants(all);
                };

                r.on(RoomEvent.ParticipantConnected, updateParticipants);
                r.on(RoomEvent.ParticipantDisconnected, updateParticipants);
                r.on(RoomEvent.MetadataChanged, updateParticipants);
                r.on(RoomEvent.IsSpeakingChanged, updateParticipants);

                // Événements de données (Chat / Réactions)
                r.on(RoomEvent.DataReceived, (payload, participant) => {
                    const decoder = new TextDecoder();
                    const str = decoder.decode(payload);
                    try {
                        const data = JSON.parse(str);
                        if (data.type === 'chat') {
                            setLiveComments(prev => [...prev, {
                                id: Date.now(),
                                author: {
                                    name: participant?.name || participant?.identity || 'Inconnu',
                                    avatar_url: data.avatar
                                },
                                content: data.text
                            }]);
                        }
                    } catch (e) {}
                });

                // Connexion au serveur LiveKit
                const livekitUrl = process.env.REACT_APP_LIVEKIT_URL || 'wss://livekit.lebrainet.com';
                await r.connect(livekitUrl, currentToken);
                
                // Si hôte ou speaker, activer le micro
                if (isHost) {
                    await r.localParticipant.setMicrophoneEnabled(true);
                }

                updateParticipants();
                setLoading(false);
            } catch (error) {
                console.error('Erreur connexion Space:', error);
                alert('Impossible de rejoindre le Space.');
                onClose();
            }
        };

        initSpace();

        return () => {
            if (currentRoom) {
                currentRoom.disconnect();
            }
        };
    }, [space.id, token, isHost]);

    // Auto-scroll comments
    useEffect(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [liveComments]);

    const handleSendComment = async (e) => {
        if (e) e.preventDefault();
        if (!commentText.trim() || !room) return;

        const data = { 
            type: 'chat', 
            text: commentText.trim(), 
            avatar: user?.avatar_url 
        };
        
        const encoder = new TextEncoder();
        const payload = encoder.encode(JSON.stringify(data));
        
        try {
            await room.localParticipant.publishData(payload, { reliable: true });
            
            const newComment = {
                id: Date.now(),
                author: {
                    name: user?.first_name || 'Moi',
                    avatar_url: user?.avatar_url
                },
                content: commentText
            };

            setLiveComments([...liveComments, newComment]);
            setCommentText('');
        } catch (err) {
            console.error('Erreur envoi message:', err);
        }
    };

    const toggleMic = async () => {
        if (!room) return;
        const enabled = !room.localParticipant.isMicrophoneEnabled;
        await room.localParticipant.setMicrophoneEnabled(enabled);
        setIsMuted(!enabled);
    };

    const sendReaction = (emoji) => {
        console.log('Reaction sent:', emoji);
        // On pourrait aussi utiliser publishData pour les réactions
    };

    const toggleHandRaised = async () => {
        if (!room) return;
        const newStatus = !isHandRaised;
        setIsHandRaised(newStatus);
        
        // Informer le serveur de la demande de parole
        try {
            await axios.post(`/api/spaces/${space.id}/request-speech`, { isRequesting: newStatus });
        } catch (err) {
            console.error('Erreur demande parole:', err);
        }
    };

    const handlePromote = async (p) => {
        // Seul l'hôte peut promouvoir
        if (!isHost) return;
        try {
            await axios.patch(`/api/spaces/${space.id}/participants/${p.identity}/role`, { role: 'speaker' });
        } catch (err) {
            console.error('Erreur promotion:', err);
        }
    };

    const handleEndSpace = async () => {
        if (!window.confirm('Voulez-vous vraiment terminer ce Space ?')) return;
        try {
            await axios.post(`/api/spaces/end/${space.id}`);
            onClose();
        } catch (err) {
            console.error('Erreur fin de Space:', err);
        }
    };

    if (loading) {
        return (
            <div className="space-screen-pro loading-flex">
                <div className="premium-spinner" />
                <p>Connexion au Space...</p>
            </div>
        );
    }

    return (
        <div className="space-screen-pro fadeIn">
            {/* Header */}
            <div className="space-screen-header">
                <button className="mobile-back-btn-overlay" onClick={onClose}>
                    <ChevronLeft size={24} />
                </button>
                <div className="space-live-status">
                    <span className="pulse-dot-red" />
                    En Direct
                </div>
                <div className="space-header-right">
                    {isHost && (
                        <button className="end-space-btn-pro" onClick={handleEndSpace}>
                            Terminer
                        </button>
                    )}
                    <button className="mobile-back-btn-overlay" onClick={() => setIsParticipantsOpen(true)}>
                        <div className="participant-count-badge">
                            <Users size={20} />
                            <span>{participants.length}</span>
                        </div>
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="space-live-content">
                <div className="space-host-visual-area">
                    <img src="/images/voice.png" alt="Voice icon" className="space-vocal-vast-live" />
                    {participants.find(p => p.isSpeaking) && <div className="speaking-wave-ring" />}
                </div>
                
                <div className="space-live-info">
                    <h1 className="space-live-title">{extra.title}</h1>
                    <span className="space-author-pro">par {authorName}</span>
                </div>

                <div className="space-interactions-area">
                    <div className="live-comments-box">
                        {liveComments.map(comment => (
                            <div key={comment.id} className="live-comment-item">
                                <img 
                                    src={getAvatarUrl(comment.author.avatar_url) || '/images/default-avatar.png'} 
                                    className="live-comment-avatar" 
                                    alt="" 
                                />
                                <div className="live-comment-content">
                                    <strong>{comment.author.name}</strong>
                                    <p>{comment.content}</p>
                                </div>
                            </div>
                        ))}
                        <div ref={commentsEndRef} />
                    </div>
                </div>
            </div>

            {/* Footer / Interaction Bar */}
            <div className="space-live-footer">
                <div className="space-controls-row">
                    <button 
                        className={`mic-control-btn ${isMuted ? 'muted' : 'active'}`}
                        onClick={toggleMic}
                    >
                        {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                        <span>{isMuted ? 'Micro désactivé' : 'En direct'}</span>
                    </button>

                    <form className="live-input-wrapper-v2" onSubmit={handleSendComment}>
                        <input 
                            type="text" 
                            className="live-input-pro-v2" 
                            placeholder="Chat..." 
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                        />
                        <button type="submit" className="send-btn-v2">
                            <Send size={18} />
                        </button>
                    </form>
                </div>

                <div className="reaction-btns-row-v2">
                    <button 
                        className={`reaction-btn-pro-v2 ${isHandRaised ? 'active-hand' : ''}`} 
                        onClick={toggleHandRaised}
                    >
                        <Hand size={20} fill={isHandRaised ? "currentColor" : "none"} />
                    </button>
                    <button className="reaction-btn-pro-v2" onClick={() => sendReaction('❤️')}>
                        <Heart size={20} fill="#ff0000" color="#ff0000" />
                    </button>
                    <button className="reaction-btn-pro-v2" onClick={() => sendReaction('🔥')}>
                        <Flame size={20} fill="#ff9800" color="#ff9800" />
                    </button>
                </div>
            </div>

            {/* Participants Sheet */}
            <SpaceParticipantsSheet 
                isOpen={isParticipantsOpen}
                onClose={() => setIsParticipantsOpen(false)}
                participants={participants}
                isHost={isHost}
                onPromote={handlePromote}
            />
        </div>
    );
};

export default SpaceScreen;
