import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { X, Users, Send, Heart, Share2, MoreVertical } from 'lucide-react';
import { Room, RoomEvent, VideoPresets } from 'livekit-client';
import { getAvatarUrl } from '../utils/imageUtils';
import './LivePage.css';

const LivePage = () => {
    const { user } = useAuth();
    const { postId } = useParams();
    const navigate = useNavigate();
    
    const [room, setRoom] = useState(null);
    const [liveData, setLiveData] = useState(null);
    const [isAuthor, setIsOwnLive] = useState(false);
    const [participants, setParticipants] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Chat & Reactions
    const [messages, setMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [tapEffects, setTapEffects] = useState([]); // Pour les coeurs qui montent
    const [totalLikes, setTotalLikes] = useState(0);

    const videoContainerRef = useRef(null);
    const localVideoRef = useRef(null);
    const wakeLockRef = useRef(null);
    const chatEndRef = useRef(null);
    const localStreamRef = useRef(null);

    const stopLocalStream = () => {
        const stream = localStreamRef.current;
        localStreamRef.current = null;
        if (stream) stream.getTracks().forEach(track => track.stop());
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
    };

    // Prévenir la mise en veille
    useEffect(() => {
        const requestWakeLock = async () => {
            try { if ('wakeLock' in navigator) wakeLockRef.current = await navigator.wakeLock.request('screen'); } catch (err) {}
        };
        requestWakeLock();
        return () => wakeLockRef.current?.release();
    }, []);

    useEffect(() => {
        let currentRoom = null;
        let cancelled = false;
        const initLive = async () => {
            try {
                setLoading(true);
                const { data: post } = await axios.get(`/social/posts/${postId}`);
                if (!post) throw new Error('Live non trouvé');
                setLiveData(post);

                const extra = typeof post.extra === 'string' ? JSON.parse(post.extra) : post.extra;
                const roomName = extra?.roomName;
                if (!roomName) throw new Error('Configuration de salle manquante');

                const authorId = String(post.author_id);
                const ownLive = [user?.id, user?.uid]
                    .filter(Boolean)
                    .some(id => authorId === String(id));
                setIsOwnLive(ownLive);

                const { data } = await axios.post('/live/join', {
                    roomName,
                    participantName: user?.displayName || user?.name || `user-${Math.floor(Math.random() * 1000)}`,
                    isPublisher: ownLive
                });

                const r = new Room({
                    adaptiveStream: true,
                    dynacast: true,
                    videoCaptureDefaults: { resolution: VideoPresets.h720.resolution },
                });

                currentRoom = r;
                setRoom(r);

                r.on(RoomEvent.ParticipantConnected, () => setParticipants(r.numParticipants));
                r.on(RoomEvent.ParticipantDisconnected, () => setParticipants(r.numParticipants));
                
                // DATA MESSAGES (Chat & Likes)
                r.on(RoomEvent.DataReceived, (payload, participant) => {
                    const decoder = new TextDecoder();
                    const str = decoder.decode(payload);
                    try {
                        const data = JSON.parse(str);
                        if (data.type === 'chat') {
                            setMessages(prev => [...prev, {
                                sender: participant?.identity || 'Inconnu',
                                text: data.text,
                                avatar: data.avatar,
                                timestamp: new Date()
                            }]);
                        } else if (data.type === 'tap') {
                            triggerTapEffect();
                            setTotalLikes(prev => prev + 1);
                        }
                    } catch (e) {}
                });

                r.on(RoomEvent.TrackSubscribed, (track) => {
                    if (track.kind === 'video') {
                        const element = track.attach();
                        element.className = 'remote-video-element';
                        videoContainerRef.current?.appendChild(element);
                    } else if (track.kind === 'audio') {
                        track.attach();
                    }
                });

                const livekitUrl = process.env.REACT_APP_LIVEKIT_URL || 'wss://livekit.conseiluxlanguage.org';
                await r.connect(livekitUrl, data.token);
                if (cancelled) {
                    r.disconnect();
                    return;
                }
                setParticipants(r.numParticipants);

                if (ownLive) {
                    try {
                        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
                        if (cancelled) {
                            stream.getTracks().forEach(track => track.stop());
                            return;
                        }
                        localStreamRef.current = stream;
                        if (localVideoRef.current) {
                            localVideoRef.current.srcObject = stream;
                            localVideoRef.current.play().catch(e => console.error("Play error:", e));
                        }
                        
                        const videoTrack = stream.getVideoTracks()[0];
                        const audioTrack = stream.getAudioTracks()[0];
                        
                        if (videoTrack) await r.localParticipant.publishTrack(videoTrack);
                        if (audioTrack) await r.localParticipant.publishTrack(audioTrack);
                    } catch (e) {
                        console.error("Camera error:", e);
                        throw e;
                    }
                }
                setLoading(false);
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };
        initLive();
        return () => {
            cancelled = true;
            stopLocalStream();
            currentRoom?.disconnect();
        };
    }, [postId, user?.id, user?.uid]);

    const handleExit = async () => {
        stopLocalStream();
        room?.disconnect();
        if (isAuthor) {
            try {
                await axios.post(`/live/end/${postId}`);
            } catch (err) {
                console.error('Erreur fermeture live:', err);
            }
        }
        navigate('/dashboard');
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const triggerTapEffect = () => {
        const id = Date.now() + Math.random();
        const colors = ['#ff3b30', '#ff2d55', '#ff9500', '#ffcc00', '#5856d6', '#007aff'];
        const newTap = {
            id,
            left: Math.random() * 60 + 20, // entre 20% et 80%
            color: colors[Math.floor(Math.random() * colors.length)]
        };
        setTapEffects(prev => [...prev, newTap]);
        setTimeout(() => setTapEffects(prev => prev.filter(t => t.id !== id)), 2000);
    };

    const handleTap = async (e) => {
        // Ne pas déclencher si on clique sur un bouton ou l'input
        if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.live-tk-chat-area')) return;
        
        if (!room) return;
        triggerTapEffect();
        setTotalLikes(prev => prev + 1);
        
        const encoder = new TextEncoder();
        const payload = encoder.encode(JSON.stringify({ type: 'tap' }));
        room.localParticipant.publishData(payload, { reliable: false });
    };

    const sendChatMessage = async (e) => {
        e?.preventDefault();
        if (!chatInput.trim() || !room) return;
        
        const data = { 
            type: 'chat', 
            text: chatInput.trim(), 
            avatar: user?.avatar_url,
            sender: user?.first_name || user?.name || 'Moi'
        };
        
        const encoder = new TextEncoder();
        const payload = encoder.encode(JSON.stringify(data));
        
        try {
            await room.localParticipant.publishData(payload, { reliable: true });
            setMessages(prev => [...prev, { 
                sender: data.sender, 
                text: data.text, 
                avatar: data.avatar, 
                timestamp: new Date() 
            }]);
            setChatInput('');
        } catch (err) {
            console.error('Erreur envoi message:', err);
        }
    };

    if (loading) return (
        <div className="live-tiktok-loading">
            <div className="premium-spinner" />
            <span style={{ marginTop: '15px', fontWeight: '600', letterSpacing: '0.5px' }}>Connexion au direct...</span>
        </div>
    );
    if (error) return (
        <div className="live-tiktok-loading">
            <div style={{ textAlign: 'center', padding: '20px' }}>
                <X size={48} color="#ff2d55" style={{ marginBottom: '20px' }} />
                <p style={{ marginBottom: '20px', fontWeight: '600' }}>
                    {error === 'Permission denied' || error.includes('NotAllowedError') 
                        ? "Impossible d'accéder à la caméra ou au micro. Veuillez autoriser l'accès dans les paramètres de votre navigateur."
                        : `Oups ! ${error}`}
                </p>
                <button 
                    className="live-tk-follow" 
                    style={{ padding: '12px 30px', fontSize: '14px' }}
                    onClick={handleExit}
                >
                    Quitter
                </button>
            </div>
        </div>
    );

    return (
        <div className="live-tiktok-container" onClick={handleTap}>
            {/* ── Vidéo Background ── */}
            <div className="live-tiktok-video-wrap" ref={videoContainerRef}>
                <video 
                    ref={localVideoRef} 
                    className="local-video-element" 
                    autoPlay 
                    playsInline 
                    muted 
                    style={{ 
                        opacity: isAuthor ? 1 : 0,
                        transform: 'scaleX(-1)',
                        position: 'absolute',
                        inset: 0
                    }} 
                />
                {!isAuthor && participants <= 1 && (
                    <div className="live-waiting-overlay">
                        <div>
                            <div className="premium-spinner" style={{ margin: '0 auto 20px' }} />
                            En attente du diffuseur...
                        </div>
                    </div>
                )}
            </div>

            {/* ── Header TikTok Elite ── */}
            <div className="live-tiktok-header">
                <div className="live-tk-author-box">
                    <img src={getAvatarUrl(liveData?.author?.avatar_url)} alt="" className="live-tk-av" />
                    <div className="live-tk-meta">
                        <span className="live-tk-name">{liveData?.author?.displayName || liveData?.author?.name}</span>
                        <span className="live-tk-likes">{totalLikes.toLocaleString()} j'aime</span>
                    </div>
                    {!isAuthor && <button className="live-tk-follow">Suivre</button>}
                </div>
                
                <div className="live-tk-stats">
                    <div className="live-tk-viewers">
                        <Users size={14} /> 
                        <span>{participants}</span>
                    </div>
                    <button className="live-tk-close" onClick={handleExit}>
                        <X size={20} />
                    </button>
                </div>
            </div>

            <div className="live-tk-gift-badge">
                🎁 CADEAUX
            </div>

            {/* ── Effets de Tapotement (Hearts) ── */}
            {tapEffects.map(tap => (
                <div key={tap.id} className="tap-heart" style={{ right: `${tap.left}px`, color: tap.color }}>
                    <Heart fill="currentColor" size={36} strokeWidth={0} />
                </div>
            ))}

            {/* ── Footer & Chat ── */}
            <div className="live-tiktok-footer" onClick={e => e.stopPropagation()}>
                <div className="live-tk-chat-area">
                    {messages.map((m, i) => (
                        <div key={i} className="live-tk-msg">
                            <img src={getAvatarUrl(m.avatar)} alt="" className="live-tk-msg-av" />
                            <div className="live-tk-msg-content">
                                <strong>{m.sender}</strong>
                                <span>{m.text}</span>
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                <div className="live-tk-actions-row">
                    <form className="live-tk-input-wrapper" onSubmit={sendChatMessage}>
                        <input 
                            placeholder="Dire quelque chose..." 
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                        />
                        <button type="submit">
                            <Send size={16} />
                        </button>
                    </form>
                    
                    <div className="live-tk-side-btns">
                        <button className="live-tk-icon-btn">
                            <Share2 size={22} />
                        </button>
                        <button className="live-tk-icon-btn" onClick={handleTap}>
                            <Heart size={22} fill={totalLikes > 0 ? "#ff2d55" : "none"} color={totalLikes > 0 ? "#ff2d55" : "#fff"} />
                        </button>
                        {isAuthor && (
                            <button className="live-tk-icon-btn">
                                <MoreVertical size={22} />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LivePage;
