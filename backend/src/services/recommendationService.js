/**
 * recommendationService.js
 * Système de recommandation IA pour Brainet - Ollama (qwen3:8b)
 *
 * Fonctionnalités :
 *  - Recommandations de posts personnalisés
 *  - Suggestions de reels, spaces, communautés
 *  - Détermination intelligente de l'emplacement des suggestions dans le feed
 *  - Pattern de suggestion personnalisé par utilisateur
 */

import { callOllama } from '../config/ollama.js';
import { supabase } from '../config/supabase.js';

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Parse proprement une réponse JSON d'Ollama
 */
function parseJsonSafe(raw) {
  let text = raw.trim();
  text = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
  text = text.replace(/^```\s*/, '').replace(/\s*```$/, '');
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  try {
    return JSON.parse(text);
  } catch {
    try {
      const fixed = text.replace(/,(\s*[}\]])/g, '$1');
      return JSON.parse(fixed);
    } catch {
      return null;
    }
  }
}

/**
 * Récupère le profil utilisateur enrichi pour les recommandations
 */
async function getUserProfile(userId, userType = 'student') {
  try {
    const table = userType === 'organization' ? 'organizations' : 'students';
    const { data: profile } = await supabase
      .from(table)
      .select('*')
      .eq('uid', userId)
      .maybeSingle();

    if (!profile) return null;

    // Récupérer les intérêts depuis les posts likés récemment
    const { data: recentLikes } = await supabase
      .from('social_likes')
      .select('social_posts(content, media_type)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    // Récupérer les communautés rejointes
    const { data: communities } = await supabase
      .from('organization_groups')
      .select('name, description')
      .eq('deleted_at', null)
      .order('member_count', { ascending: false })
      .limit(10);

    // Récupérer les profils suivis
    const { data: following } = await supabase
      .from('social_follows')
      .select('following_id')
      .eq('follower_id', userId)
      .limit(10);

    return {
      id: userId,
      name: profile.name || profile.first_name || profile.display_name,
      bio: profile.bio || profile.headline,
      interests: profile.interests || [],
      recentLikes: recentLikes?.map(l => l.social_posts?.content).filter(Boolean) || [],
      communities: communities || [],
      followingCount: following?.length || 0,
    };
  } catch (err) {
    console.error('[RecommendationService] getUserProfile error:', err.message);
    return null;
  }
}

/**
 * Récupère un pool de contenus candidats pour les recommandations
 */
async function getContentCandidatePool(userId, limit = 50) {
  try {
    // Posts récents (hors reels/moments/lives)
    const { data: posts } = await supabase
      .from('social_posts')
      .select('*')
      .is('deleted_at', null)
      .neq('media_type', 'reel')
      .neq('media_type', 'moment')
      .neq('media_type', 'live')
      .neq('media_type', 'space')
      .order('created_at', { ascending: false })
      .limit(limit);

    // Reels disponibles
    const { data: reels } = await supabase
      .from('social_posts')
      .select('*')
      .eq('media_type', 'reel')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(20);

    // Spaces actifs
    const { data: spaces } = await supabase
      .from('spaces')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(10);

    // Communautés recommandées
    const { data: groups } = await supabase
      .from('organization_groups')
      .select('*')
      .eq('deleted_at', null)
      .gte('member_count', 5)
      .order('member_count', { ascending: false })
      .limit(15);

    return {
      posts: posts || [],
      reels: reels || [],
      spaces: spaces || [],
      communities: groups || [],
    };
  } catch (err) {
    console.error('[RecommendationService] getContentCandidatePool error:', err.message);
    return { posts: [], reels: [], spaces: [], communities: [] };
  }
}

// ─────────────────────────────────────────────────────────────
// 1. GÉNÉRATION DU PATTERN DE SUGGESTION PERSONNALISÉ
// ─────────────────────────────────────────────────────────────

/**
 * Détermine le pattern de suggestion pour un utilisateur
 * À quelle fréquence et où afficher les différents types de suggestions
 */
async function generateSuggestionPattern(userProfile) {
  const prompt = `Tu es un algorithme de recommandation pour Brainet, réseau social éducatif.

PROFIL UTILISATEUR:
- Nom: ${userProfile?.name || 'Inconnu'}
- Bio: ${userProfile?.bio || 'Non renseignée'}
- Intérêts: ${(userProfile?.interests || []).join(', ') || 'Général'}
- Contenus likés récemment: ${userProfile?.recentLikes?.length || 0} posts
- Communautés: ${userProfile?.communities?.length || 0}
- Following: ${userProfile?.followingCount || 0}

Analyse ce profil et détermine le pattern de suggestion optimal pour maximiser l'engagement.

Réponds UNIQUEMENT avec un JSON valide:
{
  "reelInterval": 5-15,           // Tous les X posts, montrer un reel suggéré
  "spaceInterval": 15-30,         // Tous les X posts, montrer un space actif
  "communityInterval": 12-25,     // Tous les X posts, suggérer une communauté
  "mixStrategy": "random" | "fixed" | "engagement_based",
  "reasoning": "explication courte de ton choix"
}

Les intervalles doivent être entre 5 et 30. MixStrategy détermine si les suggestions sont placées de manière aléatoire, fixe, ou basée sur l'engagement.`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.3, max_tokens: 256 });
    const parsed = parseJsonSafe(raw);
    if (parsed) {
      return {
        reelInterval: Math.max(5, Math.min(30, parsed.reelInterval || 10)),
        spaceInterval: Math.max(15, Math.min(30, parsed.spaceInterval || 20)),
        communityInterval: Math.max(12, Math.min(30, parsed.communityInterval || 15)),
        mixStrategy: parsed.mixStrategy || 'random',
        reasoning: parsed.reasoning || '',
      };
    }
  } catch (err) {
    console.warn('[RecommendationService] generateSuggestionPattern error:', err.message);
  }

  // Pattern par défaut
  return {
    reelInterval: 10,
    spaceInterval: 20,
    communityInterval: 15,
    mixStrategy: 'random',
    reasoning: 'Pattern par défaut',
  };
}

