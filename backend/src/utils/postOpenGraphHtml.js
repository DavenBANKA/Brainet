/**
 * HTML statique avec Open Graph pour prévisualisations (WhatsApp, Facebook, LinkedIn).
 * Les robots ne voient pas le JS React : cette page doit être servie par le même domaine que le lien partagé.
 */
import { supabase } from '../config/supabase.js';
import { assertPostAccess } from '../modules/social/privacy.js';

const DEFAULT_OG_IMAGE = process.env.OG_DEFAULT_IMAGE || 'https://www.lebrainet.com/blo.png';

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

    // Si c'est déjà une URL complète (http:// ou https://), la retourner telle quelle
    if (p.startsWith('http://') || p.startsWith('https://')) {
        return p.replace(/^http:\/\//i, 'https://');
    }

    // Sinon, construire l'URL complète avec le base URL
    const base = (apiPublicBase || '').replace(/\/$/, '');
    const joined = `${base}${p.startsWith('/') ? '' : '/'}${p}`;
    return joined.replace(/^http:\/\//i, 'https://');
}

/** Première image pour posts multi-images (JSON ou URL seule) */
function pickOgImage(mediaUrl, mediaType, apiPublicBase) {
    if (!mediaUrl) return null;
    const mt = (mediaType || '').toLowerCase();

    // Pour les images (simples ou multiples)
    if (mt === 'images' || mt === 'image') {
        const s = String(mediaUrl).trim();
        // Si c'est un tableau JSON, prendre la première image
        if (s.startsWith('[')) {
            try {
                const arr = JSON.parse(s);
                if (Array.isArray(arr) && arr.length > 0 && arr[0]) {
                    return resolveMediaUrl(String(arr[0]), apiPublicBase);
                }
            } catch {
                /* ignore */
            }
        }
        // Sinon c'est une URL simple
        return resolveMediaUrl(s, apiPublicBase);
    }

    // Pour les autres types, essayer quand même de résoudre l'URL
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
    // Link preview crawlers are anonymous: never disclose a private post.
    try { await assertPostAccess(null, postId); }
    catch (error) { if ([403, 404].includes(error.status)) return null; throw error; }
    const { data: post, error } = await supabase
        .from('social_posts')
        .select('*')
        .eq('id', postId)
        .is('deleted_at', null) // Exclure les posts supprimés
        .single();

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
/**
 * Génère une image Open Graph dynamique pour les posts sans image
 */
function generateDynamicOgImage(post, type, siteUrl) {
    // Pour l'instant, on utilise une URL qui pointe vers un endpoint de génération d'image
    // Tu pourras implémenter un service de génération d'image plus tard
    const params = new URLSearchParams({
        type: type,
        author: post.author ? `${post.author.first_name || ''} ${post.author.last_name || ''}`.trim() : 'Brainet',
        content: (post.content || '').substring(0, 150),
        group: post.group?.name || ''
    });

    return `${siteUrl}/api/og-image?${params.toString()}`;
}

export function buildOpenGraphHtml(post, opts) {
    const { siteUrl, apiPublicBase, canonicalUrl } = opts;

    console.log('[OG] Building Open Graph for post:', post.id);
    console.log('[OG] Media type:', post.media_type);
    console.log('[OG] Media URL:', post.media_url);
    console.log('[OG] API Public Base:', apiPublicBase);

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
            : 'Publication sur Brainet — le réseau social professionnel.';

    const mediaType = (post.media_type || 'text').toLowerCase();
    let ogType = 'article';
    let ogImage = DEFAULT_OG_IMAGE;
    let ogVideo = null;
    let ogVideoType = 'video/mp4';
    let videoWidth = '1280';
    let videoHeight = '720';

    const authorPic = resolveMediaUrl(post.author?.avatar_url, apiPublicBase);
    const authorNameForOg = post.author
        ? `${post.author.first_name || ''} ${post.author.last_name || ''}`.trim() || 'Brainet'
        : 'Brainet';

    // Helper : construit l'URL de l'image OG dynamique (PNG) pour les posts sans media
    function buildDynamicOgImageUrl(type, extra = {}) {
        const params = new URLSearchParams({
            type,
            author: authorNameForOg,
            content: (post.content || '').substring(0, 150),
            group: post.group?.name || '',
            ...extra
        });
        return `${apiPublicBase}/api/og-image?${params.toString()}`;
    }

    // VIDÉO - Style YouTube
    if (mediaType === 'video' && post.media_url) {
        ogType = 'video.other';
        ogVideo = resolveMediaUrl(post.media_url, apiPublicBase);

        // 1) Vérifier thumbnail_url en BDD
        // 2) Sinon, essayer le thumbnail auto-généré (_thumb.jpg) sur le meme path
        if (post.thumbnail_url) {
            ogImage = resolveMediaUrl(post.thumbnail_url, apiPublicBase);
        } else {
            // Essayer le thumbnail auto-généré : si video = /uploads/xxx.mp4 → thumbnail = /uploads/xxx_thumb.jpg
            const videoPath = String(post.media_url || '');
            const thumbPath = videoPath.replace(/\.[^/.]+$/, '_thumb.jpg');
            ogImage = resolveMediaUrl(thumbPath, apiPublicBase);
            console.log('[OG] Video - trying auto thumbnail:', ogImage);
        }

        const lower = (post.media_url || '').toLowerCase();
        if (lower.includes('.webm')) ogVideoType = 'video/webm';
        else if (lower.includes('.mov')) ogVideoType = 'video/quicktime';

        console.log('[OG] Video post - Using thumbnail:', ogImage);
    }
    // IMAGES
    else if (mediaType === 'images' || mediaType === 'image') {
        const img = pickOgImage(post.media_url, mediaType, apiPublicBase);
        if (img) {
            ogImage = img;
            console.log('[OG] Using post image:', img);
        } else {
            ogImage = authorPic || DEFAULT_OG_IMAGE;
            console.log('[OG] Fallback to author pic or default:', ogImage);
        }
    }
    // DOCUMENT - Image OG dynamique PNG
    else if (mediaType === 'document' || mediaType === 'pdf' || mediaType === 'application/pdf') {
        ogImage = buildDynamicOgImageUrl('document', { filename: post.media_url?.split('/').pop() || 'Document' });
        console.log('[OG] Document post - Using dynamic OG image');
    }
    // LOCALISATION - Image OG dynamique PNG
    else if (mediaType === 'location' || post.location) {
        const loc = post.location;
        ogImage = buildDynamicOgImageUrl('location', { address: loc ? `${loc.latitude},${loc.longitude}` : '' });
        console.log('[OG] Location post - Using dynamic OG image');
    }
    // TEXTE - Image OG dynamique PNG
    else if (mediaType === 'text' || !mediaType) {
        ogImage = buildDynamicOgImageUrl('text');
        console.log('[OG] Text post - Using dynamic OG image');
    }
    // REPOST - Image OG dynamique PNG
    else if (mediaType === 'repost') {
        ogImage = buildDynamicOgImageUrl('text');
        console.log('[OG] Repost - Using dynamic OG image');
    }
    // AUTRES - Image OG dynamique PNG
    else {
        ogImage = buildDynamicOgImageUrl('text');
    }

    const safeTitle = escapeHtml(titleBase);
    const safeDesc = escapeHtml(description);
    const safeUrl = escapeHtml(canonicalUrl);
    const safeImage = escapeHtml(ogImage);
    const safeSite = escapeHtml(siteUrl.replace(/\/$/, ''));

    console.log('[OG] Final OG Image:', ogImage);
    console.log('[OG] OG Type:', ogType);

    // Tags vidéo pour les posts vidéo (style YouTube)
    const videoTags =
        ogVideo && ogType === 'video.other'
            ? `
    <meta property="og:video" content="${escapeHtml(ogVideo)}" />
    <meta property="og:video:secure_url" content="${escapeHtml(ogVideo)}" />
    <meta property="og:video:type" content="${ogVideoType}" />
    <meta property="og:video:width" content="${videoWidth}" />
    <meta property="og:video:height" content="${videoHeight}" />
    <meta name="twitter:player" content="${escapeHtml(ogVideo)}" />
    <meta name="twitter:player:width" content="${videoWidth}" />
    <meta name="twitter:player:height" content="${videoHeight}" />`
            : '';

    // Type de carte Twitter selon le type de contenu
    let twitterCard = 'summary_large_image';
    if (ogType === 'video.other') {
        twitterCard = 'player';
    }

    // Ajouter des meta tags spécifiques selon le type
    let additionalMeta = '';

    if (mediaType === 'document' || mediaType === 'pdf') {
        additionalMeta = `
    <meta property="og:type" content="article" />
    <meta property="article:content_type" content="document" />`;
    } else if (mediaType === 'location' || post.location) {
        const loc = post.location;
        if (loc && loc.latitude && loc.longitude) {
            additionalMeta = `
    <meta property="og:type" content="place" />
    <meta property="place:location:latitude" content="${loc.latitude}" />
    <meta property="place:location:longitude" content="${loc.longitude}" />`;
        }
    }

    const redirectTarget = `${siteUrl.replace(/\/$/, '')}/social?post=${encodeURIComponent(post.id)}`;

    // Icône selon le type de contenu
    let contentIcon = '📄';
    let contentLabel = 'Publication';

    if (mediaType === 'video') {
        contentIcon = '🎥';
        contentLabel = 'Vidéo';
    } else if (mediaType === 'images' || mediaType === 'image') {
        contentIcon = '🖼️';
        contentLabel = 'Photo';
    } else if (mediaType === 'document' || mediaType === 'pdf') {
        contentIcon = '📎';
        contentLabel = 'Document';
    } else if (mediaType === 'location' || post.location) {
        contentIcon = '📍';
        contentLabel = 'Localisation';
    } else if (mediaType === 'repost') {
        contentIcon = '🔄';
        contentLabel = 'Partage';
    }

    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <link rel="canonical" href="${safeUrl}" />

    <!-- Open Graph Meta Tags -->
    <meta property="og:type" content="${ogType}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${safeTitle}" />
    <meta property="og:site_name" content="Brainet" />
    <meta property="og:locale" content="fr_FR" />
    ${videoTags}${additionalMeta}

    <!-- Twitter Card Meta Tags -->
    <meta name="twitter:card" content="${twitterCard}" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />
    <meta name="twitter:image:alt" content="${safeTitle}" />
    <meta name="twitter:site" content="@Brainet" />

    <!-- Additional Meta Tags -->
    <meta name="author" content="${escapeHtml(authorName)}" />
    <meta name="robots" content="index, follow" />
    <meta name="theme-color" content="#0f172a" />

    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .card {
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            max-width: 600px;
            width: 100%;
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 24px;
            color: white;
        }
        .logo {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 8px;
        }
        .content-type {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: rgba(255,255,255,0.2);
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 500;
        }
        .body {
            padding: 24px;
        }
        .author {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 16px;
        }
        .author-avatar {
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: 700;
            font-size: 18px;
        }
        .author-info {
            flex: 1;
        }
        .author-name {
            font-weight: 600;
            font-size: 16px;
            color: #0f172a;
            margin-bottom: 2px;
        }
        .post-meta {
            font-size: 13px;
            color: #64748b;
        }
        .description {
            color: #334155;
            font-size: 15px;
            line-height: 1.6;
            margin-bottom: 20px;
        }
        .cta {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            padding: 14px 28px;
            border-radius: 10px;
            font-weight: 600;
            font-size: 15px;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .cta:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
        }
        .footer {
            padding: 16px 24px;
            background: #f8fafc;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            color: #64748b;
            font-size: 13px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="header">
            <div class="logo">Brainet</div>
            <span class="content-type">
                <span>${contentIcon}</span>
                <span>${contentLabel}</span>
            </span>
        </div>
        <div class="body">
            <div class="author">
                <div class="author-avatar">${escapeHtml(authorName.charAt(0).toUpperCase())}</div>
                <div class="author-info">
                    <div class="author-name">${escapeHtml(authorName)}</div>
                    <div class="post-meta">${post.group?.name ? escapeHtml(post.group.name) + ' · ' : ''}Brainet</div>
                </div>
            </div>
            <div class="description">${safeDesc}</div>
            <a href="${escapeHtml(redirectTarget)}" class="cta">
                <span>Voir sur Brainet</span>
                <span>→</span>
            </a>
        </div>
        <div class="footer">
            Rejoignez la communauté professionnelle · lebrainet.com
        </div>
    </div>
</body>
</html>`;
}
