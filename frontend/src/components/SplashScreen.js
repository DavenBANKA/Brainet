import React from 'react';
import NeuronBackground from './NeuronBackground';
import './SplashScreen.css';

const SplashScreen = () => {
    return (
        <div className="splash-screen">
            <NeuronBackground opacity={0.32} />
            <div className="splash-content">
                <div className="splash-logo-container">
                    <img src="/logo.png" alt="Brainet" className="splash-logo-fixed" />
                    <div className="linkedin-progress-container">
                        <div className="linkedin-progress-bar"></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SplashScreen;
