// Outils sociaux : rédaction, recommandations et modération.
import aiOllamaRoutes from './aiOllamaRoutes.js';
export function registerAiRoutes(app) {
  app.use('/api/ai/ollama', aiOllamaRoutes);
}
