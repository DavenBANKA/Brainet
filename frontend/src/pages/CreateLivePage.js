import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, X, Camera, RefreshCw, Mic, MicOff, Users, ChevronDown, Smile, Link2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import './LiveListPage.css';

const CreateLivePage = () => {
    const { user, role } = useAuth();
    const navigate = useNavigate();
    
    const [title, setTitle] = useState('');
    const [previewStream, setPreviewStream] = useState(null);
    const [isMuted, setIsMuted] = useState(false);
    const [facingMode, setFacingMode] = useState('user'); 
    const [selectedGroupId, setSelectedGroupId] = useState(null);
    const [userGroups, setUserGroups] = useState([]);
    const [showGroups, setShowGroups] = useState(false);
    const [loading, setLoading] = useState(false);
    
    const videoRef = useRef(null);
    const previewStreamRef = useRef(null);
    const previewRequestRef = useRef(0);

    const stopPreview = useCallback(() => {
        previewRequestRef.current += 1;
        const stream = previewStreamRef.current;
        previewStreamRef.current = null;
        if (stream) stream.getTracks().forEach(track => track.stop());
        if (videoRef.current) videoRef.current.srcObject = null;
        setPreviewStream(null);
    }, []);

    // Charger les groupes de l'utilisateur
    useEffect(() => {
        const fetchGroups = async () => {
            try {
                if (user?.id) {
                    const { data: memberships } = await axios.get(`/students/${user.id}/groups`);
                    setUserGroups(memberships.map(m => m.group) || []);
                }
            } catch (err) {
                console.error("Erreur groupes:", err);
            }
        };
        fetchGroups();
    }, [user?.id, user?.uid]);

    const startPreview = useCallback(async () => {
        const requestId = previewRequestRef.current + 1;
        previewRequestRef.current = requestId;
        try {
            const previousStream = previewStreamRef.current;
            previewStreamRef.current = null;
            if (previousStream) previousStream.getTracks().forEach(track => track.stop());
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode }, 
                audio: true 
            });
            if (previewRequestRef.current !== requestId) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            previewStreamRef.current = stream;
            setPreviewStream(stream);
            if (videoRef.current) videoRef.current.srcObject = stream;
        } catch (err) {
            console.error("Erreur preview camera:", err);
        }
    }, [facingMode]);

    useEffect(() => {
        startPreview();
        return stopPreview;
    }, [startPreview, stopPreview]);

    const toggleMute = () => {
        if (previewStream) {
            const audioTrack = previewStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsMuted(!audioTrack.enabled);
            }
        }
    };

    const flipCamera = () => {
        setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    };

    const autoGrow = (e) => {
        e.target.style.height = "auto";
        e.target.style.height = e.target.scrollHeight + "px";
    };

    const handleStartLive = async () => {
        if (loading) return;
        if (!title.trim()) return alert('Veuillez donner un titre à votre direct.');
        
        try {
            setLoading(true);
            const authorId = user?.id || user?.uid;
            const authorType = role || (user ? 'student' : 'organization');
            
            const res = await axios.post('/live/start', {
                authorId,
                authorType,
                title: title.trim(),
                groupId: selectedGroupId || undefined
            });
            
            const { post } = res.data;
            stopPreview();
            navigate(`/dashboard/live/${post.id}`);
        } catch (error) {
            console.error('Erreur démarrage live:', error);
            alert('Impossible de démarrer le live.');
        } finally {
            setLoading(false);
        }
    };

    const selectedGroup = userGroups.find(g => String(g.id) === String(selectedGroupId));

    return (
        <div className="create-live-page-root fadeIn">
            {/* Header Style Page */}
            <div className="mobile-spaces-header-overlay" style={{ background: 'transparent', backdropFilter: 'none' }}>
                <button className="mobile-back-btn-overlay" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <span className="mobile-spaces-title-overlay">Nouveau Direct</span>
                <div style={{ width: 40 }} />
            </div>

            <div className="create-space-content-container">
                <div className="live-preview-section-premium">
                    <div className="live-preview-card-elite">
                        <video ref={videoRef} autoPlay muted playsInline className="live-preview-video-elite" />
                        <div className="live-preview-overlay-elite">
                            <div className="live-preview-top-tools">
                                <div className="live-badge-preview-elite">APERÇU</div>
                                <button className="live-tool-btn-elite" onClick={flipCamera}>
                                    <RefreshCw size={20} />
                                </button>
                            </div>
                            <button className="live-mute-btn-elite" onClick={toggleMute}>
                                {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="live-setup-section-premium">
                    <div className="input-title-wrapper-premium">
                        <textarea 
                            className="input-minimal-title"
                            placeholder="Titre de votre direct..."
                            value={title}
                            onChange={(e) => { setTitle(e.target.value); autoGrow(e); }}
                            maxLength={100}
                            rows={1}
                            autoFocus
                        />
                        <div className="input-divider"></div>
                    </div>

                    <div className="visibility-section-premium" style={{ marginTop: '10px' }}>
                        <div className="setting-label-row-premium" onClick={() => setShowGroups(!showGroups)} style={{ cursor: 'pointer' }}>
                            <label>Destination</label>
                            <span>• {selectedGroup ? selectedGroup.name : 'Fil Global'}</span>
                            <ChevronDown size={14} className={showGroups ? 'rotate-180' : ''} style={{ marginLeft: 'auto', transition: 'transform 0.3s' }} />
                        </div>

                        {showGroups && (
                            <div className="live-groups-dropdown-elite fadeIn" style={{ marginTop: '12px' }}>
                                <div 
                                    className={`live-group-opt-elite ${!selectedGroupId ? 'active' : ''}`}
                                    onClick={() => { setSelectedGroupId(null); setShowGroups(false); }}
                                >
                                    Fil Global
                                </div>
                                {userGroups.map(g => (
                                    <div 
                                        key={g.id} 
                                        className={`live-group-opt-elite ${String(selectedGroupId) === String(g.id) ? 'active' : ''}`}
                                        onClick={() => { setSelectedGroupId(g.id); setShowGroups(false); }}
                                    >
                                        {g.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="create-space-actions">
                        <button 
                            className="confirm-btn-pro-large"
                            onClick={handleStartLive}
                            disabled={loading || !title.trim()}
                        >
                            {loading ? '...' : 'DÉMARRER LE DIRECT'}
                        </button>
                        <button className="cancel-link-pro" onClick={() => navigate(-1)}>
                            Annuler
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreateLivePage;
