import express from 'express';
import { dailyCourseGenerator } from '../services/dailyCourseGenerator.js';

const router = express.Router();

// RÉ©cupÉ©rer le cours du jour
router.get('/today', async (req, res) => {
  try {
    const course = await dailyCourseGenerator.getTodaysCourse();
    res.json(course);
  } catch (error) {
    console.error('Erreur rÉ©cupÉ©ration cours du jour:', error);
    res.status(500).json({ error: error.message });
  }
});

// Forcer la gÉ©nÉ©ration d'un nouveau cours (admin)
router.post('/generate', async (req, res) => {
  try {
    const course = await dailyCourseGenerator.generateDailyCourse();
    res.json({
      message: 'Cours du jour gÉ©nÉ©rÉ© avec succÉ¨s',
      course
    });
  } catch (error) {
    console.error('Erreur gÉ©nÉ©ration cours du jour:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