// ─────────────────────────────────────────────────────────────
// 2. SCORING ET CLASSEMENT DES CONTENUS
// ─────────────────────────────────────────────────────────────

/**
 * Score et classe les contenus selon leur pertinence pour l'utilisateur
 */
async function scoreAndRankContents(contents, userProfile) {
  const postsData = contents.slice(0, 30).map((p, i) => ({
    idx: i,
    id: p.id,
    content: (p.content || '').substring(0, 200),
    type: p.media_type || 'text',
    likes: p.likes_count || 0,
    comments: p.comments_count || 0,
    author: p.author_id,
  }));

  const interests = (userProfile?.interests || []).join(', ') || 'général';
  const recentTopics = (userProfile?.recentLikes || []).map(c => c.substring(0, 50)).join('; ') || 'aucun';

  const prompt = `Tu es l'algorithme de recommandation de Brainet.

PROFIL UTILISATEUR:
Intérêts: ${interests}
Thèmes récents likés: ${recentTopics}

Score chaque contenu de 0 à 100 selon sa pertinence pour cet utilisateur.
Considère:
- Correspondance avec les intérêts
- Qualité du contenu (likes, comments)
- Diversité thématique
- Engagement potentiel

Réponds UNIQUEMENT avec un JSON valide:
{"scores": [{"idx": 0, "score": 85}, {"idx": 1, "score": 42}, ...]}

Contenus:
${JSON.stringify(postsData)}`;

  try {
    const raw = await callOllama(prompt, { temperature: 0.2, max_tokens: 1024 });
    const parsed = parseJsonSafe(raw);
    if (parsed?.scores && Array.isArray(parsed.scores)) {
      const scoreMap = new Map(parsed.scores.map(s => [s.idx, s.score]));
      const scored = [...contents].map((item, idx) => ({
        ...item,
        aiScore: scoreMap.get(idx) || 0,
      }));
      return scored.sort((a, b) => (b.aiScore || 0) - (a.aiScore || 0));
    }
  } catch (err) {
    console.warn('[RecommendationService] scoreAndRankContents error:', err.message);
  }

  // Fallback: trier par engagement
  return [...contents].sort((a, b) => {
    const scoreA = (a.likes_count || 0) + (a.comments_count || 0) * 2;
    const scoreB = (b.likes_count || 0) + (b.comments_count || 0) * 2;
    return scoreB - scoreA;
  });
}

