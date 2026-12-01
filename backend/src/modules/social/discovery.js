/**
 * Moteur de recommandation de Yann : classement du fil « Pour vous »,
 * comptes et communautés à découvrir.
 *
 * Les fonctions de score sont pures (testées dans discovery.test.js) ; le
 * chargement des signaux se fait en quelques requêtes groupées, bornées.
 *
 * Signaux du fil :
 *  - engagement (j'aime ×2, commentaires ×3, republications ×4, vues ×0,05), amorti
 *    par l'âge (gravité 1,25, comme Hacker News / les premiers fils sociaux) ;
 *  - affinité avec l'auteur (mes j'aime et commentaires récents sur ses publications) ;
 *  - lien social (compte suivi, membre d'un de mes espaces) ;
 *  - préférences de format (photo, vidéo, Combiné, texte…) apprises de mes interactions ;
 *  - découverte : une place réservée aux comptes non suivis de bonne qualité ;
 *  - diversité : jamais plus de deux publications d'un même auteur à la suite.
 */
import { supabase } from '../../config/supabase.js';

const HEURE = 36e5;

/** Engagement brut d'une publication. */
export function engagement(p) {
  return 1 + (p.likes_count || 0) * 2 + (p.comments_count || 0) * 3 + (p.reposts_count || 0) * 4 + (p.views_count || 0) * 0.05;
}

/** Score « Pour vous » d'une publication dans un contexte de lecteur. */
export function scorePost(p, ctx) {
  const now = ctx.now ?? Date.now();
  const heures = Math.max(0, (now - new Date(p.created_at).getTime()) / HEURE);
  const auteur = String(p.author_id);
  let score = engagement(p) / Math.pow(heures + 2, 1.25);
  if (heures < 2) score *= 1.25; // fraîcheur
  if (ctx.mine?.has(auteur)) return score * 0.35;
  const affinite = ctx.affinity?.get(auteur) || 0;
  score *= 1 + Math.min(affinite, 12) * 0.12;
  if (ctx.followed?.has(auteur)) score *= 1.6;
  else if (ctx.groupPeers?.has(auteur)) score *= 1.25;
  else score *= engagement(p) >= 6 ? 1.15 : 0.8; // découverte : qualité minimale
  const format = String(p.media_type || 'text');
  const pref = ctx.formats?.get(format);
  if (pref) score *= 1 + Math.min(pref, 0.5);
  if (format === 'combined') score *= 1.15;
  if (format === 'repost' && !String(p.content || '').trim()) score *= 0.6;
  return score;
}

/**
 * Classe les publications, puis entrelace : au plus deux d'un même auteur à la
 * suite, et une découverte (compte non suivi) au moins toutes les quatre places
 * quand il y en a.
 */
export function rankFeed(posts, ctx) {
  const notes = posts
    .filter((p) => p.media_type !== 'repost' || String(p.content || '').trim() || p.original_post)
    .map((p) => ({ p, s: scorePost(p, ctx), a: String(p.author_id), d: !ctx.followed?.has(String(p.author_id)) && !ctx.mine?.has(String(p.author_id)) }))
    .sort((x, y) => y.s - x.s || new Date(y.p.created_at) - new Date(x.p.created_at));
  const out = [];
  const reste = [...notes];
  let depuisDecouverte = 0;
  while (reste.length) {
    const deux = out.slice(-2).map((x) => x.a);
    const ok = (x) => !(deux.length === 2 && deux[0] === x.a && deux[1] === x.a);
    let i = -1;
    if (depuisDecouverte >= 3) i = reste.findIndex((x) => x.d && ok(x));
    if (i < 0) i = reste.findIndex(ok);
    if (i < 0) i = 0;
    const [x] = reste.splice(i, 1);
    depuisDecouverte = x.d ? 0 : depuisDecouverte + 1;
    out.push(x);
  }
  return out.map((x) => x.p);
}

