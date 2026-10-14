import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { constellationService } from '../../services/constellationService.js';
const router = express.Router();
router.get('/graph', authenticateToken, async (req, res) => {
  try {
    res.json(
      await constellationService.getGraph(
        req.user.userId || req.user.uid || req.user.id,
        req.user.role
      )
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
export default router;