// ─────────────────────────────────────────────────────────────
// 3. GÉNÉRATION DU FEED PERSONNALISÉ
// ─────────────────────────────────────────────────────────────

/**
 * Génère un feed personnalisé avec des suggestions IA placées intelligemment
 */
async function getPersonalizedFeed(userId, userType = 'student', offset = 0, limit = 20) {
  // Récupérer le profil utilisateur
  const userProfile = await getUserProfile(userId, userType);
  if (!userProfile) {
    // Fallback: feed chronologique
    const { data: posts } = await supabase
      .from('social_posts')
      .select('*')
      .is('deleted_at', null)
      .neq('media_type', 'reel')
      .neq('media_type', 'moment')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    return { posts: posts || [], suggestions: [], pattern: null };
  }

  // Récupérer le pool de contenus candidats
  const pool = await getContentCandidatePool(userId);

  // Générer le pattern de suggestion
  const pattern = await generateSuggestionPattern(userProfile);

  // Score et classer les posts
  const rankedPosts = await scoreAndRankContents(pool.posts, userProfile);

  // Construire le feed avec suggestions
  const feedItems = [];
  let postIndex = 0;

  // Les 5 premiers posts sont toujours du feed normal
  for (let i = 0; i < Math.min(5, rankedPosts.length); i++) {
    feedItems.push({
      type: 'post',
      data: rankedPosts[postIndex++],
    });
  }

  // Ensuite, injecter les suggestions selon le pattern
  while (feedItems.length < limit && postIndex < rankedPosts.length) {
    const position = feedItems.length;

    // Ajouter un reel suggéré ?
    if (position % pattern.reelInterval === 0 && pool.reels.length > 0) {
      const randomReel = pool.reels[Math.floor(Math.random() * pool.reels.length)];
      feedItems.push({
        type: 'suggestion',
        suggestionType: 'reel',
        data: randomReel,
        reason: 'Reel populaire dans vos centres d\'intérêt',
      });
    }
    // Ajouter un space actif ?
    else if (position % pattern.spaceInterval === 0 && pool.spaces.length > 0) {
      const randomSpace = pool.spaces[Math.floor(Math.random() * pool.spaces.length)];
      feedItems.push({
        type: 'suggestion',
        suggestionType: 'space',
        data: randomSpace,
        reason: 'Space actif avec des discussions intéressantes',
      });
    }
    // Suggérer une communauté ?
    else if (position % pattern.communityInterval === 0 && pool.communities.length > 0) {
      const randomCommunity = pool.communities[Math.floor(Math.random() * pool.communities.length)];
      feedItems.push({
        type: 'suggestion',
        suggestionType: 'community',
        data: randomCommunity,
        reason: 'Communauté qui pourrait vous plaire',
      });
    }

    // Ajouter le post suivant
    if (postIndex < rankedPosts.length) {
      feedItems.push({
        type: 'post',
        data: rankedPosts[postIndex++],
      });
    }
  }

  // Séparer les posts normaux et les suggestions
  const posts = feedItems.filter(item => item.type === 'post').map(item => item.data);
  const suggestions = feedItems.filter(item => item.type === 'suggestion');

  return {
    posts,
    suggestions,
    pattern,
    hasMore: postIndex < rankedPosts.length,
  };
}

/**
 * Récupère uniquement des suggestions pour un type donné
 */
async function getSuggestionsByType(userId, userType = 'student', suggestionType, limit = 10) {
  const userProfile = await getUserProfile(userId, userType);
  const pool = await getContentCandidatePool(userId);

  let candidates = [];
  switch (suggestionType) {
    case 'reel':
      candidates = pool.reels || [];
      break;
    case 'space':
      candidates = pool.spaces || [];
      break;
    case 'community':
      candidates = pool.communities || [];
      break;
    default:
      return [];
  }

  // Score si possible
  const ranked = await scoreAndRankContents(candidates, userProfile);

  return ranked.slice(0, limit).map(item => ({
    ...item,
    reason: 'Recommandé pour vous par Brainet AI',
  }));
}

export {
  generateSuggestionPattern,
  scoreAndRankContents,
  getPersonalizedFeed,
  getSuggestionsByType,
  getUserProfile,
  getContentCandidatePool,
};