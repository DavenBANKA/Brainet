/**
 * aiService.js
 * Client frontend pour les APIs IA Ollama (qwen3:8b) de Brainet
 * Base : /api/ai/ollama
 */

import axios from 'axios';

const BASE = '/api/ai/ollama';

// Utilitaire pour les appels avec gestion d'erreur silencieuse
async function safePost(url, data, fallback = null) {
  try {
    const res = await axios.post(url, data);
    return res.data;
  } catch (err) {
    console.warn(`[aiService] ${url} failed:`, err?.response?.data?.error || err.message);
    return fallback;
  }
}

async function safeGet(url, fallback = null) {
  try {
    const res = await axios.get(url);
    return res.data;
  } catch (err) {
    console.warn(`[aiService] ${url} failed:`, err?.response?.data?.error || err.message);
    return fallback;
  }
}

// ─────────────────────────────────────────────────────────────
// HEALTH
// ─────────────────────────────────────────────────────────────

export async function checkAIHealth() {
  return safeGet(`${BASE}/health`, { status: 'unreachable' });
}

// ─────────────────────────────────────────────────────────────
// SUGGESTIONS DE CONTENU
// ─────────────────────────────────────────────────────────────

/**
 * @param {string} partialContent  Texte partiel
 * @param {string} postType        'post' | 'memo' | 'reel' | 'moment'
 * @param {string} userContext     Infos contextuelles optionnelles
 * @returns {Promise<string[]>}
 */
export async function suggestPostContent(partialContent = '', postType = 'post', userContext = '') {
  const result = await safePost(`${BASE}/suggest-post`, { partialContent, postType, userContext }, { suggestions: [] });
  return result?.suggestions || [];
}

// ─────────────────────────────────────────────────────────────
// AMÉLIORATION DE TEXTE
// ─────────────────────────────────────────────────────────────

/**
 * @param {string} text
 * @param {string} tone  'professional' | 'casual' | 'academic' | 'inspiring'
 * @returns {Promise<string>}
 */
export async function improveText(text, tone = 'casual') {
  if (!text?.trim()) return text;
  const result = await safePost(`${BASE}/improve-text`, { text, tone }, { improved: text });
  return result?.improved || text;
}

// ─────────────────────────────────────────────────────────────
// GÉNÉRATION DE HASHTAGS
// ─────────────────────────────────────────────────────────────

/**
 * @param {string} content
 * @param {number} count
 * @returns {Promise<string[]>}
 */
export async function generateHashtags(content, count = 5) {
  if (!content?.trim()) return [];
  const result = await safePost(`${BASE}/hashtags`, { content, count }, { hashtags: [] });
  return result?.hashtags || [];
}

// ─────────────────────────────────────────────────────────────
// RÉSUMÉ DU FEED
// ─────────────────────────────────────────────────────────────

/**
 * @param {string} userId
 * @param {string} userType
 * @returns {Promise<string>}
 */
export async function getFeedSummary(userId, userType = 'student') {
  const result = await safeGet(`${BASE}/feed-summary/${userId}?userType=${userType}`, { summary: '' });
  return result?.summary || '';
}

// ─────────────────────────────────────────────────────────────
// LÉGENDES STORY
// ─────────────────────────────────────────────────────────────

/**
 * @param {string} mediaType  'image' | 'video'
 * @param {string} context
 * @returns {Promise<string[]>}
 */
export async function generateStoryCaptions(mediaType = 'image', context = '') {
  const result = await safePost(`${BASE}/story-caption`, { mediaType, context }, { captions: [] });
  return result?.captions || [];
}

// ─────────────────────────────────────────────────────────────
// POURQUOI SUIVRE
// ─────────────────────────────────────────────────────────────

/**
 * @param {object} profile     { name, bio, headline }
 * @param {object} userProfile { name }
 * @returns {Promise<string>}
 */
export async function getWhyFollow(profile, userProfile = {}) {
  const result = await safePost(`${BASE}/why-follow`, { profile, userProfile }, { reason: '' });
  return result?.reason || '';
}

// ─────────────────────────────────────────────────────────────
// ANALYSE DE SENTIMENT
// ─────────────────────────────────────────────────────────────

/**
 * @param {string} content
 * @returns {Promise<{sentiment: string, score: number}>}
 */
export async function analyzeSentiment(content) {
  const result = await safePost(`${BASE}/sentiment`, { content }, { sentiment: 'neutral', score: 50 });
  return result || { sentiment: 'neutral', score: 50 };
}

const aiService = {
  checkAIHealth,
  suggestPostContent,
  improveText,
  generateHashtags,
  getFeedSummary,
  generateStoryCaptions,
  getWhyFollow,
  analyzeSentiment,
};

export default aiService;
