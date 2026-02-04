import express from 'express';
import { evaluationService } from '../services/evaluationService.js';

const router = express.Router();

// RÉ©cupÉ©rer une É©valuation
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

// Soumettre une É©valuation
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

// RÉ©cupÉ©rer les soumissions d'un É©tudiant
router.get('/enrollment/:enrollmentId/submissions', async (req, res) => {
  try {
    const submissions = await evaluationService.getSubmissions(req.params.enrollmentId);
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les concepts à rÉ©viser aujourd'hui (Spaced Repetition)
router.get('/review/:studentId', async (req, res) => {
  try {
    const { learningMemoryService } = await import('../services/learningMemoryService.js');
    const items = await learningMemoryService.getItemsToReview(req.params.studentId);
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
