import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
    MAX_VIDEO_SIZE_BYTES,
    formatMaxVideoSizeLabel,
    getVideoDurationFromFile,
    MAX_VIDEO_DURATION_SEC,
    formatMaxVideoDurationLabel
} from '../constants/uploadLimits';

const VideoUploadTest = () => {
    const { user } = useAuth();
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadPreview, setUploadPreview] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);

    const handleFileSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validation
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        
        if (!isImage && !isVideo) {
            alert('Veuillez sélectionner une image ou une vidéo');
            return;
        }

        if (isImage) {
            const maxSize = 50 * 1024 * 1024;
            if (file.size > maxSize) {
                alert('Image trop volumineuse. Taille maximum : 50 Mo');
                e.target.value = '';
                return;
            }
        } else {
            if (file.size > MAX_VIDEO_SIZE_BYTES) {
                alert(`Vidéo trop volumineuse. Taille maximum : ${formatMaxVideoSizeLabel()}`);
                e.target.value = '';
                return;
            }
            try {
                const d = await getVideoDurationFromFile(file);
                if (d > MAX_VIDEO_DURATION_SEC) {
                    alert(`Vidéo trop longue. Durée maximum : ${formatMaxVideoDurationLabel()}`);
                    e.target.value = '';
                    return;
                }
            } catch {
                alert('Impossible de lire la durée de la vidéo.');
                e.target.value = '';
                return;
            }
        }

        setSelectedFile(file);
        setUploadPreview(URL.createObjectURL(file));
        setResult(`📎 Fichier sélectionné: ${file.name} (${Math.round(file.size / 1024 / 1024)}MB)`);
    };

    const testUpload = async () => {
        if (!selectedFile || !user) return;

        setUploading(true);
        setResult('🔄 Upload en cours...');

        try {
            // 1. Upload du média
            const formData = new FormData();
            formData.append('file', selectedFile);
            
            const uploadRes = await axios.post('/upload/media', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            });

            const mediaData = uploadRes.data;
            setResult(`✅ Upload réussi: ${mediaData.type} - ${mediaData.url}`);

            // 2. Créer un post avec le média
            const postRes = await axios.post('/social/posts', {
                authorId: user.uid || user.id,
                authorType: user.role || 'student',
                content: `Test ${mediaData.type} - ${new Date().toLocaleTimeString()}`,
                mediaType: mediaData.type,
                mediaUrl: mediaData.url
            });

            setResult(`✅ Post créé avec ${mediaData.type}: ${postRes.data.id}`);

        } catch (error) {
            console.error('Erreur upload:', error);
            setResult(`❌ Erreur: ${error.response?.data?.error || error.message}`);
        } finally {
            setUploading(false);
        }
    };

    const clearSelection = () => {
        setSelectedFile(null);
        setUploadPreview(null);
        setResult(null);
    };

    if (!user) {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <p>Veuillez vous connecter pour tester l'upload de vidéos.</p>
            </div>
        );
    }

    return (
        <div style={{ 
            padding: '20px', 
            maxWidth: '600px', 
            margin: '0 auto',
            border: '2px solid #007bff',
            borderRadius: '8px',
            backgroundColor: '#f8f9fa'
        }}>
            <h3>🎥 Test Upload Vidéos et Images</h3>
            
            <div style={{ marginBottom: '20px' }}>
                <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileSelect}
                    style={{ marginBottom: '10px' }}
                />
                
                <div style={{ fontSize: '12px', color: '#666' }}>
                    Formats supportés: Images (JPG, PNG, WebP) et Vidéos (MP4, WebM, AVI, MOV)
                    <br />
                    Taille maximum: 50MB
                </div>
            </div>

            {uploadPreview && (
                <div style={{ 
                    marginBottom: '20px', 
                    padding: '15px', 
                    backgroundColor: 'white', 
                    borderRadius: '8px',
                    border: '1px solid #ddd'
                }}>
                    <h4>📋 Prévisualisation:</h4>
                    {selectedFile?.type?.startsWith('video/') ? (
                        <video 
                            src={uploadPreview} 
                            controls 
                            style={{ width: '100%', maxHeight: '300px', borderRadius: '4px' }}
                        />
                    ) : (
                        <img 
                            src={uploadPreview} 
                            alt="Preview" 
                            style={{ width: '100%', maxHeight: '300px', objectFit: 'contain', borderRadius: '4px' }}
                        />
                    )}
                    
                    <div style={{ marginTop: '10px', fontSize: '14px' }}>
                        <strong>Fichier:</strong> {selectedFile?.name}<br />
                        <strong>Type:</strong> {selectedFile?.type}<br />
                        <strong>Taille:</strong> {Math.round(selectedFile?.size / 1024 / 1024)}MB
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button
                    onClick={testUpload}
                    disabled={!selectedFile || uploading}
                    style={{
                        padding: '10px 20px',
                        backgroundColor: selectedFile && !uploading ? '#28a745' : '#6c757d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: selectedFile && !uploading ? 'pointer' : 'not-allowed'
                    }}
                >
                    {uploading ? '⏳ Upload...' : '🚀 Tester Upload + Post'}
                </button>

                <button
                    onClick={clearSelection}
                    disabled={!selectedFile}
                    style={{
                        padding: '10px 20px',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: selectedFile ? 'pointer' : 'not-allowed'
                    }}
                >
                    🗑️ Effacer
                </button>
            </div>

            {result && (
                <div style={{
                    padding: '10px',
                    backgroundColor: result.includes('✅') ? '#d4edda' : 
                                   result.includes('❌') ? '#f8d7da' : '#d1ecf1',
                    borderRadius: '4px',
                    color: result.includes('✅') ? '#155724' : 
                           result.includes('❌') ? '#721c24' : '#0c5460',
                    fontSize: '14px'
                }}>
                    {result}
                </div>
            )}

            <div style={{ 
                marginTop: '20px', 
                fontSize: '12px', 
                color: '#666',
                backgroundColor: 'white',
                padding: '10px',
                borderRadius: '4px'
            }}>
                <p><strong>🎯 Ce qui est testé:</strong></p>
                <ul>
                    <li>✅ Sélection fichier image/vidéo</li>
                    <li>✅ Validation type et taille</li>
                    <li>✅ Prévisualisation (image ou vidéo)</li>
                    <li>✅ Compression automatique (backend)</li>
                    <li>✅ Upload vers serveur</li>
                    <li>✅ Création de post avec média</li>
                    <li>✅ Génération miniature vidéo (si applicable)</li>
                </ul>
            </div>
        </div>
    );
};

export default VideoUploadTest;