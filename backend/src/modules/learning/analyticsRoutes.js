
import express from 'express';
import { analyticsService } from '../../services/analyticsService.js';

const router = express.Router();

// Récupérer la prédiction de performance pour une inscription
router.get('/enrollment/:enrollmentId/prediction', async (req, res) => {
    try {
        const { enrollmentId } = req.params;
        const prediction = await analyticsService.getEnrollmentPrediction(enrollmentId);

        if (!prediction) {
            // Si pas de prédiction, on peut renvoyer un 404
            // Ou on renvoie un objet "vide" si on ne veut pas d'erreur rouge
            return res.status(200).json(null);
        }

        res.json(prediction);
    } catch (error) {
        console.error("Prediction fetch error:", error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
