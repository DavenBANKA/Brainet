/**
 * Module Social — fil d'actualité, favoris, flux temps réel, recherche,
 * annonces et retours utilisateurs.
 */
import socialRoutes from './socialRoutes.js';
import favoritesRoutes from './favoritesRoutes.js';
import feedbackRoutes from './feedbackRoutes.js';
import announcementRoutes from './announcementRoutes.js';
import fluxRoutes from './fluxRoutes.js';
import searchRoutes from './searchRoutes.js';

/** Monte les routes du domaine social (ordre identique au server.js d'origine). */
export function registerSocialRoutes(app) {
  app.use('/api/social', socialRoutes);
  app.use('/api/favorites', favoritesRoutes);
  app.use('/api/feedbacks', feedbackRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/flux', fluxRoutes);
  app.use('/api/social/search', searchRoutes);
}
