import express from 'express';
import { liveService } from '../services/liveService.js';

const router = express.Router();

// Rejoindre un live (générer un token)
router.post('/join', async (req, res) => {
    try {
        const { roomName, participantName, isPublisher = false } = req.body;
        if (!roomName || !participantName) {
            return res.status(400).json({ error: 'roomName et participantName sont requis' });
        }
        const token = await liveService.generateToken(roomName, participantName, Boolean(isPublisher));
        res.json({ token });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Démarrer un live
router.post('/start', async (req, res) => {
    try {
        const { authorId, authorType, title, groupId } = req.body;
        if (!authorId || !authorType) {
            return res.status(400).json({ error: 'authorId et authorType sont requis' });
        }
        const result = await liveService.startLive(authorId, authorType, title, groupId);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Terminer un live
router.post('/end/:postId', async (req, res) => {
    try {
        const result = await liveService.endLive(req.params.postId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Récupérer les lives en cours
router.get('/active', async (req, res) => {
    try {
        const { limit = 10, offset = 0 } = req.query;
        const lives = await liveService.getActiveLives(Number(limit), Number(offset));
        res.json(lives);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
