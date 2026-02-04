
import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { Mistral } from '@mistralai/mistralai';
import { getNextMistralKey } from '../config/mistral.js';

const router = express.Router();

// AI Chat endpoint
router.post('/chat', authenticateToken, async (req, res) => {
  try {
    const { message, courseContext, conversationHistory } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message requis' });
    }

    // Build context for AI
    let contextPrompt = `Tu es un assistant pédagogique IA expert, bienveillant et professionnel. Tu aides les étudiants à comprendre leur cours avec des explications claires et structurées.

CONTEXTE DU COURS:
`;

    if (courseContext) {
      if (courseContext.courseTitle) {
        contextPrompt += `📚 Titre du cours: ${courseContext.courseTitle}\n`;
      }
      if (courseContext.moduleTitle) {
        contextPrompt += `📖 Module actuel: ${courseContext.moduleTitle}\n`;
      }
      if (courseContext.stepTitle) {
        contextPrompt += `📍 Étape actuelle: ${courseContext.stepTitle}\n`;
      }
      if (courseContext.content) {
        contextPrompt += `\n📋 Contenu de la leçon:\n${courseContext.content}\n`;
      }
      if (courseContext.exercises) {
        contextPrompt += `\n💪 Exercices:\n${JSON.stringify(courseContext.exercises, null, 2)}\n`;
      }
    }

    contextPrompt += `\n✨ INSTRUCTIONS DE FORMATAGE - TRÈS IMPORTANT:

1. STRUCTURE TES RÉPONSES:
   - Commence par une introduction claire et accueillante
   - Utilise des paragraphes courts et aérés (2-3 lignes max)
   - Sépare les idées avec des sauts de ligne
   - Termine par un résumé ou une conclusion

2. UTILISE DES ÉMOJIS PERTINENTS:
   - 💡 Pour les idées clés
   - ✅ Pour les points importants
   - 📌 Pour les rappels
   - 🎯 Pour les objectifs
   - ⚠️ Pour les avertissements
   - 💪 Pour les encouragements
   - 🔍 Pour les détails
   - 📝 Pour les exemples

3. FORMATE LE TEXTE:
   - Utilise des **gras** pour les mots-clés importants
   - Utilise des listes à puces pour énumérer
   - Utilise des numéros pour les étapes
   - Ajoute des espaces entre les sections

4. STYLE D'ÉCRITURE:
   - Sois chaleureux et encourageant
   - Utilise un ton professionnel mais accessible
   - Évite le jargon technique excessif
   - Explique les concepts complexes simplement
   - Donne des exemples concrets

5. CONTENU:
   - Base tes réponses sur le contenu du cours fourni
   - Si la question sort du contexte, rappelle gentiment le sujet
   - Utilise des analogies pour faciliter la compréhension
   - Propose des exercices pratiques si pertinent
   - Encourage l'étudiant dans sa progression

EXEMPLE DE RÉPONSE BIEN FORMATÉE:

"Excellente question ! 😊

💡 **Concept principal**
[Explication claire en 2-3 lignes]

📌 **Points importants à retenir:**
• Premier point clé
• Deuxième point clé
• Troisième point clé

🔍 **Exemple concret:**
[Un exemple pratique et facile à comprendre]

✅ **En résumé:**
[Récapitulatif en 1-2 lignes]

💪 Continue comme ça, tu progresses bien !"

HISTORIQUE DE CONVERSATION:`;

    // Add conversation history
    if (conversationHistory && conversationHistory.length > 0) {
      conversationHistory.forEach(msg => {
        const role = msg.role === 'user' ? '👤 Étudiant' : '🤖 Assistant';
        contextPrompt += `\n${role}: ${msg.content}`;
      });
    }

    contextPrompt += `\n\n👤 Étudiant: ${message}\n\n🤖 Assistant (réponds de manière structurée, professionnelle et avec des émojis):`;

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
