import express from 'express';
import { supabase } from '../../config/supabase.js';
import { socialService } from '../../services/socialService.js';

const router = express.Router();

const SITE_URL = process.env.PUBLIC_SITE_URL || 'https://www.lebrainet.com';

/**
 * Génère un sitemap XML dynamique
 */
router.get('/sitemap.xml', async (req, res) => {
    try {
        // 1. Pages statiques de base
        const staticPages = [];

        // 2. Récupérer les derniers posts publics (limité à 1000 pour éviter de saturer le sitemap)
        const { data: candidates, error: postError } = await supabase
            .from('social_posts')
            .select('*')
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .limit(200);
        if (postError) throw postError;
        const posts = await socialService._enrichPosts(candidates || [], null, 'student');

        // 3. Récupérer les profils publics (si on a un flag public, sinon on prend les plus actifs ou tous)
        // Pour l'instant on prend les 500 derniers étudiants créés
        const { data: students } = await supabase
            .from('students')
            .select('id, created_at, settings, status')
            .order('created_at', { ascending: false })
            .limit(500);

        // Construction du XML
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

        // Ajouter les pages statiques
        staticPages.forEach(page => {
            xml += '  <url>\n';
            xml += `    <loc>${SITE_URL}${page}</loc>\n`;
            xml += '    <changefreq>weekly</changefreq>\n';
            xml += `    <priority>${page === '' ? '1.0' : '0.8'}</priority>\n`;
            xml += '  </url>\n';
        });

        // Ajouter les posts
        if (posts) {
            posts.forEach(post => {
                xml += '  <url>\n';
                xml += `    <loc>${SITE_URL}/post/${post.id}</loc>\n`;
                xml += `    <lastmod>${new Date(post.created_at).toISOString().split('T')[0]}</lastmod>\n`;
                xml += '    <changefreq>monthly</changefreq>\n';
                xml += '    <priority>0.6</priority>\n';
                xml += '  </url>\n';
            });
        }

        // Ajouter les profils
        if (students) {
            students.filter(s => s.settings?.privacy?.visibility !== 'private' && !['banned', 'suspended'].includes(s.status)).forEach(student => {
                xml += '  <url>\n';
                xml += `    <loc>${SITE_URL}/dashboard/profile/${student.id}</loc>\n`;
                xml += `    <lastmod>${new Date(student.created_at).toISOString().split('T')[0]}</lastmod>\n`;
                xml += '    <changefreq>monthly</changefreq>\n';
                xml += '    <priority>0.5</priority>\n';
                xml += '  </url>\n';
            });
        }

        xml += '</urlset>';

        res.header('Content-Type', 'application/xml');
        res.send(xml);
    } catch (error) {
        console.error('Sitemap error:', error);
        res.status(500).send('Error generating sitemap');
    }
});

export default router;
