/** Flux temps réel des membres (SSE) : GET /api/realtime/stream. */
import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { resolveCallerIds } from '../../platform/identity.js';
import { ouvrirFlux } from '../../platform/realtime.js';

const router = express.Router();

router.get('/stream', authenticateToken, async (req, res, next) => {
  try {
    const keys = await resolveCallerIds(req);
    if (!keys.size) return res.status(401).json({ error: 'Session requise' });
    await ouvrirFlux(req, res, { keys });
  } catch (error) { next(error); }
});

export default router;
