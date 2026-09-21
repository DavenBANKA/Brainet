import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { constellationService } from '../../services/constellationService.js';

const router = express.Router();

// Get the student's knowledge graph
router.get('/graph', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const userRole = req.user.role || 'student';
        const graphData = await constellationService.getGraph(userId, userRole);
        res.json(graphData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
