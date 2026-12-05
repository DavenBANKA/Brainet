/**
 * Module Social — fil d'actualité, favoris, flux temps réel, recherche,
 * annonces et retours utilisateurs.
 */
import recommendationRoutes from './recommendationRoutes.js';
import constellationRoutes from './constellationRoutes.js';
import referralRoutes from './referralRoutes.js';
import socialRoutes from './socialRoutes.js';
import favoritesRoutes from './favoritesRoutes.js';
import feedbackRoutes from './feedbackRoutes.js';
import announcementRoutes from './announcementRoutes.js';
import fluxRoutes from './fluxRoutes.js';
import searchRoutes from './searchRoutes.js';
import memberRoutes from './memberRoutes.js';
import realtimeRoutes from './realtimeRoutes.js';
import rtcRoutes from './rtcRoutes.js';
import { ntnRouter, mediaRouter } from '../ntn/ntnRoutes.js';

/** Monte les routes du domaine social (ordre identique au server.js d'origine). */
export function registerSocialRoutes(app) {
  app.use('/api/ntn', ntnRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/realtime', realtimeRoutes);
  app.use('/api/rtc', rtcRoutes);
  app.use('/api/recommendations', recommendationRoutes);
  app.use('/api/constellation', constellationRoutes);
  app.use('/api/referrals', referralRoutes);
  app.use('/api/social/explore', searchRoutes);
  app.use('/api/social', socialRoutes);
  app.use('/api/favorites', favoritesRoutes);
  app.use('/api/feedbacks', feedbackRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/flux', fluxRoutes);
  app.use('/api/social/search', searchRoutes);
  app.use('/api/member', memberRoutes);
}
