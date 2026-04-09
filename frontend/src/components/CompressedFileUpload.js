import React, { useState, useRef } from 'react';
import { clientMediaCompression } from '../utils/mediaCompression';

const CompressedFileUpload = ({ 
    onUpload, 
    type = 'post', 
    accept = 'image/*,video/*',
    maxSizeMB = 50,
    className = '',
    children 
}) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState(null);
    const fileInputRef = useRef(null);

    const handleFileSelect = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        setIsProcessing(true);
        setProgress('Validation du fichier...');

        try {
            // Traitement côté client
            setProgress('Compression en cours...');
            const processedFile = await clientMediaCompression.processFile(file, type, { maxSizeMB });
            
            // Créer FormData pour l'upload
            const formData = new FormData();
            formData.append('file', processedFile);
            
            setProgress('Upload en cours...');
            
            // Appeler la fonction d'upload fournie
            if (onUpload) {
                await onUpload(formData, processedFile);
            }
            
            setProgress('✅ Upload terminé');
            setTimeout(() => setProgress(null), 2000);
            
        } catch (error) {
            console.error('Erreur upload:', error);
            setProgress(`❌ Erreur: ${error.message}`);
            setTimeout(() => setProgress(null), 3000);
        } finally {
            setIsProcessing(false);
            // Reset input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const triggerFileSelect = () => {
        fileInputRef.current?.click();
    };

    return (
        <div className={`compressed-file-upload ${className}`}>
            <input
                ref={fileInputRef}
                type="file"
                accept={accept}
                onChange={handleFileSelect}
                style={{ display: 'none' }}
                disabled={isProcessing}
            />
            
            <div onClick={triggerFileSelect} style={{ cursor: isProcessing ? 'not-allowed' : 'pointer' }}>
                {children || (
                    <div className="upload-button">
                        {isProcessing ? '⏳ Traitement...' : '📎 Choisir un fichier'}
                    </div>
                )}
            </div>
            
            {progress && (
                <div className="upload-progress" style={{
                    marginTop: '8px',
                    padding: '8px',
                    backgroundColor: '#f0f0f0',
                    borderRadius: '4px',
                    fontSize: '14px'
                }}>
                    {progress}
                </div>
            )}
            
            {isProcessing && (
                <div className="processing-overlay" style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(255,255,255,0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px'
                }}>
                    <div>🔄 Compression...</div>
                </div>
            )}
        </div>
    );
};

export default CompressedFileUpload;