import express from 'express';
import { spaceService } from '../services/spaceService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Créer/Démarrer un Space
router.post('/start', authenticateToken, async (req, res) => {
    try {
        const { title, description, coverImage, scheduledAt, isPrivate } = req.body;
        const authorId = req.user.id;
        const authorType = req.user.role === 'organization' ? 'organization' : 'student';

        const result = await spaceService.createSpace(authorId, authorType, {
            title, description, coverImage, scheduledAt, isPrivate
        });
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Rejoindre un Space (obtenir un token et s'inscrire comme participant)
router.post('/join/:spaceId', authenticateToken, async (req, res) => {
    try {
        const { spaceId } = req.params;
        const userId = req.user.id;
        const userType = req.user.role === 'organization' ? 'organization' : 'student';
        const userName = req.user.name || req.user.first_name || 'Utilisateur';

        const { data: post } = await axios.get(`/social/posts/${spaceId}`); // On peut aussi utiliser supabase directement
        const extra = typeof post.extra === 'string' ? JSON.parse(post.extra) : post.extra;

        if (!extra?.roomName) {
            return res.status(404).json({ error: 'Room LiveKit non trouvée pour ce Space' });
        }

        // Vérifier si déjà participant pour garder son rôle, sinon listener
        const participant = await spaceService.addParticipant(spaceId, userId, userType, 'listener');
        
        const isPublisher = participant.role !== 'listener';
        const token = await spaceService.generateToken(extra.roomName, userName, isPublisher);

        res.json({ token, participant, roomName: extra.roomName });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Demander la parole / Annuler
router.post('/:spaceId/request-speech', authenticateToken, async (req, res) => {
    try {
        const { isRequesting } = req.body;
        const result = await spaceService.toggleSpeechRequest(req.params.spaceId, req.user.id, isRequesting);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Modération : Changer le rôle d'un participant
router.patch('/:spaceId/participants/:userId/role', authenticateToken, async (req, res) => {
    try {
        const { role } = req.body;
        const result = await spaceService.updateParticipantRole(req.params.spaceId, req.params.userId, role);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Terminer un Space
router.post('/end/:spaceId', authenticateToken, async (req, res) => {
    try {
        const result = await spaceService.endSpace(req.params.spaceId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Récupérer les Spaces actifs
router.get('/active', async (req, res) => {
    try {
        const { limit = 20, offset = 0 } = req.query;
        const spaces = await spaceService.getActiveSpaces(Number(limit), Number(offset));
        res.json(spaces);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
