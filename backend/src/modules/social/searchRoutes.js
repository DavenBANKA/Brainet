import express from 'express';
import { optionalAuth, authenticateToken } from '../../middleware/auth.js';
import { studentService } from '../../services/studentService.js';
import { supabase } from '../../config/supabase.js';
import { blockedPeers } from '../member/policy.js';
import { resolveCallerIds } from '../../platform/identity.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const q = safeSearchTerm(req.query.q);
    res.json(await studentService.globalSearch(req.user.userId, q));
  } catch (error) { next(error); }
});

// Personnes à découvrir (colonne de l'accueil) : membres que je ne suis pas encore,
// hors moi-même et comptes bloqués dans un sens ou dans l'autre.
router.get('/suggestions', authenticateToken, async (req, res, next) => {
  try {
    // Un membre Google est identifié par son uid Firebase dans le jeton, mais par son uuid dans
    // `students.id` : on exclut toutes ses clés (et celles des comptes déjà suivis).
    const myKeys = [...(await resolveCallerIds(req))];
    const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 4));
    const [{ data: follows }, ...blockedSets] = await Promise.all([
      supabase.from('social_follows').select('following_id').in('follower_id', myKeys),
      ...myKeys.map((k) => blockedPeers(k).catch(() => new Set())),
    ]);
    const exclude = new Set([...myKeys, ...(follows || []).map((f) => String(f.following_id)), ...blockedSets.flatMap((b) => [...b].map(String))]);
    const { data, error } = await supabase
      .from('students')
      .select('id, uid, first_name, last_name, avatar_url, settings, is_premium, bio')
      .not('first_name', 'is', null)
      .order('is_premium', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(60);
    if (error) throw error;
    const out = (data || [])
      .filter((s) => !exclude.has(String(s.id)) && !(s.uid && exclude.has(String(s.uid))) && s.settings?.username)
      .slice(0, limit)
      .map((s) => ({ id: s.id, first_name: s.first_name, last_name: s.last_name, avatar_url: s.avatar_url, username: s.settings.username, is_verified: Boolean(s.is_premium), bio: s.bio ? String(s.bio).slice(0, 80) : null }));
    res.json(out);
  } catch (error) { next(error); }
});

/**
 * Terme de recherche sûr pour PostgREST .or() (pas de virgule dans la valeur, pas de %/_ parasites).
 */
function safeSearchTerm(raw) {
    return String(raw ?? '')
        .trim()
        .replace(/,/g, ' ')
        .replace(/[%_]/g, '')
        .replace(/\s+/g, ' ')
        .slice(0, 80);
}

