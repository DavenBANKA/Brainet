
// Exemple d'utilisation dans un composant React
import React from 'react';
import CompressedFileUpload from '../components/CompressedFileUpload';

const ProfileSettings = () => {
    const handleAvatarUpload = async (formData, file) => {
        try {
            const response = await fetch('/api/upload/avatar', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            console.log('Upload réussi:', result);
        } catch (error) {
            console.error('Erreur upload:', error);
        }
    };

    return (
        <div>
            <h3>Changer d'avatar</h3>
            <CompressedFileUpload 
                type="avatar"
                accept="image/*"
                onUpload={handleAvatarUpload}
            >
                <button>📷 Choisir une photo</button>
            </CompressedFileUpload>
        </div>
    );
};
