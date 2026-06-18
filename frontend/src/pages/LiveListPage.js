import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChevronLeft, Plus } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import './LiveListPage.css';

const LiveListPage = () => {
    const navigate = useNavigate();
    const [lives, setLives] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLives = async () => {
            try {
                setLoading(true);
                const res = await axios.get('/live/active');
                setLives(res.data || []);
            } catch (err) {
                console.error('Erreur chargement lives:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchLives();
    }, []);

    if (loading) return <div className="lives-list-fullscreen lives-list-center"><div className="loader"></div></div>;

    return (
        <div className="lives-list-fullscreen">
            <header className="lives-list-header">
                <button className="lives-list-back" onClick={() => navigate('/dashboard')}>
                    <ChevronLeft size={24} />
                </button>
                <span className="lives-list-title">DIRECTS</span>
                <button className="lives-list-create" onClick={() => navigate('/dashboard/lives/create')}>
                    <Plus size={24} />
                </button>
            </header>

            <main className="lives-list-content">
                {lives.length === 0 ? (
                    <div className="lives-empty-state">
                        <div className="lives-giant-icon">
                            <img src="/live.png" alt="Aucun live" style={{ width: 280, height: 280, objectFit: 'contain' }} />
                        </div>
                        <p className="lives-empty-text">Aucun live pour l'instant</p>
                    </div>
                ) : (
                    <div className="lives-grid">
                        {lives.map(live => (
                            <div 
                                key={live.id} 
                                className="live-card-item" 
                                onClick={() => navigate(`/dashboard/live/${live.id}`)}
                            >
                                <div className="live-badge-tk">EN DIRECT</div>
                                {live.author?.avatar_url && (
                                    <img src={getAvatarUrl(live.author.avatar_url)} className="live-card-bg" alt="" />
                                )}
                                <div className="live-card-overlay" />
                                <div className="live-card-info">
                                    <span className="live-card-author">{live.author?.displayName || live.author?.name}</span>
                                    <span className="live-card-title">{live.content}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default LiveListPage;
