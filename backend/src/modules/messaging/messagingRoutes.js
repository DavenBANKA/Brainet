import express from 'express';
import { messagingService } from '../../services/messagingService.js';
import { authenticateToken } from '../../middleware/auth.js';
import { resolveCallerIds, assertSelf } from '../../platform/identity.js';
import { conversationAccess } from './access.js';
import { createPrivacyContext, denied } from '../social/privacy.js';

const router = express.Router();

// La messagerie manipule des données strictement privées : TOUTES les routes
// (lecture comprise) exigent un token valide. (Auparavant : les conversations
// et messages de n'importe qui étaient lisibles en fournissant un id.)
router.use(authenticateToken);

// Ne jamais faire confiance à une identité reçue dans le corps ou l’URL.
router.use(async (req, res, next) => {
    try {
        for (const id of [req.body?.senderId, req.body?.userId1, req.body?.userId, req.query.userId]) {
            if (id) await assertSelf(req, id);
        }
        if (req.body?.senderType && req.body.senderType !== req.user.role) {
            return res.status(403).json({ error: 'Type de compte non autorisé.' });
        }
        if (req.body?.type1 && req.body.type1 !== req.user.role) {
            return res.status(403).json({ error: 'Type de compte non autorisé.' });
        }
        if (req.path === '/conversations/init' && !req.body?.userId1) {
            return res.status(400).json({ error: 'Identité du demandeur requise.' });
        }
        if (req.method === 'POST' && req.path === '/messages') {
            const participant = await conversationAccess(req, req.body?.conversationId, { sending: true });
            req.body.senderId = participant.user_id;
            req.body.senderType = participant.user_type;
            if (typeof req.body.content !== 'string' || !req.body.content.trim() || req.body.content.length > 20000) {
                return res.status(400).json({ error: 'Message requis (20 000 caractères maximum).' });
            }
        }
        next();
    } catch (error) { res.status(error.status || 500).json({ error: error.message }); }
});

router.param('conversationId', async (req, res, next, conversationId) => {
    try { await conversationAccess(req, conversationId); next(); }
    catch (error) { res.status(error.status || 500).json({ error: error.message }); }
});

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

// Supprimer un message (auteur uniquement)
router.delete('/message/:messageId', async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.query.userId || req.body?.userId;
        if (!userId) {
            return res.status(400).json({ error: 'userId requis' });
        }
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
        if (type2 === 'student') {
            const privacy = await createPrivacyContext(req.user.userId);
            if (!await privacy.permits(userId2, 'messages')) throw denied('Ce compte ne permet pas les messages de votre compte.');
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
        const status = await messagingService.getBlockStatus(conversationId, userId);
        res.json(status);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
