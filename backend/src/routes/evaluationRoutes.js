import express from 'express';
import { evaluationService } from '../services/evaluationService.js';

const router = express.Router();

// Récupérer une évaluation
router.get('/course/:courseId/day/:dayNumber', async (req, res) => {
  try {
    const evaluation = await evaluationService.getEvaluation(
      req.params.courseId,
      parseInt(req.params.dayNumber)
    );
    res.json(evaluation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Soumettre une évaluation
router.post('/submit', async (req, res) => {
  try {
    const { enrollmentId, evaluationId, answers } = req.body;
    const result = await evaluationService.submitEvaluation(
      enrollmentId,
      evaluationId,
      answers
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les soumissions d'un étudiant
router.get('/enrollment/:enrollmentId/submissions', async (req, res) => {
  try {
    const submissions = await evaluationService.getSubmissions(req.params.enrollmentId);
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