// Recherche pour les mentions : comptes membres (étudiants), organisations, communautés (groupes publics)
router.get('/users', optionalAuth, async (req, res) => {
    try {
        const rawQ = req.query.q;
        const query = rawQ == null ? '' : String(rawQ).trim();
        const parsedLimit = Math.min(40, Math.max(5, parseInt(req.query.limit, 10) || 15));
        const queryLower = query.toLowerCase();
        const perTable = Math.ceil(parsedLimit * 0.5) + 5;
        const searchTerm = safeSearchTerm(query);

        // Étudiants — aligné sur GET /api/students/search (pas de colonne "name" sur students)
        let studentsQuery = supabase
            .from('students')
            .select('id, first_name, last_name, avatar_url, is_premium');

        if (searchTerm.length > 0) {
            studentsQuery = studentsQuery.or(
                `first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%`
            );
        }

        const { data: students, error: studentsError } = await studentsQuery.limit(perTable);

        if (studentsError) {
            console.error('Erreur recherche étudiants:', studentsError);
        }

        // Organisations (comptes organisation)
        let orgsQuery = supabase.from('organizations').select('id, name, avatar_url');

        if (searchTerm.length > 0) {
            orgsQuery = orgsQuery.ilike('name', `%${searchTerm}%`);
        }

        const { data: organizations, error: orgsError } = await orgsQuery.limit(perTable);

        if (orgsError) {
            console.error('Erreur recherche organisations:', orgsError);
        }

        // Communautés / groupes (organization_groups)
        let groupsQuery = supabase.from('organization_groups').select('id, name').eq('type', 'public');

        if (searchTerm.length > 0) {
            groupsQuery = groupsQuery.ilike('name', `%${searchTerm}%`);
        }

        const { data: groups, error: groupsError } = await groupsQuery.limit(perTable);

        if (groupsError) {
            console.error('Erreur recherche communautés:', groupsError);
        }

        const results = [];

        if (students) {
            students.forEach((student) => {
                results.push({
                    id: student.id,
                    type: 'student',
                    first_name: student.first_name,
                    last_name: student.last_name,
                    name:
                        student.first_name || student.last_name
                            ? `${student.first_name || ''} ${student.last_name || ''}`.trim()
                            : null,
                    avatar_url: student.avatar_url,
                    is_verified: Boolean(student.is_premium)
                });
            });
        }

        if (organizations) {
            organizations.forEach((org) => {
                results.push({
                    id: org.id,
                    type: 'organization',
                    name: org.name,
                    avatar_url: org.avatar_url
                });
            });
        }

        if (groups) {
            groups.forEach((g) => {
                results.push({
                    id: g.id,
                    type: 'community',
                    name: g.name,
                    avatar_url: null
                });
            });
        }

        const sortKey = (r) => {
            if (r.type === 'student') {
                const full = `${r.first_name || ''} ${r.last_name || ''}`.trim();
                return (full || r.name || '').toLowerCase();
            }
            return (r.name || '').toLowerCase();
        };
        const typeOrder = { student: 0, organization: 1, community: 2 };

        results.sort((a, b) => {
            const aName = sortKey(a);
            const bName = sortKey(b);
            if (!queryLower) {
                const t = typeOrder[a.type] - typeOrder[b.type];
                return t !== 0 ? t : aName.localeCompare(bName, 'fr');
            }
            const aExact = aName.startsWith(queryLower) ? 0 : 1;
            const bExact = bName.startsWith(queryLower) ? 0 : 1;
            if (aExact !== bExact) return aExact - bExact;
            const t = typeOrder[a.type] - typeOrder[b.type];
            if (t !== 0) return t;
            return aName.localeCompare(bName, 'fr');
        });

        res.json(results.slice(0, parsedLimit));

    } catch (error) {
        console.error('Erreur recherche utilisateurs:', error);
        res.status(500).json({ error: 'Erreur lors de la recherche d\'utilisateurs' });
    }
});

// Recherche de hashtags
router.get('/hashtags', async (req, res) => {
    try {
        const { q: query, limit = 10 } = req.query;

        // Si pas de requête, retourner les hashtags populaires
        if (!query) {
            const popularHashtags = [
                { tag: 'brainet', count: 150 },
                { tag: 'photographie', count: 120 },
                { tag: 'creation', count: 95 },
                { tag: 'communaute', count: 80 },
                { tag: 'tech', count: 75 },
                { tag: 'innovation', count: 60 },
                { tag: 'developpement', count: 55 },
                { tag: 'programmation', count: 50 },
                { tag: 'ia', count: 45 },
                { tag: 'data', count: 40 }
            ];

            return res.json(popularHashtags.slice(0, parseInt(limit)));
        }

        // Rechercher les hashtags dans les posts existants
        const { data: posts, error } = await supabase
            .from('social_posts')
            .select('content')
            .ilike('content', `%#${query}%`)
            .limit(100); // Limite pour l'analyse

        if (error) {
            console.error('Erreur recherche hashtags:', error);
            // Fallback avec hashtags par défaut
            const defaultHashtags = [
                'brainet', 'photographie', 'creation', 'communaute', 'tech',
                'innovation', 'developpement', 'programmation', 'ia', 'data'
            ].filter(tag => tag.toLowerCase().includes(query.toLowerCase()));

            const results = defaultHashtags.map(tag => ({
                tag: tag,
                count: Math.floor(Math.random() * 50) + 10
            }));

            return res.json(results.slice(0, parseInt(limit)));
        }

        // Extraire et compter les hashtags
        const hashtagCounts = {};
        const hashtagRegex = /#([a-zA-Z0-9_]+)/g;

        posts.forEach(post => {
            let match;
            while ((match = hashtagRegex.exec(post.content)) !== null) {
                const tag = match[1].toLowerCase();
                if (tag.includes(query.toLowerCase())) {
                    hashtagCounts[tag] = (hashtagCounts[tag] || 0) + 1;
                }
            }
        });

        // Convertir en tableau et trier par popularité
        const results = Object.entries(hashtagCounts)
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, parseInt(limit));

        res.json(results);

    } catch (error) {
        console.error('Erreur recherche hashtags:', error);
        res.status(500).json({ error: 'Erreur lors de la recherche de hashtags' });
    }
});

export default router;
