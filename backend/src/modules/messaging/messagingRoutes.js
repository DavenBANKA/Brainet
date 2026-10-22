import express from 'express';
import { messagingService } from '../../services/messagingService.js';
import { authenticateToken } from '../../middleware/auth.js';
import { resolveCallerIds } from '../../platform/identity.js';

const router = express.Router();

// La messagerie manipule des données strictement privées : TOUTES les routes
// (lecture comprise) exigent un token valide. (Auparavant : les conversations
// et messages de n'importe qui étaient lisibles en fournissant un id.)
router.use(authenticateToken);

async function requireConversationMember(req, res, conversationId, claimedId) {
    const ids = await resolveCallerIds(req);
    if (claimedId && !ids.has(String(claimedId))) {
        res.status(403).json({ error: 'Identité non autorisée.' });
        return null;
    }
    const memberId = await messagingService.findAuthorizedMember(conversationId, ids);
    if (!memberId) {
        res.status(403).json({ error: 'Vous ne participez pas à cette conversation.' });
        return null;
    }
    return memberId;
}

// La liste des conversations d'un :userId n'est accessible qu'à ce compte.
router.param('userId', async (req, res, next, userId) => {
    try {
        const ids = await resolveCallerIds(req);
        if (!ids.has(String(userId))) {
            return res.status(403).json({ error: 'Accès non autorisé à ces conversations.' });
        }
        return next();
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
});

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
        const memberId = await requireConversationMember(req, res, req.params.conversationId);
        if (!memberId) return;
        const messages = await messagingService.getMessages(req.params.conversationId);
        await messagingService.markConversationRead(req.params.conversationId, memberId);
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Envoyer un message
router.post('/messages', async (req, res) => {
    try {
        const { conversationId, senderId, senderType, content, mediaType, mediaUrl } = req.body;
        const callerIds = await resolveCallerIds(req);
        if (!callerIds.has(String(senderId))) {
            return res.status(403).json({ error: 'Vous ne pouvez pas envoyer un message sous une autre identité.' });
        }
        const memberId = await requireConversationMember(req, res, conversationId, senderId);
        if (!memberId) return;
        const message = await messagingService.sendMessage(conversationId, senderId, senderType, content, mediaType, mediaUrl);
        res.status(201).json(message);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Supprimer un message (auteur uniquement)
router.delete('/message/:messageId', async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.query.userId || req.body?.userId;
        if (!userId) {
            return res.status(400).json({ error: 'userId requis' });
        }
        const callerIds = await resolveCallerIds(req);
        if (!callerIds.has(String(userId))) return res.status(403).json({ error: 'Identité non autorisée.' });
        await messagingService.deleteMessage(messageId, userId);
        res.json({ success: true });
    } catch (error) {
        const code = error.statusCode || 500;
        res.status(code).json({ error: error.message || 'Erreur suppression message' });
    }
});

// Créer ou obtenir une conversation
router.post('/conversations/init', async (req, res) => {
    try {
        const { userId1, type1, userId2, type2 } = req.body;
        const callerIds = await resolveCallerIds(req);
        if (!callerIds.has(String(userId1))) {
            return res.status(403).json({ error: 'Vous ne pouvez pas créer une conversation sous une autre identité.' });
        }
        const conversationId = await messagingService.getOrCreateConversation(userId1, type1, userId2, type2);
        res.json({ conversationId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bloquer un contact (conversation)
router.post('/conversations/:conversationId/block', async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ error: 'userId requis' });
        if (!await requireConversationMember(req, res, conversationId, userId)) return;
        await messagingService.blockConversation(conversationId, userId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Débloquer un contact (conversation)
router.post('/conversations/:conversationId/unblock', async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ error: 'userId requis' });
        if (!await requireConversationMember(req, res, conversationId, userId)) return;
        await messagingService.unblockConversation(conversationId, userId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Supprimer une conversation (côté utilisateur uniquement)
router.delete('/conversations/:conversationId', async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.query.userId || req.body?.userId;
        if (!userId) return res.status(400).json({ error: 'userId requis' });
        if (!await requireConversationMember(req, res, conversationId, userId)) return;
        await messagingService.deleteConversationForUser(conversationId, userId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Vérifier si une conversation est bloquée
router.get('/conversations/:conversationId/block-status', async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'userId requis' });
        if (!await requireConversationMember(req, res, conversationId, userId)) return;
        const status = await messagingService.getBlockStatus(conversationId, userId);
        res.json(status);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
