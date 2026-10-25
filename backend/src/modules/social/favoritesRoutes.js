import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { favoritesService } from '../../services/favoritesService.js';
import { assertSelf } from '../../platform/identity.js';

const router = express.Router();

router.use(authenticateToken);

// Get all favorites for a user
router.get('/:userId/:userType', async (req, res) => {
    try {
        const { userId, userType } = req.params;
        await assertSelf(req, userId);
        if (userType !== req.user.role) return res.status(403).json({ error: 'Type de compte non autorisé.' });
        const filter = req.query.filter || 'all';
        if (!['all', 'videos', 'posts'].includes(filter)) return res.status(400).json({ error: 'Filtre invalide.' });
        const favorites = await favoritesService.getFavorites(userId, userType, filter);
        res.json(favorites);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Toggle a favorite
router.post('/toggle', async (req, res) => {
    try {
        const { userId, userType, itemId, itemType } = req.body;
        if (!userId || !userType || !itemId || !itemType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        if (itemType !== 'post') return res.status(400).json({ error: 'Seules les publications peuvent être enregistrées.' });
        await assertSelf(req, userId);
        if (userType !== req.user.role) return res.status(403).json({ error: 'Type de compte non autorisé.' });
        const result = await favoritesService.toggleFavorite(userId, userType, itemId, itemType);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

export default router;
