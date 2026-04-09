import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Recherche d'utilisateurs pour les mentions
router.get('/users', async (req, res) => {
    try {
        const { q: query, limit = 10 } = req.query;
        
        // Permettre les recherches même avec query vide ou courte
        // Si pas de query, retourner des utilisateurs récents/populaires
        
        // Rechercher dans les étudiants
        let studentsQuery = supabase
            .from('students')
            .select('id, first_name, last_name, name, avatar_url');
            
        if (query && query.length > 0) {
            studentsQuery = studentsQuery.or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,name.ilike.%${query}%`);
        }
        
        const { data: students, error: studentsError } = await studentsQuery.limit(parseInt(limit));
            
        if (studentsError) {
            console.error('Erreur recherche étudiants:', studentsError);
        }
        
        // Rechercher dans les organisations
        let orgsQuery = supabase
            .from('organizations')
            .select('id, name, avatar_url');
            
        if (query && query.length > 0) {
            orgsQuery = orgsQuery.ilike('name', `%${query}%`);
        }
        
        const { data: organizations, error: orgsError } = await orgsQuery.limit(parseInt(limit));
            
        if (orgsError) {
            console.error('Erreur recherche organisations:', orgsError);
        }
        
        // Combiner et formater les résultats
        const results = [];
        
        if (students) {
            students.forEach(student => {
                results.push({
                    id: student.id,
                    type: 'student',
                    first_name: student.first_name,
                    last_name: student.last_name,
                    name: student.name,
                    avatar_url: student.avatar_url
                });
            });
        }
        
        if (organizations) {
            organizations.forEach(org => {
                results.push({
                    id: org.id,
                    type: 'organization',
                    name: org.name,
                    avatar_url: org.avatar_url
                });
            });
        }
        
        // Trier par pertinence (correspondance exacte en premier)
        results.sort((a, b) => {
            const aName = (a.first_name || a.name || '').toLowerCase();
            const bName = (b.first_name || b.name || '').toLowerCase();
            const queryLower = query.toLowerCase();
            
            const aExact = aName.startsWith(queryLower) ? 0 : 1;
            const bExact = bName.startsWith(queryLower) ? 0 : 1;
            
            return aExact - bExact;
        });
        
        res.json(results.slice(0, parseInt(limit)));
        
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
                { tag: 'education', count: 120 },
                { tag: 'apprentissage', count: 95 },
                { tag: 'formation', count: 80 },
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
            .from('posts')
            .select('content')
            .ilike('content', `%#${query}%`)
            .limit(100); // Limite pour l'analyse
            
        if (error) {
            console.error('Erreur recherche hashtags:', error);
            // Fallback avec hashtags par défaut
            const defaultHashtags = [
                'brainet', 'education', 'apprentissage', 'formation', 'tech', 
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