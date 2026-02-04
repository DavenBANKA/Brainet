import React from 'react';
import { useNavigate } from 'react-router-dom';
import './SimpleLegalNav.css';

const SimpleLegalNav = () => {
    const navigate = useNavigate();

    return (
        <nav className="simple-legal-nav">
            <img
                src="/logo.png"
                alt="Brainet"
                className="legal-nav-logo"
                onClick={() => navigate('/')}
                style={{ cursor: 'pointer' }}
            />
        </nav>
    );
};

export default SimpleLegalNav;
