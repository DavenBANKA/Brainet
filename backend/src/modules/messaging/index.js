/**
 * Module Messaging — messagerie instantanée multimédia (1-à-1 et groupes).
 */
import messagingRoutes from './messagingRoutes.js';

/** Monte les routes du domaine messaging. */
export function registerMessagingRoutes(app) {
  app.use('/api/messages', messagingRoutes);
}
