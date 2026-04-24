import express from 'express';
import { ogImageGenerator } from '../services/ogImageGenerator.js';

const router = express.Router();

/**
 * Route pour générer des images Open Graph dynamiques
 * GET /api/og-image?type=text&author=John&content=Hello&group=MyGroup
 */
router.get('/og-image', (req, res) => {
    try {
        const { type, author, content, group, filename, address } = req.query;
        
        let svg;
        
        switch (type) {
            case 'video':
                svg = ogImageGenerator.generateVideoPostImage(
                    author || 'Utilisateur',
                    content || 'Vidéo',
                    group
                );
                break;
                
            case 'document':
            case 'pdf':
                svg = ogImageGenerator.generateDocumentPostImage(
                    author || 'Utilisateur',
                    filename || content || 'Document',
                    group
                );
                break;
                
            case 'location':
                svg = ogImageGenerator.generateLocationPostImage(
                    author || 'Utilisateur',
                    address || content || 'Localisation',
                    group
                );
                break;
                
            case 'text':
            default:
                svg = ogImageGenerator.generateTextPostImage(
                    author || 'Utilisateur',
                    content || 'Publication sur Brainet',
                    group
                );
                break;
        }
        
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache 24h
        res.send(svg);
        
    } catch (error) {
        console.error('OG Image Generation Error:', error);
        res.status(500).send('Error generating image');
    }
});

export default router;
