import express from 'express';
import { examService } from '../services/examService.js';

const router = express.Router();

// RÉ©cupÉ©rer l'examen final d'un cours
router.get('/course/:courseId', async (req, res) => {
  try {
    const exam = await examService.getFinalExam(req.params.courseId);
    res.json(exam);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Soumettre l'examen final
router.post('/submit', async (req, res) => {
  try {
    const { enrollmentId, finalExamId, answers } = req.body;
    const result = await examService.submitFinalExam(
      enrollmentId,
      finalExamId,
      answers
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
