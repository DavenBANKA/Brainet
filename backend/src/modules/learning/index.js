/**
 * Module Learning — analytics, statistiques, gamification, badges,
 * recommandations et constellation (graphe d'apprentissage social).
 *
 * Encapsule la surface HTTP du domaine. Les services restent (pour l'instant)
 * dans `src/services/` et migreront ici avec leurs consommateurs.
 */
import analyticsRoutes from './analyticsRoutes.js';
import statsRoutes from './statsRoutes.js';
import gamificationRoutes from './gamificationRoutes.js';
import badgeRoutes from './badgeRoutes.js';
import recommendationRoutes from './recommendationRoutes.js';
import constellationRoutes from './constellationRoutes.js';

/** Monte toutes les routes du domaine learning sur l'app Express. */
export function registerLearningRoutes(app) {
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/gamification', gamificationRoutes);
  app.use('/api/badges', badgeRoutes);
  app.use('/api/recommendations', recommendationRoutes);
  app.use('/api/constellation', constellationRoutes);
}
