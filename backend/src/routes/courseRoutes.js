import express from 'express';
import { courseService } from '../services/courseService.js';

const router = express.Router();

// Créer un cours complet
router.post('/', async (req, res) => {
  try {
    const course = await courseService.createCourse(req.body);
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer tous les cours
router.get('/', async (req, res) => {
  try {
    const courses = await courseService.getAllCourses();
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer un cours
router.get('/:courseId', async (req, res) => {
  try {
    const course = await courseService.getCourse(req.params.courseId);
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
