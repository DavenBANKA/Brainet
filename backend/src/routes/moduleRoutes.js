import express from 'express';
import { moduleService } from '../services/moduleService.js';
import { progressiveModuleGenerator } from '../services/progressiveModuleGenerator.js';

const router = express.Router();

// RÉ©cupÉ©rer un module spÉ©cifique par son ID
router.get('/:moduleId', async (req, res) => {
  try {
    const module = await moduleService.getModuleById(req.params.moduleId);
    if (!module) {
      return res.status(404).json({ error: 'Module introuvable' });
    }
    res.json(module);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Soumettre le quiz d'un module
router.post('/:moduleId/submit-quiz', async (req, res) => {
  try {
    const { answers } = req.body;
    const result = await moduleService.submitModuleQuiz(
      req.params.moduleId,
      answers
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer le module du jour pour une inscription
router.get('/enrollment/:enrollmentId/daily', async (req, res) => {
  try {
    let dailyModule = await moduleService.getDailyModule(req.params.enrollmentId);

    // Si le module est manquant (pas encore généré), on le génère à la volée (Elite UX)
    if (!dailyModule.module && !dailyModule.is_evaluation_day && !dailyModule.is_exam_day) {
      console.log(`[ModuleRoutes] 🔄 Génération On-Demand pour Day ${dailyModule.current_day}`);
      try {
        await progressiveModuleGenerator.generateMissingModulesForEnrollment(dailyModule.enrollment);
        // Recharger après génération
        dailyModule = await moduleService.getDailyModule(req.params.enrollmentId);
      } catch (genErr) {
        console.error("On-demand generation failed:", genErr);
      }
    }

    res.json(dailyModule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Marquer un module comme complÉ©tÉ©
router.post('/enrollment/:enrollmentId/complete', async (req, res) => {
  try {
    const enrollment = await moduleService.completeModule(req.params.enrollmentId);
    res.json(enrollment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Soumettre le quiz quotidien
router.post('/quiz/submit', async (req, res) => {
  try {
    const { enrollmentId, moduleId, answers } = req.body;
    const result = await moduleService.submitDailyQuiz(
      enrollmentId,
      moduleId,
      answers
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer tous les modules d'un cours
router.get('/course/:courseId', async (req, res) => {
  try {
    const modules = await moduleService.getAllModules(req.params.courseId);
    res.json(modules);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
