/**
 * Authentification / autorisation partagée (platform).
 *
 * Réexporte le middleware JWT existant. Point d'entrée unique pour le nouveau
 * code des modules ; l'implémentation reste `middleware/auth.js` le temps de la
 * migration (9 importeurs historiques encore branchés dessus).
 */
export {
  authenticateToken,
  optionalAuth,
  requireSuperAdmin,
  requireOrganization,
  requireStudent,
  generateToken,
} from '../middleware/auth.js';
