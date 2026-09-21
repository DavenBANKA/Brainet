import express from 'express';
import { favoritesService } from '../../services/favoritesService.js';
import { protectMutations, assertSelf } from '../../platform/identity.js';

const router = express.Router();

router.use(protectMutations);

// Get all favorites for a user
router.get('/:userId/:userType', async (req, res) => {
    try {
        const { userId, userType } = req.params;
        const favorites = await favoritesService.getFavorites(userId, userType);
        res.json(favorites);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Toggle a favorite
router.post('/toggle', async (req, res) => {
    try {
        const { userId, userType, itemId, itemType } = req.body;
        if (!userId || !userType || !itemId || !itemType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        await assertSelf(req, userId);
        const result = await favoritesService.toggleFavorite(userId, userType, itemId, itemType);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

export default router;
