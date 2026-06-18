/**
 * ollamaService.js
 * Service IA centralisé Brainet — Ollama qwen3:8b
 * 
 * Fonctionnalités :
 *  - Suggestions de contenu (posts, reels, moments)
 *  - Amélioration de texte
 *  - Génération de hashtags
 *  - Modération de contenu (silencieuse)
 *  - Résumé du feed personnalisé
 *  - Scoring de pertinence pour le feed
 *  - Suggestions de profils à suivre
 *  - Génération de légendes pour stories
 */

import { callOllama, callOllamaChat } from '../config/ollama.js';

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Parse proprement une réponse JSON d'Ollama
 * (l'IA ajoute parfois des balises ```json ```)
 */
function parseJsonSafe(raw) {
  let text = raw.trim();
  // Retirer les blocs ```json ... ``` ou ``` ... ```
  text = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
  text = text.replace(/^```\s*/, '').replace(/\s*```$/, '');
  // Retirer le mode thinking de qwen3 <think>...</think>
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  try {
    return JSON.parse(text);
  } catch {
    // Tentative de réparation : virgules en trop
    try {
      const fixed = text.replace(/,(\s*[}\]])/g, '$1');
      return JSON.parse(fixed);
    } catch {
      return null;
    }
  }
}

/**
 * Retirer les balises <think>...</think> du texte libre
 */
function cleanThinking(text) {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

// ─────────────────────────────────────────────────────────────
// 1. SUGGESTION DE CONTENU
// ─────────────────────────────────────────────────────────────

/**
 * Génère des suggestions de post en fonction du type et du contexte partiel
 * @param {string} partialContent  Début de texte tapé par l'utilisateur
 * @param {string} postType        'post' | 'memo' | 'reel' | 'moment'
 * @param {string} userContext     Informations sur l'utilisateur (optionnel)
 * @returns {Promise<string[]>}    3 suggestions
 */
async function suggestPostContent(partialContent = '', postType = 'post', userContext = '') {
  const typeLabels = {
    post:    'publication sociale',
    memo:    'note académique ou mémo personnel',
    reel:    'légende de vidéo courte (style TikTok)',
    moment:  'légende de story éphémère (style Instagram)',
    combine: 'publication combinée avec médias',
  };

  const typeLabel = typeLabels[postType] || 'publication';

  const prompt = `Tu es un assistant de création de contenu pour Brainet, un réseau social éducatif.
L'utilisateur rédige une ${typeLabel}.
${userContext ? `Contexte utilisateur : ${userContext}` : ''}
${partialContent ? `Début de texte : "${partialContent}"` : 'Pas encore de texte.'}

Génère exactement 3 suggestions de contenu engageant, court et authentique pour ce type de publication.
Réponds UNIQUEMENT avec un JSON valide, sans texte avant ou après :
{"suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]}`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.85, max_tokens: 512 });
    const parsed = parseJsonSafe(raw);
    if (parsed?.suggestions && Array.isArray(parsed.suggestions)) {
      return parsed.suggestions.slice(0, 3);
    }
    // Fallback : retourner le texte brut en suggestion unique
    const cleaned = cleanThinking(raw);
    return [cleaned].filter(Boolean);
  } catch (err) {
    console.warn('[OllamaService] suggestPostContent error:', err.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
// 2. AMÉLIORATION DE TEXTE
// ─────────────────────────────────────────────────────────────

/**
 * Améliore un texte existant (style, clarté, engagement)
 * @param {string} text
 * @param {string} tone  'professional' | 'casual' | 'academic' | 'inspiring'
 * @returns {Promise<string>}
 */
async function improveText(text, tone = 'casual') {
  if (!text?.trim()) return text;

  const toneLabels = {
    professional: 'professionnel et soigné',
    casual:       'naturel et authentique',
    academic:     'académique et structuré',
    inspiring:    'inspirant et motivant',
  };

  const toneLabel = toneLabels[tone] || 'naturel et authentique';

  const prompt = `Tu es un assistant de rédaction pour un réseau social éducatif.
Améliore ce texte pour le rendre plus ${toneLabel}, sans en changer le sens.
Garde le même niveau de longueur. Réponds UNIQUEMENT avec le texte amélioré, sans explication.

Texte original : "${text}"`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.6, max_tokens: 512 });
    return cleanThinking(raw).replace(/^["']|["']$/g, '').trim() || text;
  } catch (err) {
    console.warn('[OllamaService] improveText error:', err.message);
    return text;
  }
}

// ─────────────────────────────────────────────────────────────
// 3. GÉNÉRATION DE HASHTAGS
// ─────────────────────────────────────────────────────────────

/**
 * Génère des hashtags pertinents pour un contenu
 * @param {string} content
 * @param {number} count  Nombre de hashtags souhaités (défaut : 5)
 * @returns {Promise<string[]>}
 */
async function generateHashtags(content, count = 5) {
  if (!content?.trim()) return [];

  const prompt = `Tu es un expert des réseaux sociaux éducatifs.
Génère exactement ${count} hashtags pertinents et tendance pour ce contenu.
Les hashtags doivent être en français ou en rapport avec le domaine éducatif/professionnel.
Réponds UNIQUEMENT avec un JSON valide :
{"hashtags": ["#hashtag1", "#hashtag2", ...]}

Contenu : "${content.substring(0, 500)}"`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.7, max_tokens: 256 });
    const parsed = parseJsonSafe(raw);
    if (parsed?.hashtags && Array.isArray(parsed.hashtags)) {
      return parsed.hashtags
        .slice(0, count)
        .map(h => h.startsWith('#') ? h : `#${h}`)
        .filter(h => /^#\w+$/.test(h));
    }
    return [];
  } catch (err) {
    console.warn('[OllamaService] generateHashtags error:', err.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
// 4. MODÉRATION DE CONTENU
// ─────────────────────────────────────────────────────────────

/**
 * Analyse un contenu pour détecter les violations de la charte
 * Ne bloque PAS la publication — retourne un score et des raisons
 * @param {string} content
 * @returns {Promise<{flagged: boolean, score: number, reasons: string[], suggestion: string}>}
 */
async function moderateContent(content) {
  if (!content?.trim() || content.trim().length < 10) {
    return { flagged: false, score: 0, reasons: [], suggestion: '' };
  }

  const prompt = `Tu es un modérateur de contenu pour Brainet, un réseau social éducatif.
Analyse ce contenu et détermine s'il viole les règles suivantes :
- Langage haineux ou discriminatoire
- Contenu violent ou choquant
- Spam ou publicité non sollicitée
- Harcèlement ou intimidation
- Contenu sexuellement explicite
- Désinformation grave

Réponds UNIQUEMENT avec un JSON valide :
{
  "flagged": true/false,
  "score": 0-100,
  "reasons": ["raison 1", "raison 2"],
  "suggestion": "conseil pour améliorer le contenu si flaggé"
}

Contenu à analyser : "${content.substring(0, 1000)}"`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.1, max_tokens: 256 });
    const parsed = parseJsonSafe(raw);
    if (parsed && typeof parsed.flagged === 'boolean') {
      return {
        flagged:    parsed.flagged    || false,
        score:      parsed.score      || 0,
        reasons:    parsed.reasons    || [],
        suggestion: parsed.suggestion || '',
      };
    }
    return { flagged: false, score: 0, reasons: [], suggestion: '' };
  } catch (err) {
    console.warn('[OllamaService] moderateContent error:', err.message);
    // En cas d'erreur, on ne bloque pas
    return { flagged: false, score: 0, reasons: [], suggestion: '' };
  }
}

