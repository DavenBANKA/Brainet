import express from 'express';
import { getKeyStats, resetKeyRotation } from '../../config/mistral.js';

const router = express.Router();

// RÉ©cupÉ©rer les statistiques d'utilisation des clÉ©s API Mistral
router.get('/api-keys', (req, res) => {
  try {
    const stats = getKeyStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©initialiser l'É©tat des clÉ©s Mistral (admin uniquement)
router.post('/api-keys/reset', (req, res) => {
  try {
    resetKeyRotation();
    res.json({ message: 'É‰tat des clÉ©s Mistral rÉ©initialisÉ© avec succÉ¨s' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
