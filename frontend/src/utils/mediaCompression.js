/**
 * Utilitaires de compression côté client pour réduire la taille avant upload
 */

class ClientMediaCompression {
    constructor() {
        this.maxSizes = {
            avatar: { width: 400, height: 400, quality: 0.8 },
            cover: { width: 1600, height: 600, quality: 0.8 },
            post: { width: 1200, height: 1200, quality: 0.75 },
            community: { width: 800, height: 400, quality: 0.8 }
        };
    }

    /**
     * Compresse une image côté client avant upload
     */
    async compressImage(file, type = 'post') {
        return new Promise((resolve, reject) => {
            const config = this.maxSizes[type] || this.maxSizes.post;
            
            // Vérifier si c'est une image
            if (!file.type.startsWith('image/')) {
                resolve(file); // Retourner le fichier original si ce n'est pas une image
                return;
            }

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = new Image();

            img.onload = () => {
                try {
                    // Calculer les nouvelles dimensions en gardant le ratio
                    let { width, height } = this.calculateDimensions(
                        img.width, 
                        img.height, 
                        config.width, 
                        config.height
                    );

                    canvas.width = width;
                    canvas.height = height;

                    // Dessiner l'image redimensionnée
                    ctx.drawImage(img, 0, 0, width, height);

                    // Convertir en blob avec compression
                    canvas.toBlob(
                        (blob) => {
                            if (blob) {
                                // Créer un nouveau fichier avec le blob compressé
                                const compressedFile = new File(
                                    [blob], 
                                    file.name, 
                                    { 
                                        type: 'image/jpeg',
                                        lastModified: Date.now()
                                    }
                                );

                                const originalSize = file.size;
                                const compressedSize = blob.size;
                                const reduction = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);

                                console.log(`📸 Compression client: ${Math.round(originalSize/1024)}KB → ${Math.round(compressedSize/1024)}KB (-${reduction}%)`);

                                resolve(compressedFile);
                            } else {
                                reject(new Error('Échec de la compression'));
                            }
                        },
                        'image/jpeg',
                        config.quality
                    );
                } catch (error) {
                    reject(error);
                }
            };

            img.onerror = () => reject(new Error('Impossible de charger l\'image'));
            img.src = URL.createObjectURL(file);
        });
    }

    /**
     * Calcule les dimensions optimales en gardant le ratio
     */
    calculateDimensions(originalWidth, originalHeight, maxWidth, maxHeight) {
        let width = originalWidth;
        let height = originalHeight;

        // Si l'image est plus grande que les limites, la redimensionner
        if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
        }

        return { width, height };
    }

    /**
     * Valide la taille du fichier avant upload
     */
    validateFileSize(file, maxSizeMB = 10) {
        const maxSizeBytes = maxSizeMB * 1024 * 1024;
        if (file.size > maxSizeBytes) {
            throw new Error(`Fichier trop volumineux. Taille max: ${maxSizeMB}MB`);
        }
        return true;
    }

    /**
     * Valide le type de fichier
     */
    validateFileType(file, allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'video/mp4']) {
        if (!allowedTypes.includes(file.type)) {
            throw new Error(`Type de fichier non supporté: ${file.type}`);
        }
        return true;
    }

    /**
     * Traite un fichier avant upload (validation + compression si nécessaire)
     */
    async processFile(file, type = 'post', options = {}) {
        try {
            // Validation
            this.validateFileSize(file, options.maxSizeMB || 50);
            
            if (file.type.startsWith('image/')) {
                this.validateFileType(file, [
                    'image/jpeg', 'image/jpg', 'image/png', 
                    'image/webp', 'image/gif'
                ]);
                
                // Compresser les images
                return await this.compressImage(file, type);
            } else if (file.type.startsWith('video/')) {
                this.validateFileType(file, [
                    'video/mp4', 'video/webm', 'video/avi', 'video/mov'
                ]);
                
                // Pour les vidéos, on laisse le serveur s'en occuper
                return file;
            } else {
                throw new Error('Type de fichier non supporté');
            }
        } catch (error) {
            console.error('Erreur traitement fichier:', error);
            throw error;
        }
    }

    /**
     * Génère une prévisualisation d'image
     */
    generatePreview(file) {
        return new Promise((resolve, reject) => {
            if (!file.type.startsWith('image/')) {
                reject(new Error('Pas une image'));
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => reject(new Error('Erreur lecture fichier'));
            reader.readAsDataURL(file);
        });
    }
}

export const clientMediaCompression = new ClientMediaCompression();