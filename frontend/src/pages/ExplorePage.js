import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import './ExplorePage.css';

const ExplorePage = () => {
    const navigate = useNavigate();

    return (
        <div className="explore-page-fullscreen">
            <header className="explore-page-header">
                <button className="explore-page-back" onClick={() => navigate(-1)}>
                    <ChevronLeft size={24} />
                </button>
                <span className="explore-page-title">EXPLORER</span>
                <div style={{ width: 40 }} /> {/* Spacer pour centrer le titre */}
            </header>

            <main className="explore-page-content">
                {/* La page est prête pour un nouveau contenu */}
            </main>
        </div>
    );
};

export default ExplorePage;
