
import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { feedbackService } from '../../services/feedbackService.js';

const router = express.Router();

/**
 * @route GET /api/feedbacks/public
 * @desc Récupère tous les feedbacks publics
 */
router.get('/public', async (req, res) => {
    try {
        const feedbacks = await feedbackService.getAllPublicFeedbacks();
        res.json(feedbacks);
    } catch (error) {
        console.error('Error fetching public feedbacks:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des feedbacks' });
    }
});

/**
 * @route POST /api/feedbacks
 * @desc Crée un nouveau feedback (Protégé)
 */
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { content, rating, is_public } = req.body;

        if (!content || !rating) {
            return res.status(400).json({ error: 'Contenu et note requis' });
        }

        const feedback = await feedbackService.createFeedback(req.user.userId, {
            content,
            rating,
            is_public
        });

        res.status(201).json(feedback);
    } catch (error) {
        console.error('Error creating feedback:', error);
        res.status(500).json({ error: 'Erreur lors de la création du feedback' });
    }
});

/**
 * @route GET /api/feedbacks/me
 * @desc Récupère les feedbacks de l'utilisateur connecté
 */
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const feedbacks = await feedbackService.getUserFeedbacks(req.user.userId);
        res.json(feedbacks);
    } catch (error) {
        console.error('Error fetching user feedbacks:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération de vos feedbacks' });
    }
});

export default router;
