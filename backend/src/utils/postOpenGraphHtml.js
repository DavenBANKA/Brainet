/**
 * HTML statique avec Open Graph pour prévisualisations (WhatsApp, Facebook, LinkedIn).
 * Les robots ne voient pas le JS React : cette page doit être servie par le même domaine que le lien partagé.
 */
import { supabase } from '../config/supabase.js';

const DEFAULT_OG_IMAGE = process.env.OG_DEFAULT_IMAGE || 'https://www.lebrainet.com/logo.png';

function escapeHtml(s) {
    if (s == null) return '';
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function stripHtml(raw) {
    if (!raw) return '';
    return String(raw)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function resolveMediaUrl(path, apiPublicBase) {
    if (!path || typeof path !== 'string') return null;
    const p = path.trim();
    if (!p) return null;
    if (p.startsWith('http://') || p.startsWith('https://')) {
        return p.replace(/^http:\/\//i, 'https://');
    }
    const base = (apiPublicBase || '').replace(/\/$/, '');
    const joined = `${base}${p.startsWith('/') ? '' : '/'}${p}`;
    return joined.replace(/^http:\/\//i, 'https://');
}

/** Première image pour posts multi-images (JSON ou URL seule) */
function pickOgImage(mediaUrl, mediaType, apiPublicBase) {
    if (!mediaUrl) return null;
    const mt = (mediaType || '').toLowerCase();
    if (mt === 'images' || mt === 'image') {
        const s = String(mediaUrl).trim();
        if (s.startsWith('[')) {
            try {
                const arr = JSON.parse(s);
                if (Array.isArray(arr) && arr[0]) return resolveMediaUrl(String(arr[0]), apiPublicBase);
            } catch {
                /* ignore */
            }
        }
    }
    return resolveMediaUrl(mediaUrl, apiPublicBase);
}

async function fetchAuthor(authorId, authorType) {
    if (authorId == null || authorId === '') return null;
    const isOrg = authorType === 'organization';
    if (isOrg) {
        const { data } = await supabase
            .from('organizations')
            .select('id, name, avatar_url')
            .eq('id', authorId)
            .maybeSingle();
        if (!data) return null;
        return {
            first_name: data.name || 'Organisation',
            last_name: '',
            avatar_url: data.avatar_url
        };
    }
    const sel = 'id, first_name, last_name, avatar_url, uid';
    const { data: byUid } = await supabase.from('students').select(sel).eq('uid', authorId).maybeSingle();
    if (byUid) return byUid;
    const { data: byId } = await supabase.from('students').select(sel).eq('id', authorId).maybeSingle();
    return byId || null;
}

export async function fetchPostForOg(postId) {
    const { data: post, error } = await supabase.from('social_posts').select('*').eq('id', postId).single();

    if (error || !post) return null;

    const author = await fetchAuthor(post.author_id, post.author_type);
    let group = null;
    if (post.group_id) {
        const { data: gStudent } = await supabase
            .from('student_groups')
            .select('id, name, avatar_url')
            .eq('id', post.group_id)
            .maybeSingle();
        if (gStudent) group = gStudent;
        else {
            const { data: gOrg } = await supabase
                .from('organization_groups')
                .select('id, name, avatar_url')
                .eq('id', post.group_id)
                .maybeSingle();
            group = gOrg || null;
        }
    }

    return { ...post, author, group };
}

/**
 * @param {object} post — résultat fetchPostForOg
 * @param {{ siteUrl: string, apiPublicBase: string, canonicalUrl: string }} opts
 */
export function buildOpenGraphHtml(post, opts) {
    const { siteUrl, apiPublicBase, canonicalUrl } = opts;
    const authorName = post.author
        ? `${post.author.first_name || ''} ${post.author.last_name || ''}`.trim() || 'Brainet'
        : 'Brainet';

    const titleBase = post.group?.name
        ? `${post.group.name} · ${authorName}`
        : `${authorName} sur Brainet`;

    const rawContent = stripHtml(post.content || '');
    const description =
        rawContent.length > 0
            ? rawContent.slice(0, 220) + (rawContent.length > 220 ? '…' : '')
            : 'Publication sur Brainet — réseau social professionnel et apprentissage.';

    const mediaType = (post.media_type || 'text').toLowerCase();
    let ogType = 'article';
    let ogImage = DEFAULT_OG_IMAGE;
    let ogVideo = null;
    let ogVideoType = 'video/mp4';

    const authorPic = resolveMediaUrl(post.author?.avatar_url, apiPublicBase);

    if (mediaType === 'video' && post.media_url) {
        ogType = 'video.other';
        ogVideo = resolveMediaUrl(post.media_url, apiPublicBase);
        ogImage = authorPic || DEFAULT_OG_IMAGE;
        const lower = (post.media_url || '').toLowerCase();
        if (lower.includes('.webm')) ogVideoType = 'video/webm';
        else if (lower.includes('.mov')) ogVideoType = 'video/quicktime';
    } else if (mediaType === 'images' || mediaType === 'image') {
        const img = pickOgImage(post.media_url, mediaType, apiPublicBase);
        ogImage = img || authorPic || DEFAULT_OG_IMAGE;
    } else if (mediaType === 'document') {
        ogImage = authorPic || DEFAULT_OG_IMAGE;
    } else {
        ogImage = authorPic || DEFAULT_OG_IMAGE;
    }

    const safeTitle = escapeHtml(titleBase);
    const safeDesc = escapeHtml(description);
    const safeUrl = escapeHtml(canonicalUrl);
    const safeImage = escapeHtml(ogImage);
    const safeSite = escapeHtml(siteUrl.replace(/\/$/, ''));

    const videoTags =
        ogVideo && ogType === 'video.other'
            ? `
    <meta property="og:video" content="${escapeHtml(ogVideo)}" />
    <meta property="og:video:secure_url" content="${escapeHtml(ogVideo)}" />
    <meta property="og:video:type" content="${ogVideoType}" />
    <meta property="og:video:width" content="1280" />
    <meta property="og:video:height" content="720" />`
            : '';

    const twitterCard = ogType === 'video.other' ? 'summary_large_image' : 'summary_large_image';

    const redirectTarget = `${siteUrl.replace(/\/$/, '')}/social?post=${encodeURIComponent(post.id)}`;

    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <link rel="canonical" href="${safeUrl}" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:site_name" content="Brainet" />
    <meta property="og:locale" content="fr_FR" />
    ${videoTags}
    <meta name="twitter:card" content="${twitterCard}" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;padding:28px 20px;max-width:520px;margin:0 auto;color:#0f172a;background:#f8fafc;">
    <p style="margin:0 0 12px;font-size:15px;line-height:1.5;">${safeDesc}</p>
    <p style="margin:0;"><a href="${escapeHtml(redirectTarget)}" style="display:inline-block;padding:12px 20px;background:#0f172a;color:#fff;text-decoration:none;border-radius:10px;font-weight:600;">Voir sur Brainet</a></p>
    <p style="margin:20px 0 0;font-size:12px;color:#64748b;">lebrainet.com</p>
</body>
</html>`;
}
