/**
 * recommendationRoutes.js
 * Routes API pour le système de recommandation IA Brainet
 * Montées sous : /api/recommendations
 */

import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import {
  getPersonalizedFeed,
  getSuggestionsByType,
  generateSuggestionPattern,
  getUserProfile,
} from '../../services/recommendationService.js';

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// FEED PERSONNALISÉ AVEC SUGGESTIONS IA
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/recommendations/feed
 * Récupère le feed personnalisé avec suggestions IA injectées
 * Query: offset, limit (default: 20)
 */
router.get('/feed', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.uid || req.user.id;
    const userType = req.user.role === 'organization' ? 'organization' : 'student';
    const offset = parseInt(req.query.offset) || 0;
    const limit = parseInt(req.query.limit) || 20;

    const result = await getPersonalizedFeed(userId, userType, offset, limit);
    res.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Recommendations] feed error:', err.message);
    res.status(500).json({
      success: false,
      error: err.message,
      posts: [],
      suggestions: [],
    });
  }
});

// ─────────────────────────────────────────────────────────────
// SUGGESTIONS SPÉCIFIQUES PAR TYPE
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/recommendations/:type
 * Récupère des suggestions pour un type spécifique
 * Types: 'reel', 'space', 'community'
 */
router.get('/:type', authenticateToken, async (req, res) => {
  try {
    const { type } = req.params;
    const userId = req.user.uid || req.user.id;
    const userType = req.user.role === 'organization' ? 'organization' : 'student';
    const limit = parseInt(req.query.limit) || 10;

    const validTypes = ['reel', 'space', 'community'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Type invalide. Options: reel, space, community',
        items: [],
      });
    }

    const items = await getSuggestionsByType(userId, userType, type, limit);
    res.json({
      success: true,
      type,
      items,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Recommendations] suggestions error:', err.message);
    res.status(500).json({
      success: false,
      error: err.message,
      items: [],
    });
  }
});

// ─────────────────────────────────────────────────────────────
// PATTERN DE SUGGESTION DE L'UTILISATEUR
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/recommendations/pattern
 * Récupère le pattern de suggestion actuel de l'utilisateur
 */
router.get('/pattern', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.uid || req.user.id;
    const userType = req.user.role === 'organization' ? 'organization' : 'student';

    const userProfile = await getUserProfile(userId, userType);
    if (!userProfile) {
      return res.status(404).json({
        success: false,
        error: 'Profil utilisateur non trouvé',
        pattern: null,
      });
    }

    const pattern = await generateSuggestionPattern(userProfile);
    res.json({
      success: true,
      pattern,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Recommendations] pattern error:', err.message);
    res.status(500).json({
      success: false,
      error: err.message,
      pattern: null,
    });
  }
});

// ─────────────────────────────────────────────────────────────
// METTRE À JOUR LE PATTERN DE SUGGESTION
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/recommendations/pattern/refresh
 * Force la régénération du pattern de suggestion
 */
router.post('/pattern/refresh', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.uid || req.user.id;
    const userType = req.user.role === 'organization' ? 'organization' : 'student';

    const userProfile = await getUserProfile(userId, userType);
    if (!userProfile) {
      return res.status(404).json({
        success: false,
        error: 'Profil utilisateur non trouvé',
        pattern: null,
      });
    }

    const pattern = await generateSuggestionPattern(userProfile);
    res.json({
      success: true,
      pattern,
      refreshed: true,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Recommendations] pattern refresh error:', err.message);
    res.status(500).json({
      success: false,
      error: err.message,
      pattern: null,
    });
  }
});

export default router;