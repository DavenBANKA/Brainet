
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
        const content = String(req.body?.content || '').trim().slice(0, 10000);
        const raw = req.body?.rating;
        const rating = raw == null || raw === '' ? null : Number(raw);
        if (!content) return res.status(400).json({ error: 'Contenu requis' });
        if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) {
            return res.status(400).json({ error: 'La note doit être comprise entre 1 et 5.' });
        }
        // Privé par défaut : un retour n'est publié que si le membre l'accepte explicitement.
        const feedback = await feedbackService.createFeedback(req.user.userId, {
            content,
            rating,
            is_public: req.body?.is_public === true && rating !== null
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
