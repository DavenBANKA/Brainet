import express from 'express';
import { authenticateToken, requireStudent } from '../middleware/auth.js';
import { saveDeviceToken, removeDeviceToken } from '../services/pushNotificationService.js';

const router = express.Router();

/**
 * POST /api/push/register
 * Body: { token: string, platform?: 'web' | 'android' | 'ios' }
 * Enregistre le jeton FCM pour le membre et sa session active.
 */
router.post('/register', authenticateToken, requireStudent, async (req, res) => {
  try {
    const { token, platform } = req.body || {};
    const studentUid = req.user?.userId || req.user?.studentId;
    if (!studentUid) {
      return res.status(400).json({ error: 'Utilisateur non identifié' });
    }
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'token requis' });
    }
    await saveDeviceToken({
      studentUid,
      sessionId: req.user?.sid,
      fcmToken: token.trim(),
      platform: platform || 'web',
    });
    res.json({ ok: true });
  } catch (e) {
    console.error('[POST /push/register]', e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erreur serveur' });
  }
});

/**
 * DELETE /api/push/register
 * Body: { token: string }
 */
router.delete('/register', authenticateToken, requireStudent, async (req, res) => {
  try {
    const token = req.body?.token;
    if (!token) {
      return res.status(400).json({ error: 'token requis' });
    }
    await removeDeviceToken(token, req.user?.userId || req.user?.studentId, req.user?.sid);
    res.json({ ok: true });
  } catch (e) {
    console.error('[DELETE /push/register]', e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erreur serveur' });
  }
});

export default router;
