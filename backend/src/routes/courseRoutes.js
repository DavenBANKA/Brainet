import express from 'express';
import { courseService } from '../services/courseService.js';
import { moduleService } from '../services/moduleService.js';

const router = express.Router();

// CrÉ©er un cours complet
router.post('/', async (req, res) => {
  try {
    const course = await courseService.createCourse(req.body);
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer tous les cours
router.get('/', async (req, res) => {
  try {
    const courses = await courseService.getAllCourses();
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer un cours
router.get('/:courseId', async (req, res) => {
  try {
    const course = await courseService.getCourse(req.params.courseId);
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer tous les modules d'un cours
router.get('/:courseId/modules', async (req, res) => {
  try {
    const modules = await moduleService.getAllModules(req.params.courseId);
    res.json(modules);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les recommandations personnalisÉ©es
router.get('/recommendations/:userId', async (req, res) => {
  try {
    const recommendations = await courseService.getPersonalizedRecommendations(req.params.userId);
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Loguer un intÉ©rÊ¨t (clic sur un cours)
router.post('/log-interest', async (req, res) => {
  try {
    const { userId, subject } = req.body;
    await courseService.logInterest(userId, subject);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
