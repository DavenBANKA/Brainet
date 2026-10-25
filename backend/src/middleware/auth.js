/**
 * Authentification / autorisation (JWT interne + ID tokens Firebase vérifiés).
 *
 * Deux familles de tokens sont acceptées :
 *   1. JWT interne signé par le serveur (organisations, super-admins, étudiants
 *      inscrits par email/mot de passe) — vérifié avec JWT_SECRET.
 *   2. ID token Firebase (étudiants Google/Firebase) — vérifié
 *      CRYPTOGRAPHIQUEMENT via firebase-admin (`verifyIdToken`).
 *
 * ⚠️ Il n'y a plus de repli `jwt.decode()` non vérifié : un token dont la
 * signature n'est pas validée est rejeté.
 */
import jwt from 'jsonwebtoken';
import { config } from '../platform/config.js';
import { verifyFirebaseToken } from '../platform/firebaseAdmin.js';
import { logger } from '../platform/logger.js';
import { createHash } from 'node:crypto';
import { supabase } from '../config/supabase.js';
import { findStudent } from '../platform/memberIdentity.js';
import { assertMemberSession } from '../platform/memberSessions.js';

const JWT_SECRET = config.auth.jwtSecret;
export const passwordFingerprint = (hash) => createHash('sha256').update(String(hash || '')).digest('hex');

/** Extrait le token « Bearer xxx » de l'en-tête Authorization. */
function extractToken(req) {
  const authHeader = req.headers['authorization'];
  return authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
}

/** Vérifie le token et pose req.user, ou renvoie null si invalide. */
async function resolveUser(token, allowRegistration = false) {
  // 1. JWT interne (org / admin / étudiant email-mot de passe).
  let internal;
  try {
    internal = jwt.verify(token, JWT_SECRET);
  } catch {
    /* pas un JWT interne valide → on tente Firebase */
  }
  if (internal) {
    if (internal.role === 'student') {
      const member = await findStudent(supabase, String(internal.userId), 'id,uid,password_hash,status');
      if (!member || ['banned','suspended'].includes(member.status) || internal.passwordVersion !== passwordFingerprint(member.password_hash)) {
        throw new Error('Session expirée ou révoquée.');
      }
      await assertMemberSession(internal);
    }
    return internal;
  }
  // 2. ID token Firebase (vérifié via le SDK admin).
  const decoded = await verifyFirebaseToken(token);
  const member = await findStudent(supabase, decoded.uid, 'id,uid,status');
  if ((!member && !allowRegistration) || ['banned', 'suspended'].includes(member?.status)) {
    throw new Error('Compte indisponible.');
  }
  return {
    userId: decoded.uid,
    firebaseUid: decoded.uid,
    emailVerified: decoded.email_verified === true,
    email: decoded.email || null,
    role: 'student',
    // Compat : d'anciens consommateurs lisent req.user.studentId.
    studentId: decoded.uid,
  };
}

/** Middleware : exige un token valide. */
export const authenticateToken = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Token requis' });
  }
  try {
    req.user = await resolveUser(token, req.method === 'POST' && req.originalUrl?.split('?')[0] === '/api/students/create-from-firebase');
    return next();
  } catch (err) {
    if (err?.code === 'firebase-not-configured') {
      logger.error('[auth] Token non signé par le serveur reçu, mais Firebase Admin non configuré — rejet');
    }
    return res.status(403).json({ error: 'Token invalide ou expiré' });
  }
};

/**
 * Middleware : authentification facultative. Pose req.user si un token valide
 * est fourni, mais laisse passer les requêtes anonymes (ex. flux public).
 */
export const optionalAuth = async (req, res, next) => {
  if (req.user) return next();
  const token = extractToken(req);
  if (!token) return next();
  try {
    req.user = await resolveUser(token);
  } catch {
    /* token invalide → traité comme anonyme */
  }
  return next();
};

/** Réservé aux super-administrateurs. */
export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Accès réservé aux super administrateurs' });
  }
  next();
};

export const ADMIN_ROLES = Object.freeze([
  'super_admin',
  'moderator',
  'support_manager',
  'analyst',
  'payments_manager',
  'read_only_admin',
]);

/** Autorise tout compte administratif authentifié. */
export const requireAdmin = (req, res, next) => {
  if (!req.user || !ADMIN_ROLES.includes(req.user.role)) {
    return res.status(403).json({ error: 'Accès réservé à l’administration' });
  }
  next();
};

/** Garde déclarative pour les routes réservées à certains rôles. */
export const requireAdminRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Permission administrative insuffisante' });
  }
  next();
};

/** Réservé aux organisations. */
export const requireOrganization = (req, res, next) => {
  if (!req.user || req.user.role !== 'organization') {
    return res.status(403).json({ error: 'Accès réservé aux organisations' });
  }
  next();
};

/** Réservé aux étudiants. */
export const requireStudent = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') {
    return res.status(403).json({ error: 'Accès réservé aux étudiants' });
  }
  next();
};

/** Génère un JWT interne avec rôle ('student' | 'organization' | 'super_admin'). */
export const generateToken = (userId, email, role = 'student', extraClaims = {}) => {
  return jwt.sign(
    {
      userId,
      email,
      role,
      // Garder studentId pour compatibilité avec le code existant.
      ...(role === 'student' && { studentId: userId }),
      ...extraClaims,
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};
