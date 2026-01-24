import express from 'express';
import { evaluationSystemService } from '../services/evaluationSystemService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Récupérer l'évaluation du jour
router.get('/weekly/:courseId/:dayNumber', authenticateToken, async (req, res) => {
  try {
    const { courseId, dayNumber } = req.params;
    const evaluation = await evaluationSystemService.getEvaluation(courseId, parseInt(dayNumber));
    res.json(evaluation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer l'examen final
router.get('/final/:courseId', authenticateToken, async (req, res) => {
  try {
    const exam = await evaluationSystemService.getFinalExam(req.params.courseId);
    res.json(exam);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Soumettre une évaluation hebdomadaire
router.post('/weekly/submit', authenticateToken, async (req, res) => {
  try {
    const { enrollmentId, courseId, dayNumber, answers } = req.body;
    
    if (!enrollmentId || !courseId || !dayNumber || !answers) {
      return res.status(400).json({ error: 'Données manquantes' });
    }

    const result = await evaluationSystemService.submitWeeklyEvaluation(
      enrollmentId,
      courseId,
      parseInt(dayNumber),
      answers
    );

    res.json({
      message: 'Évaluation soumise avec succès',
      result: {
        id: result.id,
        score: result.score,
        total: result.total_questions,
        percentage: result.percentage,
        passed: result.passed,
        expires_at: result.expires_at
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Soumettre l'examen final
router.post('/final/submit', authenticateToken, async (req, res) => {
  try {
    const { enrollmentId, courseId, answers } = req.body;
    
    if (!enrollmentId || !courseId || !answers) {
      return res.status(400).json({ error: 'Données manquantes' });
    }

    const result = await evaluationSystemService.submitFinalExam(
      enrollmentId,
      courseId,
      answers
    );

    res.json({
      message: 'Examen final soumis avec succès',
      result: {
        id: result.id,
        score: result.score,
        total: result.total_questions,
        percentage: result.percentage,
        passed: result.passed,
        expires_at: result.expires_at
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les notifications actives
router.get('/notifications/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const notifications = await evaluationSystemService.getActiveNotifications(
      req.params.enrollmentId
    );
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer le détail d'un résultat (correction complète)
router.get('/result/:resultId', authenticateToken, async (req, res) => {
  try {
    const result = await evaluationSystemService.getResultDetail(req.params.resultId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
