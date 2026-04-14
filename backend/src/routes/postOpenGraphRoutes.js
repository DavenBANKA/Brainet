import express from 'express';
import { fetchPostForOg, buildOpenGraphHtml } from '../utils/postOpenGraphHtml.js';

const router = express.Router();

function getSiteUrl(req) {
    return (
        process.env.PUBLIC_SITE_URL ||
        `${req.protocol}://${req.get('host')}`.replace(':5000', ':3000')
    ).replace(/\/$/, '');
}

function getApiPublicBase(req) {
    return (
        process.env.PUBLIC_API_BASE ||
        `${req.protocol}://${req.get('host')}`.replace(/\/$/, '')
    );
}

/**
 * Page OG pour partage — même logique pour /post/:id et /social?post=
 */
async function sendOgHtml(req, res, postId) {
    if (!postId || String(postId).length < 10) {
        return res.status(404).type('html').send('<!DOCTYPE html><html><body>Post introuvable</body></html>');
    }

    try {
        const post = await fetchPostForOg(postId);
        if (!post) {
            return res.status(404).type('html').send('<!DOCTYPE html><html><body>Post introuvable</body></html>');
        }

        const siteUrl = getSiteUrl(req);
        const apiPublicBase = getApiPublicBase(req);
        const utm =
            'utm_source=share&utm_medium=social&utm_campaign=brainet_post&utm_content=og_redirect';
        const canonicalUrl = `${siteUrl}/post/${post.id}?${utm}`;

        const html = buildOpenGraphHtml(post, {
            siteUrl,
            apiPublicBase,
            canonicalUrl
        });

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.send(html);
    } catch (e) {
        console.error('postOpenGraph:', e);
        return res.status(500).type('html').send('<!DOCTYPE html><html><body>Erreur serveur</body></html>');
    }
}

router.get('/post/:postId', (req, res) => sendOgHtml(req, res, req.params.postId));

router.get('/social', (req, res, next) => {
    if (req.query.post) {
        return sendOgHtml(req, res, req.query.post);
    }
    next();
});

export default router;
