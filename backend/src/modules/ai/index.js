/**
 * Module AI — orchestration des couches d'intelligence artificielle.
 *   - aiChat  : tuteur pédagogique (Mistral Cloud)
 *   - aiOllama: outils sociaux autonomes (Ollama local)
 */
import aiChatRoutes from './aiChatRoutes.js';
import aiOllamaRoutes from './aiOllamaRoutes.js';

/** Monte les routes du domaine AI (ordre identique au server.js d'origine). */
export function registerAiRoutes(app) {
  app.use('/api/ai', aiChatRoutes);
  app.use('/api/ai/ollama', aiOllamaRoutes);
}
