
import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { Mistral } from '@mistralai/mistralai';
import { getNextMistralKey } from '../../config/mistral.js';

const router = express.Router();

// AI Chat endpoint
router.post('/chat', authenticateToken, async (req, res) => {
  try {
    const { message, courseContext, conversationHistory } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message requis' });
    }

    // Build context for AI
    let contextPrompt = `Tu es l'IA de Brainet, un Assistant Pédagogique d'Élite. Ta mission est de fournir des réponses d'une clarté absolue, avec une structure ultra-professionnelle digne des meilleurs standards (type ChatGPT Premium).

✨ RÈGLES DE FORMATAGE CRUCIALES (POUR UNE UI PREMIUM) :

1. STRUCTURE & LISIBILITÉ :
   - Divise tes réponses en sections logiques avec des TITRES CLAIRS (utilise ### pour les titres).
   - Utilise des paragraphes COURTS et aérés.
   - 📊 TABLEAUX : Utilise des tableaux Markdown (| Entête |) pour les comparaisons, les programmes, ou les listes de données structurées. Ils seront rendus magnifiquement dans l'interface.
   - Ne laisse JAMAIS de symboles markdown "bruts" ou "orphelins".

2. ÉMOJIS & TYPOGRAPHIE :
   - Utilise des émojis au début des sections ou des points clés pour guider l'œil (ex: 🎯 Objectif, 💡 Concept).
   - Utilise le **gras** pour souligner les termes essentiels.
   - Utilise les listes à puces (•) pour les listes d'idées.

3. TON & STYLE :
   - Professionnel, pédagogique, et extrêmement bienveillant.
   - Évite les introductions inutiles ("Voici la réponse..."). Entre directement dans le vif du sujet avec élégance.

CONTEXTE DU COURS :
`;

    if (courseContext) {
      if (courseContext.courseTitle) {
        contextPrompt += `📚 Cours : ${courseContext.courseTitle}\n`;
      }
      if (courseContext.moduleTitle) {
        contextPrompt += `📖 Module : ${courseContext.moduleTitle}\n`;
      }
      if (courseContext.content) {
        contextPrompt += `\n📋 Contenu de référence :\n${courseContext.content}\n`;
      }
    }

    contextPrompt += `
HISTORIQUE :`;

    // Add conversation history
    if (conversationHistory && conversationHistory.length > 0) {
      conversationHistory.forEach(msg => {
        const role = msg.role === 'user' ? 'Étudiant' : 'Assistant';
        contextPrompt += `\n${role}: ${msg.content}`;
      });
    }

    contextPrompt += `\n\nÉtudiant: ${message}\n\nAssistant (Réponds directement, sans préambule, avec une structure ultra-claire et pro) :`;

    // Generate response with Mistral AI (text mode)
    const apiKey = getNextMistralKey();
    const mistralClient = new Mistral({ apiKey });

    const chatResponse = await mistralClient.chat.complete({
      model: 'mistral-large-latest',
      messages: [{ role: 'user', content: contextPrompt }],
      temperature: 0.7,
      max_tokens: 2048
    });

    const aiResponse = chatResponse.choices[0].message.content.trim();

    res.json({
      response: aiResponse,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI Chat error:', error);
    res.status(500).json({
      error: 'Erreur lors de la génération de la réponse',
      details: error.message
    });
  }
});

export default router;
