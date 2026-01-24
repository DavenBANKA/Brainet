import express from 'express';
import { dailyCourseGenerator } from '../services/dailyCourseGenerator.js';

const router = express.Router();

// Récupérer le cours du jour
router.get('/today', async (req, res) => {
  try {
    const course = await dailyCourseGenerator.getTodaysCourse();
    res.json(course);
  } catch (error) {
    console.error('Erreur récupération cours du jour:', error);
    res.status(500).json({ error: error.message });
  }
});

// Forcer la génération d'un nouveau cours (admin)
router.post('/generate', async (req, res) => {
  try {
    const course = await dailyCourseGenerator.generateDailyCourse();
    res.json({
      message: 'Cours du jour généré avec succès',
      course
    });
  } catch (error) {
    console.error('Erreur génération cours du jour:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