// ─────────────────────────────────────────────────────────────
// 5. RÉSUMÉ DU FEED PERSONNALISÉ
// ─────────────────────────────────────────────────────────────

/**
 * Génère un résumé intelligent du feed pour un utilisateur
 * @param {Array<{content: string, author: string, likes_count: number}>} recentPosts
 * @param {string} userName
 * @returns {Promise<string>}
 */
async function summarizeFeed(recentPosts, userName = 'Utilisateur') {
  if (!recentPosts?.length) return '';

  const postsText = recentPosts.slice(0, 10).map((p, i) =>
    `${i + 1}. [${p.author || 'Anonyme'}] "${(p.content || '').substring(0, 100)}" (${p.likes_count || 0} likes)`
  ).join('\n');

  const prompt = `Tu es l'IA de Brainet, un réseau social éducatif.
Génère un résumé court et dynamique du fil d'actualité pour ${userName}.
Le résumé doit être en 2-3 phrases max, mentionner les thèmes principaux et donner envie de lire.
Réponds directement avec le résumé, sans introduction.

Posts récents :
${postsText}`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.7, max_tokens: 200 });
    return cleanThinking(raw);
  } catch (err) {
    console.warn('[OllamaService] summarizeFeed error:', err.message);
    return '';
  }
}

// ─────────────────────────────────────────────────────────────
// 6. SCORING DE PERTINENCE POUR LE FEED
// ─────────────────────────────────────────────────────────────

/**
 * Attribue un score de pertinence à chaque post selon le profil utilisateur
 * @param {Array} posts
 * @param {object} userProfile  { interests, recentLikes, followedTopics }
 * @returns {Promise<Array>}  Posts triés par score décroissant
 */
