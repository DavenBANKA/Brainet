import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, X, Mic, Image as ImageIcon, Calendar, Globe, Lock, Mail } from 'lucide-react';
import axios from 'axios';
import './SpacesPage.css';

const CreateSpacePage = () => {
    const navigate = useNavigate();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [coverImage, setCoverImage] = useState('');
    const [isScheduled, setIsScheduled] = useState(false);
    const [scheduledAt, setScheduledAt] = useState('');
    const [privacy, setPrivacy] = useState('public'); // public, private, invite
    const [loading, setLoading] = useState(false);

    const autoGrow = (e) => {
        e.target.style.height = "auto";
        e.target.style.height = e.target.scrollHeight + "px";
    };

    const handleCreate = async () => {
        if (!title.trim()) return alert('Veuillez donner un titre à votre Space.');
        
        try {
            setLoading(true);
            const res = await axios.post('/api/spaces/start', {
                title,
                description,
                coverImage,
                scheduledAt: isScheduled ? scheduledAt : null,
                isPrivate: privacy !== 'public'
            });
            
            // Si c'est un direct, on passe les infos pour l'ouvrir immédiatement
            if (!isScheduled) {
                navigate('/dashboard/spaces', { 
                    state: { 
                        autoStartSpace: res.data.post,
                        initialToken: res.data.token 
                    } 
                });
            } else {
                navigate('/dashboard/spaces');
            }
        } catch (error) {
            console.error('Erreur création Space:', error);
            alert('Erreur lors de la création du Space.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="create-space-page-root fadeIn">
            {/* Header Style Page */}
            <div className="mobile-spaces-header-overlay">
                <button className="mobile-back-btn-overlay" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <span className="mobile-spaces-title-overlay">Nouveau Space</span>
                <div style={{ width: 40 }} />
            </div>

            <div className="create-space-content-container">
                <div className="create-space-card-elite">
                    <div className="input-section-pro">
                        <div className="input-title-wrapper-premium">
                            <textarea 
                                className="input-minimal-title"
                                placeholder="De quoi voulez-vous parler ?" 
                                value={title}
                                onChange={e => { setTitle(e.target.value); autoGrow(e); }}
                                maxLength={140}
                                rows={1}
                                autoFocus
                            />
                            <span className={`char-counter-premium ${title.length > 120 ? 'warning' : ''}`}>
                                {140 - title.length}
                            </span>
                        </div>
                        <div className="input-divider"></div>
                        <textarea 
                            className="input-minimal-desc"
                            placeholder="Ajoutez une description (optionnel)..." 
                            value={description}
                            onChange={e => { setDescription(e.target.value); autoGrow(e); }}
                        />
                    </div>

                    <div className="settings-section-pro">
                        <div className="visibility-section-premium">
                            <div className="setting-label-row-premium">
                                <label>Visibilité</label>
                                <span>• Qui peut rejoindre le Space</span>
                            </div>
                            <div className="visibility-bar-premium">
                                <button 
                                    className={`vis-option ${privacy === 'public' ? 'active' : ''}`}
                                    onClick={() => setPrivacy('public')}
                                >
                                    <Globe size={16} />
                                    <span>Public</span>
                                </button>
                                <button 
                                    className={`vis-option ${privacy === 'private' ? 'active' : ''}`}
                                    onClick={() => setPrivacy('private')}
                                >
                                    <Lock size={16} />
                                    <span>Privé</span>
                                </button>
                                <button 
                                    className={`vis-option ${privacy === 'invite' ? 'active' : ''}`}
                                    onClick={() => setPrivacy('invite')}
                                >
                                    <Mail size={16} />
                                    <span>Sélectif</span>
                                </button>
                            </div>
                        </div>

                        <div className="setting-row-pro">
                            <div className="setting-label-box">
                                <label>Programmer</label>
                                <span>Planifier la diffusion</span>
                            </div>
                            <label className="pro-switch">
                                <input 
                                    type="checkbox" 
                                    checked={isScheduled} 
                                    onChange={e => setIsScheduled(e.target.checked)} 
                                />
                                <span className="pro-slider"></span>
                            </label>
                        </div>

                        {isScheduled && (
                            <div className="input-group-premium scheduled-date-input fadeIn">
                                <input 
                                    type="datetime-local" 
                                    value={scheduledAt}
                                    onChange={e => setScheduledAt(e.target.value)}
                                />
                            </div>
                        )}
                    </div>

                    <div className="create-space-actions">
                        <button 
                            className="confirm-btn-pro-large" 
                            onClick={handleCreate}
                            disabled={loading || !title.trim()}
                        >
                            {loading ? '...' : (isScheduled ? 'Programmer' : 'Lancer le Space')}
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

export default CreateSpacePage;