const sansAccents = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Pertinence textuelle d'une recherche (insensible aux accents) : 0 si absent. */
export function textRelevance(q, champs) {
  const r = sansAccents(q).trim().replace(/^[@#]/, '');
  if (!r) return 0;
  let best = 0;
  for (const c of champs) {
    const t = sansAccents(c);
    if (!t) continue;
    if (t === r) best = Math.max(best, 10);
    else if (t.startsWith(r)) best = Math.max(best, 7);
    else if (t.split(/[\s._@#-]+/).some((m) => m.startsWith(r))) best = Math.max(best, 5);
    else if (t.includes(r)) best = Math.max(best, 2);
  }
  return best;
}

/** Score d'un compte suggéré, avec la raison affichée. */
export function scoreAccount(c) {
  let score = 0;
  score += Math.min(c.mutuals || 0, 20) * 4;
  if (c.followsMe) score += 12;
  score += Math.min(c.sharedGroups || 0, 5) * 3;
  score += Math.min(c.interactions || 0, 10) * 2.5;
  score += Math.log10(1 + (c.followers || 0)) * 2;
  if (c.verified) score += 2;
  if (c.recentPosts) score += Math.min(c.recentPosts, 5) * 0.6;
  if (c.newMember) score += 1.5;
  let reason = 'Populaire sur Yann';
  if (c.followsMe) reason = 'Vous suit';
  else if (c.mutuals > 0) reason = c.mutualName ? `Suivi par ${c.mutualName}${c.mutuals > 1 ? ` et ${c.mutuals - 1} autre${c.mutuals > 2 ? 's' : ''}` : ''}` : `${c.mutuals} abonnement${c.mutuals > 1 ? 's' : ''} en commun`;
  else if (c.sharedGroups > 0) reason = c.groupName ? `Membre de ${c.groupName}` : 'Dans vos communautés';
  else if (c.interactions > 0) reason = 'Vous aimez ses publications';
  else if (c.newMember) reason = 'Nouveau sur Yann';
  return { score, reason };
}

/** Score d'une communauté suggérée, avec la raison affichée. */
export function scoreCommunity(g) {
  let score = Math.min(g.friends || 0, 20) * 5;
  if (g.categoryMatch) score += 6;
  score += Math.log10(1 + (g.members || 0)) * 3;
  score += Math.min(g.recentPosts || 0, 30) * 0.3;
  let reason = g.members ? `${g.members} membre${g.members > 1 ? 's' : ''}` : 'Nouvelle communauté';
  if (g.friends > 0) reason = `${g.friends} personne${g.friends > 1 ? 's' : ''} que vous suivez ${g.friends > 1 ? 'en sont membres' : 'en est membre'}`;
  else if (g.categoryMatch && g.category) reason = `Pour vous : ${g.category}`;
  else if ((g.recentPosts || 0) >= 5) reason = 'Très active cette semaine';
  return { score, reason };
}

const nom = (s) => [s?.first_name, s?.last_name].filter(Boolean).join(' ').trim() || s?.settings?.username || 'Membre';
const set = (rows, k) => new Set((rows || []).map((r) => String(r[k])).filter((v) => v && v !== 'null'));

/** Signaux du lecteur : comptes suivis, affinités, formats préférés, pairs d'espaces. */
export async function readerContext(keys) {
  const mine = new Set(keys.map(String));
  const ids = [...mine];
  const [follows, likes, comments, memberships] = await Promise.all([
    supabase.from('social_follows').select('following_id').in('follower_id', ids).limit(2000),
    supabase.from('social_likes').select('post_id').in('user_id', ids).order('created_at', { ascending: false }).limit(300),
    supabase.from('social_comments').select('post_id').in('author_id', ids).order('created_at', { ascending: false }).limit(200),
    // student_id est un uuid : on écarte l'uid Firebase (sinon la requête entière échoue).
    supabase.from('student_groups').select('group_id').in('student_id', ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x))).eq('status', 'active').limit(200),
  ]);
  const followed = set(follows.data, 'following_id');
  const poids = new Map();
  for (const r of likes.data || []) poids.set(String(r.post_id), (poids.get(String(r.post_id)) || 0) + 1);
  for (const r of comments.data || []) poids.set(String(r.post_id), (poids.get(String(r.post_id)) || 0) + 2);
  const affinity = new Map();
  const formats = new Map();
  if (poids.size) {
    const { data: posts } = await supabase.from('social_posts').select('id, author_id, media_type').in('id', [...poids.keys()].slice(0, 400));
    let total = 0;
    for (const p of posts || []) {
      const w = poids.get(String(p.id)) || 1;
      affinity.set(String(p.author_id), (affinity.get(String(p.author_id)) || 0) + w);
      formats.set(String(p.media_type || 'text'), (formats.get(String(p.media_type || 'text')) || 0) + w);
      total += w;
    }
    for (const [k, v] of formats) formats.set(k, total ? v / total : 0);
  }
  const groups = set(memberships.data, 'group_id');
  let groupPeers = new Set();
  if (groups.size) {
    const { data: peers } = await supabase.from('student_groups').select('student_id').in('group_id', [...groups].slice(0, 50)).eq('status', 'active').limit(1500);
    groupPeers = set(peers, 'student_id');
  }
  return { mine, followed, affinity, formats, groups, groupPeers, now: Date.now() };
}

/** Comptes à suivre pour un lecteur (exclusions : soi, suivis, bloqués, sans pseudo). */
export async function suggestAccounts(keys, { exclude = new Set(), limit = 10 } = {}) {
  const ctx = await readerContext(keys);
  const deja = new Set([...ctx.mine, ...ctx.followed, ...[...exclude].map(String)]);
  const cand = new Map();
  const c = (id) => {
    const k = String(id);
    if (!cand.has(k)) cand.set(k, { id: k, mutuals: 0, mutualVia: null, sharedGroups: 0, interactions: 0 });
    return cand.get(k);
  };
  // 1. Amis d'amis : comptes suivis par ceux que je suis.
  const suivis = [...ctx.followed].slice(0, 300);
  if (suivis.length) {
    const { data } = await supabase.from('social_follows').select('follower_id, following_id').in('follower_id', suivis).limit(4000);
    for (const r of data || []) {
      const x = c(r.following_id);
      x.mutuals += 1;
      x.mutualVia ??= String(r.follower_id);
    }
  }
  // 2. Ceux qui me suivent et que je ne suis pas.
  const { data: abonnes } = await supabase.from('social_follows').select('follower_id').in('following_id', [...ctx.mine]).limit(1000);
  for (const r of abonnes || []) c(r.follower_id).followsMe = true;
  // 3. Membres de mes espaces.
  for (const p of ctx.groupPeers) c(p).sharedGroups += 1;
  // 4. Auteurs que j'apprécie sans les suivre.
  for (const [a, w] of ctx.affinity) c(a).interactions += w;
  // 5. Complément : membres récents ou certifiés (nouveaux comptes, catalogue froid).
  const { data: recents } = await supabase.from('students').select('id').not('first_name', 'is', null).order('is_premium', { ascending: false }).order('created_at', { ascending: false }).limit(80);
  for (const r of recents || []) c(r.id);

  const ids = [...cand.keys()].filter((k) => !deja.has(k));
  if (!ids.length) return [];
  const { data: profils } = await supabase
    .from('students')
    .select('id, uid, first_name, last_name, avatar_url, settings, is_premium, bio, created_at')
    .in('id', ids.slice(0, 600));
  const parId = new Map();
  for (const s of profils || []) parId.set(String(s.id), s);
  // Popularité : nombre d'abonnés des 120 meilleurs candidats.
  const top = ids.filter((k) => parId.has(k)).sort((a, b) => (cand.get(b).mutuals + cand.get(b).sharedGroups) - (cand.get(a).mutuals + cand.get(a).sharedGroups)).slice(0, 120);
  const { data: abonnements } = top.length ? await supabase.from('social_follows').select('following_id').in('following_id', top).limit(6000) : { data: [] };
  const abonnesDe = new Map();
  for (const r of abonnements || []) abonnesDe.set(String(r.following_id), (abonnesDe.get(String(r.following_id)) || 0) + 1);
  const via = new Map();
  const viaIds = [...new Set(top.map((k) => cand.get(k).mutualVia).filter(Boolean))];
  if (viaIds.length) {
    const { data } = await supabase.from('students').select('id, uid, first_name, last_name, settings').in('id', viaIds.slice(0, 200));
    for (const s of data || []) via.set(String(s.id), nom(s));
  }
  const maintenant = Date.now();
  return top
    .map((k) => {
      const s = parId.get(k);
      if (!s?.settings?.username || s.settings?.privacy?.discoverable === false) return null;
      if (s.uid && deja.has(String(s.uid))) return null;
      const x = cand.get(k);
      const { score, reason } = scoreAccount({
        ...x,
        followers: abonnesDe.get(k) || 0,
        verified: Boolean(s.is_premium),
        newMember: s.created_at && maintenant - new Date(s.created_at).getTime() < 14 * 24 * HEURE,
        mutualName: x.mutualVia ? via.get(x.mutualVia) : null,
      });
      return {
        id: s.id,
        first_name: s.first_name,
        last_name: s.last_name,
        name: nom(s),
        username: s.settings.username,
        avatar_url: s.avatar_url,
        is_verified: Boolean(s.is_premium),
        bio: s.bio ? String(s.bio).slice(0, 80) : null,
        followers: abonnesDe.get(k) || 0,
        mutuals: x.mutuals,
        reason,
        score: Math.round(score * 100) / 100,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Communautés publiques à rejoindre. */
export async function suggestCommunities(keys, { limit = 6 } = {}) {
  const ctx = await readerContext(keys);
  const { data: groupes } = await supabase
    .from('organization_groups')
    .select('id, name, description, category, avatar_url, cover_url, type, member_count, join_policy, archived_at, created_at')
    .neq('type', 'closed')
    .is('archived_at', null)
    .order('member_count', { ascending: false })
    .limit(150);
  const candidats = (groupes || []).filter((g) => !ctx.groups.has(String(g.id)));
  if (!candidats.length) return [];
  const gIds = candidats.map((g) => g.id);
  const suivis = [...ctx.followed].slice(0, 500);
  const semaine = new Date(Date.now() - 7 * 24 * HEURE).toISOString();
  const [amis, activite, miens] = await Promise.all([
    suivis.length ? supabase.from('student_groups').select('group_id').in('group_id', gIds).in('student_id', suivis.filter((x) => /^[0-9a-f-]{36}$/i.test(String(x)))).eq('status', 'active').limit(3000) : { data: [] },
    supabase.from('group_posts').select('group_id').in('group_id', gIds).gte('created_at', semaine).limit(3000),
    ctx.groups.size ? supabase.from('organization_groups').select('category').in('id', [...ctx.groups]) : { data: [] },
  ]);
  const compte = (rows) => {
    const m = new Map();
    for (const r of rows || []) m.set(String(r.group_id), (m.get(String(r.group_id)) || 0) + 1);
    return m;
  };
  const nbAmis = compte(amis.data);
  const nbPosts = compte(activite.data);
  const categories = new Set((miens.data || []).map((g) => g.category).filter(Boolean));
  return candidats
    .map((g) => {
      const { score, reason } = scoreCommunity({
        friends: nbAmis.get(String(g.id)) || 0,
        members: g.member_count || 0,
        recentPosts: nbPosts.get(String(g.id)) || 0,
        categoryMatch: Boolean(g.category && categories.has(g.category)),
        category: g.category,
      });
      return {
        id: g.id,
        name: g.name,
        description: g.description,
        category: g.category,
        avatar_url: g.avatar_url,
        cover_url: g.cover_url,
        member_count: g.member_count || 0,
        join_policy: g.join_policy || 'open',
        friends: nbAmis.get(String(g.id)) || 0,
        reason,
        score: Math.round(score * 100) / 100,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
