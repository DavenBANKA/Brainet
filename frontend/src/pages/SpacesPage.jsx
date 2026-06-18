import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SpaceCard from '../components/SpaceCard';
import { Plus, ChevronLeft } from 'lucide-react';
import SpaceScreen from '../components/SpaceScreen';
import './SpacesPage.css';

const SpacesPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [spaces, setSpaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeSpace, setActiveSpace] = useState(null);
    const [initialToken, setInitialToken] = useState(null);

    useEffect(() => {
        fetchSpaces();
        
        // Vérifier si on vient de créer un space
        if (location.state?.autoStartSpace) {
            setActiveSpace(location.state.autoStartSpace);
            if (location.state.initialToken) {
                setInitialToken(location.state.initialToken);
            }
            // Nettoyer l'état pour éviter de réouvrir au refresh
            window.history.replaceState({}, document.title);
        }
    }, [location.state]);

    const fetchSpaces = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/api/spaces/active');
            setSpaces(res.data);
        } catch (error) {
            console.error('Erreur lors du chargement des Spaces:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSpaceClick = (space) => {
        const extra = typeof space.extra === 'string' ? JSON.parse(space.extra) : space.extra;
        if (extra.status === 'live') {
            setActiveSpace(space);
        } else {
            alert(`Space ${extra.status}: ${extra.title}`);
        }
    };

    return (
        <div className="spaces-page-root">
            {/* Standard Header Style */}
            <div className="mobile-spaces-header-overlay">
                <button className="mobile-back-btn-overlay" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <span className="mobile-spaces-title-overlay">Spaces</span>
                <button className="mobile-create-btn-overlay" onClick={() => navigate('create')}>
                    <Plus size={24} />
                </button>
            </div>

            <div className="spaces-list-container">
                {loading ? (
                    <div className="loading-container-pro">
                        <div className="premium-spinner" />
                    </div>
                ) : spaces.length === 0 ? (
                    <div className="empty-state-v2">
                        <img src="/images/voice.png" alt="Voice icon" className="space-vocal-icon-vast-muted" />
                        <p className="empty-state-text">pas de room space pour le moment</p>
                    </div>
                ) : (
                    <div className="spaces-grid">
                        {spaces.map(space => (
                            <SpaceCard 
                                key={space.id} 
                                space={space} 
                                onClick={handleSpaceClick}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Écran du Space Actif (Full Screen) */}
            {activeSpace && (
                <SpaceScreen 
                    space={activeSpace} 
                    initialToken={initialToken}
                    onClose={() => {
                        setActiveSpace(null);
                        setInitialToken(null);
                    }} 
                />
            )}
        </div>
    );
};

export default SpacesPage;
