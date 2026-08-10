
import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { Mistral } from '@mistralai/mistralai';
import { getNextMistralKey } from '../../config/mistral.js';

const router = express.Router();

function extractMistralText(chatResponse) {
  const content = chatResponse?.choices?.[0]?.message?.content;

  if (typeof content === 'string') {
    return content.trim();
  }

  if (Array.isArray(content)) {
    const text = content
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item?.type === 'text' && typeof item?.text === 'string') return item.text;
        return '';
      })
      .join('\n')
      .trim();

    return text;
  }

  return '';
}

function getErrorStatus(error) {
  return error?.status || error?.statusCode || error?.rawResponse?.status;
}

function parseErrorBody(error) {
  try {
    if (!error?.body) return null;
    return JSON.parse(error.body);
  } catch (_) {
    return null;
  }
}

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

    let chatResponse;
    const modelsToTry = ['mistral-large-latest', 'open-mixtral-8x7b'];
    let lastModelError = null;

    for (const model of modelsToTry) {
      try {
        chatResponse = await mistralClient.chat.complete({
          model,
          messages: [{ role: 'user', content: contextPrompt }],
          temperature: 0.7,
          max_tokens: 2048
        });
        break;
      } catch (modelError) {
        lastModelError = modelError;
      }
    }

    if (!chatResponse) {
      throw lastModelError || new Error('Impossible de générer une réponse IA');
    }

    const aiResponse = extractMistralText(chatResponse);
    if (!aiResponse) {
      throw new Error('Réponse IA vide ou non lisible');
    }

    res.json({
      response: aiResponse,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI Chat error:', error);

    const status = getErrorStatus(error);
    const errorBody = parseErrorBody(error);

    if (status === 401 || status === 403) {
      return res.status(502).json({
        error: 'Erreur de configuration IA (clé API invalide ou accès refusé)',
        details: error.message
      });
    }

    if (status === 429) {
      const isQuotaExceeded =
        errorBody?.code === '1300' ||
        errorBody?.type === 'rate_limited' ||
        /rate limit exceeded/i.test(error?.message || '');

      return res.status(429).json({
        error: isQuotaExceeded
          ? 'Quota IA atteint (Mistral). Merci de recharger/créditer les clés API puis réessayer.'
          : 'Service IA temporairement saturé, réessaie dans quelques secondes',
        details: error.message
      });
    }

    res.status(500).json({
      error: 'Erreur lors de la génération de la réponse',
      details: error.message
    });
  }
});

export default router;
