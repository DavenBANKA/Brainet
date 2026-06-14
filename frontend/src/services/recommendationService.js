/**
 * recommendationService.js
 * Client frontend pour les API de recommandation IA Brainet
 */

import axios from 'axios';

const BASE = '/api/recommendations';

// ─────────────────────────────────────────────────────────────
// FEED PERSONNALISÉ
// ─────────────────────────────────────────────────────────────

/**
 * Récupère le feed personnalisé avec suggestions IA
 * @param {number} offset
 * @param {number} limit
 * @returns {Promise<{success: boolean, posts: [], suggestions: [], pattern: {}}>}
 */
export async function getPersonalizedFeed(offset = 0, limit = 20) {
  try {
    const response = await axios.get(`${BASE}/feed`, {
      params: { offset, limit },
    });
    return response.data;
  } catch (err) {
    console.error('[recommendationService] getPersonalizedFeed error:', err?.response?.data?.error || err.message);
    // Fallback: retourner structure vide
    return {
      success: false,
      posts: [],
      suggestions: [],
      pattern: null,
    };
  }
}

// ─────────────────────────────────────────────────────────────
// SUGGESTIONS SPÉCIFIQUES
// ─────────────────────────────────────────────────────────────

/**
 * Récupère des suggestions pour un type spécifique
 * @param {string} type  'reel' | 'space' | 'community'
 * @param {number} limit
 * @returns {Promise<{success: boolean, type: string, items: []}>}
 */
export async function getSuggestionsByType(type, limit = 10) {
  try {
    const response = await axios.get(`${BASE}/${type}`, {
      params: { limit },
    });
    return response.data;
  } catch (err) {
    console.error(`[recommendationService] getSuggestionsByType(${type}) error:`, err?.response?.data?.error || err.message);
    return {
      success: false,
      type,
      items: [],
    };
  }
}

// ─────────────────────────────────────────────────────────────
// PATTERN DE SUGGESTION
// ─────────────────────────────────────────────────────────────

/**
 * Récupère le pattern de suggestion de l'utilisateur
 * @returns {Promise<{success: boolean, pattern: {}}>}
 */
export async function getSuggestionPattern() {
  try {
    const response = await axios.get(`${BASE}/pattern`);
    return response.data;
  } catch (err) {
    console.error('[recommendationService] getSuggestionPattern error:', err?.response?.data?.error || err.message);
    return {
      success: false,
      pattern: null,
    };
  }
}

/**
 * Force la régénération du pattern de suggestion
 * @returns {Promise<{success: boolean, pattern: {}, refreshed: boolean}>}
 */
export async function refreshSuggestionPattern() {
  try {
    const response = await axios.post(`${BASE}/pattern/refresh`);
    return response.data;
  } catch (err) {
    console.error('[recommendationService] refreshSuggestionPattern error:', err?.response?.data?.error || err.message);
    return {
      success: false,
      pattern: null,
      refreshed: false,
    };
  }
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Fusionne les posts et suggestions en un seul feed pour l'affichage
 */
export function mergeFeedItems(posts, suggestions, pattern) {
  if (!suggestions || !suggestions.length) {
    return posts.map(post => ({ type: 'post', data: post }));
  }

  const merged = [];
  let postIndex = 0;

  // Créer une map des suggestions par type pour un accès rapide
  const suggestionMap = {
    reel: suggestions.filter(s => s.suggestionType === 'reel'),
    space: suggestions.filter(s => s.suggestionType === 'space'),
    community: suggestions.filter(s => s.suggestionType === 'community'),
  };

  const patternToUse = pattern || {
    reelInterval: 10,
    spaceInterval: 20,
    communityInterval: 15,
    mixStrategy: 'random',
  };

  // Les 5 premiers posts sont toujours normaux
  for (let i = 0; i < Math.min(5, posts.length); i++) {
    merged.push({
      type: 'post',
      data: posts[postIndex++],
    });
  }

  // Ensuite, injecter les suggestions selon le pattern
  while (postIndex < posts.length) {
    const position = merged.length;

    let shouldAddSuggestion = false;
    let suggestionType = null;
    let suggestionData = null;

    // Vérifier si on doit ajouter une suggestion
    if (position % patternToUse.reelInterval === 0 && suggestionMap.reel.length > 0) {
      suggestionType = 'reel';
      suggestionData = suggestionMap.reel[Math.floor(Math.random() * suggestionMap.reel.length)];
      shouldAddSuggestion = true;
    } else if (position % patternToUse.spaceInterval === 0 && suggestionMap.space.length > 0) {
      suggestionType = 'space';
      suggestionData = suggestionMap.space[Math.floor(Math.random() * suggestionMap.space.length)];
      shouldAddSuggestion = true;
    } else if (position % patternToUse.communityInterval === 0 && suggestionMap.community.length > 0) {
      suggestionType = 'community';
      suggestionData = suggestionMap.community[Math.floor(Math.random() * suggestionMap.community.length)];
      shouldAddSuggestion = true;
    }

    if (shouldAddSuggestion && suggestionData) {
      merged.push({
        type: 'suggestion',
        suggestionType,
        data: suggestionData,
        reason: suggestionData.reason || 'Recommandé pour vous par Brainet AI',
      });
    }

    // Ajouter le post suivant
    if (postIndex < posts.length) {
      merged.push({
        type: 'post',
        data: posts[postIndex++],
      });
    }
  }

  return merged;
}

const recommendationService = {
  getPersonalizedFeed,
  getSuggestionsByType,
  getSuggestionPattern,
  refreshSuggestionPattern,
  mergeFeedItems,
};

export default recommendationService;