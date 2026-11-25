/**
 * Module membre : à enregistrer AVANT les modules historiques, car certains
 * chemins partagent un préfixe (/api/auth, /api/messages, /api/social).
 */
import meRoutes from './meRoutes.js';
import { authRouter as identityAuthRoutes, meIdentityRouter } from './identityRoutes.js';
import passwordRoutes from './passwordRoutes.js';
import reportRoutes from './reportRoutes.js';
import groupRoutes from './groupRoutes.js';
import combinedRoutes from './combinedRoutes.js';
import messagesRoutes from './messagesRoutes.js';
import { memberRequestContext } from './requestContext.js';
import consentRoutes from './consentRoutes.js';

export function registerMemberRoutes(app) {
  app.use(memberRequestContext);
  app.use('/api/me/identities', meIdentityRouter);
  app.use('/api/me', meRoutes);
  app.use('/api/auth', identityAuthRoutes);
  app.use('/api/auth', passwordRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/groups', groupRoutes);
  app.use('/api/social/combined', combinedRoutes);
  app.use('/api/messages', messagesRoutes);
  app.use('/api/consents', consentRoutes);
}
