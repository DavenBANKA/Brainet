/**
 * Module Identity — authentification, organisations, super-admin, système.
 *
 * Encapsule la surface HTTP du domaine : le bootstrap appelle simplement
 * `registerIdentityRoutes(app)` au lieu de connaître chaque sous-route.
 * Les services restent (pour l'instant) dans `src/services/` et sont partagés
 * avec d'autres modules ; ils migreront ici quand leurs consommateurs migreront.
 */
import authRoutes from './authRoutes.js';
import organizationRoutes from './organizationRoutes.js';
import superAdminRoutes from './superAdminRoutes.js';
import systemRoutes from './systemRoutes.js';

/** Monte toutes les routes du domaine identity sur l'app Express. */
export function registerIdentityRoutes(app) {
  app.use('/api/auth', authRoutes);
  app.use('/api/organization', organizationRoutes);
  app.use('/api/admin', superAdminRoutes);
  app.use('/api/system', systemRoutes);
}
