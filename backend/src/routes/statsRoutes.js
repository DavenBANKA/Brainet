import express from 'express';
import { getKeyStats, resetKeyRotation } from '../config/gemini.js';

const router = express.Router();

// Récupérer les statistiques d'utilisation des clés API
router.get('/api-keys', (req, res) => {
  try {
    const stats = getKeyStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Réinitialiser l'état des clés (admin uniquement)
router.post('/api-keys/reset', (req, res) => {
  try {
    resetKeyRotation();
    res.json({ message: 'État des clés réinitialisé avec succès' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
