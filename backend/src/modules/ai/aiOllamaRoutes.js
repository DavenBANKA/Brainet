/**
 * aiOllamaRoutes.js
 * Routes IA Ollama (qwen3:8b) pour Brainet
 * Montées sous : /api/ai/ollama
 */

import express from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import {
  suggestPostContent,
  improveText,
  generateHashtags,
  moderateContent,
  summarizeFeed,
  scorePostsForUser,
  generateStoryCaption,
  whyFollow,
  analyzeSentiment,
} from '../../services/ollamaService.js';
import { checkOllamaHealth, OLLAMA_MODEL, OLLAMA_BASE_URL } from '../../config/ollama.js';
import { supabase } from '../../config/supabase.js';

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/ai/ollama/health
 * Vérifie que Ollama est accessible
 */
router.get('/health', async (req, res) => {
  try {
    const ok = await checkOllamaHealth();
    res.json({
      status:  ok ? 'ok' : 'unreachable',
      model:   OLLAMA_MODEL,
      baseUrl: OLLAMA_BASE_URL,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// SUGGESTIONS DE CONTENU
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/suggest-post
 * Suggestions de contenu pendant la rédaction d'un post
 * Body: { partialContent, postType, userContext }
 */
router.post('/suggest-post', authenticateToken, async (req, res) => {
  try {
    const { partialContent = '', postType = 'post', userContext = '' } = req.body;
    const suggestions = await suggestPostContent(partialContent, postType, userContext);
    res.json({ suggestions });
  } catch (err) {
    console.error('[AI/ollama] suggest-post error:', err.message);
    res.status(500).json({ error: err.message, suggestions: [] });
  }
});

// ─────────────────────────────────────────────────────────────
// AMÉLIORATION DE TEXTE
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/improve-text
 * Améliore un texte existant
 * Body: { text, tone }  tone: 'professional' | 'casual' | 'academic' | 'inspiring'
 */
router.post('/improve-text', authenticateToken, async (req, res) => {
  try {
    const { text, tone = 'casual' } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'text requis' });

    const improved = await improveText(text, tone);
    res.json({ improved, original: text });
  } catch (err) {
    console.error('[AI/ollama] improve-text error:', err.message);
    res.status(500).json({ error: err.message, improved: req.body.text });
  }
});

// ─────────────────────────────────────────────────────────────
// HASHTAGS
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/hashtags
 * Génère des hashtags pour un contenu
 * Body: { content, count }
 */
router.post('/hashtags', authenticateToken, async (req, res) => {
  try {
    const { content, count = 5 } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'content requis' });

    const hashtags = await generateHashtags(content, count);
    res.json({ hashtags });
  } catch (err) {
    console.error('[AI/ollama] hashtags error:', err.message);
    res.status(500).json({ error: err.message, hashtags: [] });
  }
});

// ─────────────────────────────────────────────────────────────
// MODÉRATION
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/moderate
 * Analyse la modération d'un contenu
 * Body: { content }
 */
router.post('/moderate', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.json({ flagged: false, score: 0, reasons: [] });

    const result = await moderateContent(content);
    res.json(result);
  } catch (err) {
    console.error('[AI/ollama] moderate error:', err.message);
    res.json({ flagged: false, score: 0, reasons: [], error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// RÉSUMÉ DU FEED
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/ai/ollama/feed-summary/:userId
 * Résumé intelligent du feed pour un utilisateur
 */
router.get('/feed-summary/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { userType = 'student' } = req.query;

    // Récupérer les derniers posts du feed
    const { data: recentPosts } = await supabase
      .from('social_posts')
      .select('content, author_id, author_type, likes_count, media_type')
      .is('deleted_at', null)
      .neq('media_type', 'reel')
      .neq('media_type', 'moment')
      .order('created_at', { ascending: false })
      .limit(15);

    // Récupérer le profil de l'utilisateur
    let userName = 'Utilisateur';
    try {
      const table = userType === 'organization' ? 'organizations' : 'students';
      const nameCol = userType === 'organization' ? 'name' : 'first_name';
      const { data: profile } = await supabase
        .from(table)
        .select(nameCol)
        .eq('uid', userId)
        .maybeSingle();
      if (profile) {
        userName = userType === 'organization' ? profile.name : profile.first_name || 'Utilisateur';
      }
    } catch { /* silencieux */ }

    const summary = await summarizeFeed(recentPosts || [], userName);
    res.json({ summary, postsAnalyzed: (recentPosts || []).length });
  } catch (err) {
    console.error('[AI/ollama] feed-summary error:', err.message);
    res.status(500).json({ error: err.message, summary: '' });
  }
});

// ─────────────────────────────────────────────────────────────
// LÉGENDES STORY
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/story-caption
 * Génère des légendes pour une story/moment
 * Body: { mediaType, context }
 */
router.post('/story-caption', authenticateToken, async (req, res) => {
  try {
    const { mediaType = 'image', context = '' } = req.body;
    const captions = await generateStoryCaption(mediaType, context);
    res.json({ captions });
  } catch (err) {
    console.error('[AI/ollama] story-caption error:', err.message);
    res.status(500).json({ error: err.message, captions: [] });
  }
});

// ─────────────────────────────────────────────────────────────
// SUGGESTIONS DE PROFILS (WHY FOLLOW)
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/why-follow
 * Explique pourquoi suivre un profil
 * Body: { profile, userProfile }
 */
router.post('/why-follow', authenticateToken, async (req, res) => {
  try {
    const { profile = {}, userProfile = {} } = req.body;
    const reason = await whyFollow(profile, userProfile);
    res.json({ reason });
  } catch (err) {
    console.error('[AI/ollama] why-follow error:', err.message);
    res.status(500).json({ error: err.message, reason: '' });
  }
});

// ─────────────────────────────────────────────────────────────
// ANALYSE DE SENTIMENT
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/sentiment
 * Analyse le sentiment d'un texte
 * Body: { content }
 */
router.post('/sentiment', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.json({ sentiment: 'neutral', score: 50 });

    const result = await analyzeSentiment(content);
    res.json(result);
  } catch (err) {
    console.error('[AI/ollama] sentiment error:', err.message);
    res.json({ sentiment: 'neutral', score: 50 });
  }
});

// ─────────────────────────────────────────────────────────────
// FEED PERSONNALISÉ (scoring IA)
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/ai/ollama/rank-feed
 * Réordonne des posts selon la pertinence pour l'utilisateur
 * Body: { posts, userProfile }
 */
router.post('/rank-feed', authenticateToken, async (req, res) => {
  try {
    const { posts = [], userProfile = {} } = req.body;
    if (!posts.length) return res.json({ posts: [] });

    const ranked = await scorePostsForUser(posts, userProfile);
    res.json({ posts: ranked });
  } catch (err) {
    console.error('[AI/ollama] rank-feed error:', err.message);
    res.status(500).json({ error: err.message, posts: req.body.posts || [] });
  }
});

export default router;
