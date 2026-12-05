/**
 * aiOllamaRoutes.js
 * Routes IA Ollama (qwen3:8b) pour Yann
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
import { getAiHealthDetails, OLLAMA_MODEL, OLLAMA_BASE_URL, callOllama } from '../../config/ollama.js';
import { supabase } from '../../config/supabase.js';

const router = express.Router();

// Limite simple par membre : 20 demandes d'IA par minute (le modèle est partagé).
const quota = new Map();
function limiteIA(req, res, next) {
  const k = String(req.user?.userId || req.ip);
  const now = Date.now();
  const l = (quota.get(k) || []).filter((t) => now - t < 60_000);
  if (l.length >= 20) return res.status(429).json({ error: 'Trop de demandes à l’assistant. Réessayez dans une minute.' });
  l.push(now);
  quota.set(k, l);
  next();
}

const nettoyer = (t) => String(t || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^["'«»\s]+|["'«»\s]+$/g, '').trim();

/** Consignes de réécriture proposées dans la création (publication, Moment, Reel, Combiné, bio, message). */
const MODES = {
  ameliorer: 'Améliore ce texte : plus clair, plus fluide, sans changer le sens ni la langue.',
  corriger: 'Corrige uniquement l’orthographe, la grammaire et la ponctuation. Ne change ni le style ni le sens.',
  raccourcir: 'Raccourcis ce texte d’environ moitié en gardant l’essentiel.',
  developper: 'Développe ce texte (environ deux fois plus long) en restant naturel et fidèle à l’idée.',
  pro: 'Réécris ce texte sur un ton professionnel et soigné.',
  fun: 'Réécris ce texte sur un ton chaleureux et enjoué, avec un ou deux émojis pertinents.',
  accrocheur: 'Réécris ce texte pour qu’il soit accrocheur dès la première phrase, comme une bonne publication de réseau social.',
  anglais: 'Traduis ce texte en anglais naturel.',
  francais: 'Traduis ce texte en français naturel.',
};

/**
 * POST /api/ai/ollama/rewrite  { text, mode }
 * Réécrit un texte selon un mode ; 503 si l'IA est indisponible (le client garde le texte).
 */
router.post('/rewrite', authenticateToken, limiteIA, async (req, res) => {
  const text = String(req.body?.text || '').trim().slice(0, 4000);
  const mode = String(req.body?.mode || 'ameliorer');
  if (!text) return res.status(400).json({ error: 'Écrivez d’abord un texte.' });
  if (!MODES[mode]) return res.status(400).json({ error: 'Mode inconnu.' });
  try {
    const prompt = `Tu es l'assistant d'écriture de Yann, un réseau social africain.
${MODES[mode]}
Garde les mentions (@pseudo), les hashtags (#mot) et les liens tels quels.
Réponds UNIQUEMENT avec le texte final, sans guillemets ni explication.

Texte :
${text}`;
    const out = nettoyer(await callOllama(prompt, { temperature: mode === 'corriger' ? 0.1 : 0.6, max_tokens: 900 }));
    if (!out) throw new Error('réponse vide');
    res.json({ text: out, mode });
  } catch (err) {
    console.warn('[AI/ollama] rewrite :', err.message);
    res.status(503).json({ error: 'L’assistant est indisponible pour le moment.' });
  }
});

/**
 * POST /api/ai/ollama/generate  { topic, kind }
 * Rédige un premier jet (publication, légende de Moment/Reel, bio) à partir d'une idée.
 */
router.post('/generate', authenticateToken, limiteIA, async (req, res) => {
  const topic = String(req.body?.topic || '').trim().slice(0, 600);
  const kind = ['post', 'moment', 'reel', 'bio', 'combine'].includes(req.body?.kind) ? req.body.kind : 'post';
  if (!topic) return res.status(400).json({ error: 'Décrivez votre idée en quelques mots.' });
  const consignes = {
    post: 'une publication de 2 à 4 phrases, engageante, avec au plus 3 hashtags à la fin',
    moment: 'une légende très courte (une phrase) pour un Moment éphémère',
    reel: 'une légende de vidéo courte et accrocheuse, avec 2 ou 3 hashtags',
    bio: 'une bio de profil de moins de 150 caractères, à la première personne',
    combine: 'un titre court puis une introduction de 2 phrases pour une série de contenus',
  };
  try {
    const out = nettoyer(await callOllama(`Tu es l'assistant d'écriture de Yann, un réseau social africain. Rédige en français ${consignes[kind]} à partir de cette idée : ${topic}
Réponds UNIQUEMENT avec le texte final.`, { temperature: 0.8, max_tokens: 500 }));
    if (!out) throw new Error('réponse vide');
    res.json({ text: out, kind });
  } catch (err) {
    console.warn('[AI/ollama] generate :', err.message);
    res.status(503).json({ error: 'L’assistant est indisponible pour le moment.' });
  }
});

/**
 * POST /api/ai/ollama/smart-replies  { message }
 * Trois réponses courtes proposées sous un message reçu.
 */
router.post('/smart-replies', authenticateToken, limiteIA, async (req, res) => {
  const message = String(req.body?.message || '').trim().slice(0, 1000);
  if (!message) return res.json({ replies: [] });
  try {
    const raw = nettoyer(await callOllama(`Propose exactement trois réponses très courtes (moins de 8 mots chacune), naturelles et variées, en français, à ce message reçu sur une messagerie : "${message}"
Réponds avec une réponse par ligne, sans numéro ni guillemets.`, { temperature: 0.7, max_tokens: 120 }));
    const replies = raw.split('\n').map((l) => l.replace(/^[-*\d.)\s]+/, '').trim()).filter((l) => l && l.length <= 80).slice(0, 3);
    res.json({ replies });
  } catch {
    res.json({ replies: [] });
  }
});

// ─────────────────────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/ai/ollama/health
 * Vérifie que le moteur IA open-source (Ollama auto-hébergé ou fallback) est disponible
 */
router.get('/health', async (req, res) => {
  try {
    const details = await getAiHealthDetails();
    res.json({
      status: details.ok ? 'ok' : 'unreachable',
      model: details.activeProvider?.model || OLLAMA_MODEL,
      provider: details.activeProvider?.id || null,
      baseUrl: OLLAMA_BASE_URL || null,
      ...details,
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
