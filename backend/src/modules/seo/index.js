/**
 * Module SEO — Open Graph des posts, sitemaps dynamiques, génération d'OG images.
 *
 * Montages particuliers (préservés à l'identique) :
 *   - postOpenGraph & sitemap : montés à la racine (pas de préfixe /api).
 *   - ogImage : monté sous /api.
 */
import postOpenGraphRoutes from './postOpenGraphRoutes.js';
import sitemapRoutes from './sitemapRoutes.js';
import ogImageRoutes from './ogImageRoutes.js';

/** Monte les routes du domaine SEO (ordre et préfixes identiques à l'origine). */
export function registerSeoRoutes(app) {
  app.use(postOpenGraphRoutes);
  app.use(sitemapRoutes);
  app.use('/api', ogImageRoutes);
}
