import express from 'express';
import { messagingService } from '../services/messagingService.js';

const router = express.Router();

// Récupérer toutes les conversations
router.get('/conversations/:userId', async (req, res) => {
    try {
        const conversations = await messagingService.getConversations(req.params.userId);
        res.json(conversations);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Récupérer les messages d'une conversation
router.get('/messages/:conversationId', async (req, res) => {
    try {
        const messages = await messagingService.getMessages(req.params.conversationId);
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Envoyer un message
router.post('/messages', async (req, res) => {
    try {
        const { conversationId, senderId, senderType, content, mediaType } = req.body;
        const message = await messagingService.sendMessage(conversationId, senderId, senderType, content, mediaType);
        res.status(201).json(message);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Créer ou obtenir une conversation
router.post('/conversations/init', async (req, res) => {
    try {
        const { userId1, type1, userId2, type2 } = req.body;
        const conversationId = await messagingService.getOrCreateConversation(userId1, type1, userId2, type2);
        res.json({ conversationId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
