import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SocialFeed from '../components/SocialFeed';
import './Profile.css';

const SocialPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const targetUserId = searchParams.get('user');
    const hashtag = searchParams.get('hashtag');

    // Si il y a un paramètre user, rediriger vers la page Profile
    useEffect(() => {
        if (targetUserId) {
            navigate(`/dashboard/profile?user=${targetUserId}`, { replace: true });
        }
    }, [targetUserId, navigate]);

    // Si pas de paramètre user, afficher le fil social normal
    if (targetUserId) {
        return null; // Redirection en cours
    }

    return (
        <div className="social-page-container">
            <SocialFeed 
                user={user}
                filterMode="global"
                hashtagFilter={hashtag}
            />
        </div>
    );
};

export default SocialPage;