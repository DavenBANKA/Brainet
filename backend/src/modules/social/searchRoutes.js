import express from 'express';
import { optionalAuth, authenticateToken } from '../../middleware/auth.js';
import { studentService } from '../../services/studentService.js';
import { supabase } from '../../config/supabase.js';
import { socialService } from '../../services/socialService.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const q = safeSearchTerm(req.query.q);
    const result = await studentService.globalSearch(req.user.userId, q);
    const ids = result.posts.map(p => p.id);
    if (ids.length) {
      const { data, error } = await supabase.from('social_posts').select('*').in('id', ids).is('deleted_at', null);
      if (error) throw error;
      result.posts = await socialService._enrichPosts(data || [], req.user.userId, req.user.role);
    }
    res.json(result);
  } catch (error) { next(error); }
});

/**
 * Terme de recherche sûr pour PostgREST .or() (pas de virgule dans la valeur, pas de %/_ parasites).
 */
function safeSearchTerm(raw) {
    return String(raw ?? '')
        .trim()
        .replace(/[(),"\\*]/g, ' ')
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
            .select('id, first_name, last_name, avatar_url, status, username:settings->>username');

        if (searchTerm.length > 0) {
            studentsQuery = studentsQuery.or(
                `first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,settings->>username.ilike.%${searchTerm}%`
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
                if (['banned', 'suspended'].includes(student.status)) return;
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
                    username: student.username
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
router.get('/hashtags', optionalAuth, async (req, res) => {
    try {
        const { q: query, limit = 10 } = req.query;

        // Suggestions come only from content this viewer can actually access.
        const posts = await socialService.getGlobalFeed(100, 0, req.user?.userId, req.user?.role || 'student');
        const needle = String(query || '').toLowerCase().replace(/^#/, '');

        // Extraire et compter les hashtags
        const hashtagCounts = new Map();
        const hashtagRegex = /#([\p{L}\p{N}_]+)/gu;

        posts.forEach(post => {
            let match;
            while ((match = hashtagRegex.exec(post.content)) !== null) {
                const tag = match[1].toLowerCase();
                if (tag.includes(needle)) {
                    hashtagCounts.set(tag, (hashtagCounts.get(tag) || 0) + 1);
                }
            }
        });

        // Convertir en tableau et trier par popularité
        const results = [...hashtagCounts]
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, Math.min(50, Math.max(1, Number(limit) || 10)));

        res.json(results);

    } catch (error) {
        console.error('Erreur recherche hashtags:', error);
        res.status(500).json({ error: 'Erreur lors de la recherche de hashtags' });
    }
});

export default router;