async function scorePostsForUser(posts, userProfile = {}) {
  if (!posts?.length) return posts;

  const interests = (userProfile.interests || []).join(', ') || 'général';
  const recentTopics = (userProfile.recentLikes || []).join(', ') || 'aucun';

  const postsData = posts.slice(0, 20).map((p, i) => ({
    idx: i,
    content: (p.content || '').substring(0, 150),
    likes:   p.likes_count || 0,
    type:    p.media_type || 'text',
  }));

  const prompt = `Tu es un algorithme de recommandation pour Brainet, réseau social éducatif.
Profil utilisateur — Intérêts : ${interests} | Topics récents : ${recentTopics}

Attribue un score 0-100 à chaque post selon sa pertinence pour cet utilisateur.
Réponds UNIQUEMENT avec un JSON valide :
{"scores": [{"idx": 0, "score": 85}, {"idx": 1, "score": 42}, ...]}

Posts :
${JSON.stringify(postsData)}`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.2, max_tokens: 512 });
    const parsed = parseJsonSafe(raw);
    if (parsed?.scores && Array.isArray(parsed.scores)) {
      const scoreMap = new Map(parsed.scores.map(s => [s.idx, s.score]));
      return [...posts].sort((a, b) => {
        const ia = posts.indexOf(a);
        const ib = posts.indexOf(b);
        return (scoreMap.get(ib) || 0) - (scoreMap.get(ia) || 0);
      });
    }
    return posts;
  } catch (err) {
    console.warn('[OllamaService] scorePostsForUser error:', err.message);
    return posts;
  }
}

// ─────────────────────────────────────────────────────────────
// 7. GÉNÉRATION DE LÉGENDE STORY
// ─────────────────────────────────────────────────────────────

/**
 * Génère une légende créative pour un moment/story
 * @param {string} mediaType  'image' | 'video'
 * @param {string} context    Description optionnelle du contenu
 * @returns {Promise<string[]>}  3 suggestions de légendes
 */
async function generateStoryCaption(mediaType = 'image', context = '') {
  const prompt = `Tu es un expert en création de contenu pour stories/moments sur un réseau social éducatif.
Génère 3 légendes courtes et engageantes pour une ${mediaType === 'video' ? 'vidéo' : 'image'}.
${context ? `Contexte : ${context}` : ''}
Les légendes doivent être authentiques, avec des émojis, max 100 caractères chacune.
Réponds UNIQUEMENT avec un JSON valide :
{"captions": ["légende 1", "légende 2", "légende 3"]}`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.9, max_tokens: 256 });
    const parsed = parseJsonSafe(raw);
    if (parsed?.captions && Array.isArray(parsed.captions)) {
      return parsed.captions.slice(0, 3);
    }
    return [];
  } catch (err) {
    console.warn('[OllamaService] generateStoryCaption error:', err.message);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
// 8. SUGGESTIONS DE PROFILS À SUIVRE
// ─────────────────────────────────────────────────────────────

/**
 * Génère une description IA pourquoi suivre un profil donné
 * @param {object} profile  { name, bio, headline, postsTopics }
 * @param {object} userProfile
 * @returns {Promise<string>}
 */
async function whyFollow(profile, userProfile = {}) {
  const prompt = `En une phrase courte et engageante (max 80 caractères), explique pourquoi ${userProfile.name || 'cet utilisateur'} devrait suivre ce profil sur Brainet.
Profil à suivre : ${profile.name || 'Anonyme'} — ${profile.bio || profile.headline || 'Membre Brainet'}
Réponds directement avec la phrase, sans guillemets ni introduction.`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.8, max_tokens: 100 });
    return cleanThinking(raw).replace(/^["']|["']$/g, '').trim();
  } catch (err) {
    console.warn('[OllamaService] whyFollow error:', err.message);
    return '';
  }
}

// ─────────────────────────────────────────────────────────────
// 9. ANALYSE DE SENTIMENT D'UN POST
// ─────────────────────────────────────────────────────────────

/**
 * Analyse le sentiment d'un post (positif/neutre/négatif)
 * @param {string} content
 * @returns {Promise<{sentiment: string, score: number}>}
 */
async function analyzeSentiment(content) {
  if (!content?.trim()) return { sentiment: 'neutral', score: 50 };

  const prompt = `Analyse le sentiment de ce texte.
Réponds UNIQUEMENT avec un JSON : {"sentiment": "positive|neutral|negative", "score": 0-100}
Texte : "${content.substring(0, 500)}"`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.1, max_tokens: 64 });
    const parsed = parseJsonSafe(raw);
    if (parsed?.sentiment) return parsed;
    return { sentiment: 'neutral', score: 50 };
  } catch (err) {
    console.warn('[OllamaService] analyzeSentiment error:', err.message);
    return { sentiment: 'neutral', score: 50 };
  }
}

export {
  suggestPostContent,
  improveText,
  generateHashtags,
  moderateContent,
  summarizeFeed,
  scorePostsForUser,
  generateStoryCaption,
  whyFollow,
  analyzeSentiment,
};
