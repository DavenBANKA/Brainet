import express from 'express';
import { studentService } from '../services/studentService.js';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Créer un étudiant
router.post('/', async (req, res) => {
  try {
    const student = await studentService.createStudent(req.body);
    res.status(201).json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer un étudiant
router.get('/:studentId', async (req, res) => {
  try {
    const student = await studentService.getStudent(req.params.studentId);
    res.json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Inscrire un étudiant à un cours
router.post('/:studentId/enroll', async (req, res) => {
  try {
    const { courseId, startDate } = req.body;
    const enrollment = await studentService.enrollStudent(
      req.params.studentId,
      courseId,
      startDate
    );
    res.status(201).json(enrollment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les inscriptions d'un étudiant
router.get('/:studentId/enrollments', async (req, res) => {
  try {
    const enrollments = await studentService.getEnrollments(req.params.studentId);
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mettre à jour automatiquement la progression d'une inscription
router.put('/enrollments/:enrollmentId/update-progress', async (req, res) => {
  try {
    const result = await studentService.updateEnrollmentProgress(req.params.enrollmentId);
    res.json({
      message: result.updated ? 'Progression mise à jour' : 'Progression déjà à jour',
      ...result
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Supprimer une inscription (désinscrire d'un cours)
router.delete('/enrollments/:enrollmentId', async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    
    // Mettre à jour le statut à 'cancelled' au lieu de supprimer
    const { data, error } = await supabase
      .from('enrollments')
      .update({ status: 'cancelled' })
      .eq('id', enrollmentId)
      .select('*, courses(*)')
      .single();

    if (error) throw error;

    res.json({
      message: 'Inscription annulée avec succès',
      enrollment: data
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
