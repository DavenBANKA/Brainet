/**
 * Barrel de la couche platform — dépendances transversales, sans logique métier.
 *
 *   import { supabase, logger, config, authenticateToken } from '../platform/index.js';
 */
export { supabase, getPgPool } from './db.js';
export { logger, moduleLogger } from './logger.js';
export { config, assertConfig } from './config.js';
export {
  authenticateToken,
  optionalAuth,
  requireSuperAdmin,
  requireOrganization,
  requireStudent,
  generateToken,
} from './auth.js';
