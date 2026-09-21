// Helpers purs extraits de SocialFeed.js (aucun JSX, aucun état React).
// Certification de post, résolution de médias, formatage, filtrage du feed.
import { getAvatarUrl } from '../../utils/imageUtils';

// ── Suivi des vues : timestamp du dernier incrément par postId (anti-spam scroll) ──
export const viewedPostsTimestamps = new Map();

// ── Certification de post (calculée à la volée, sans DB) ───────────────────
// Points : like=1, commentaire=5, repost=7, partage=10
// Niveaux : Bronze ≥500 | Argent ≥5000 | Or ≥50000 | Diamant ≥500000
export const POST_CERTIF_LEVELS = [
    { key: 'diamond', label: 'Diamant', threshold: 500000, img: '/images/diamant.png' },
    { key: 'gold',    label: 'Or',      threshold: 50000,  img: '/images/or.png'      },
    { key: 'silver',  label: 'Argent',  threshold: 5000,   img: '/images/argent.png'  },
    { key: 'bronze',  label: 'Bronze',  threshold: 500,    img: '/images/bronze.png'  },
];

export const getPostPoints = (post) => {
    const likes    = post.likes_count    || 0;
    const comments = post.comments_count || 0;
    const reposts  = post.reposts_count  || 0;
    const shares   = post.shares_count   || 0;
    return likes * 1 + comments * 5 + reposts * 7 + shares * 10;
};

export const getCertificationFromPoints = (pts) =>
    POST_CERTIF_LEVELS.find(l => pts >= l.threshold) || null;

export const getPostCertification = (post) =>
    getCertificationFromPoints(getPostPoints(post));

// Extrait les postIds des slides depuis le media_url d'un album
export const getAlbumSlideIds = (post) => {
    if (post.media_type !== 'album') return null;
    try {
        const data = typeof post.media_url === 'string' ? JSON.parse(post.media_url) : post.media_url;
        const slides = data?.slides;
        if (!Array.isArray(slides)) return null;
        const ids = slides.map(s => s.postId).filter(Boolean);
        return ids.length > 0 ? ids : null;
    } catch {
        return null;
    }
};

/** Menu « … » du post : feuille du bas (mobile) vs popup ancrée (desktop) */
export const POST_OVERFLOW_SHEET_MEDIA = '(max-width: 768px)';

/** Média téléchargeable (image / vidéo / carrousel : 1ère image) pour le menu « … » */
export function getPostMediaDownloadInfo(post) {
    const rawUrl = post?.media_url;
    const mt = post?.media_type;
    if (!rawUrl || mt === 'document' || mt === 'location') return null;

    const urlStr = String(rawUrl);

    if (mt === 'video' || /\.(mp4|webm|mov|avi|m4v)(\?|#|$)/i.test(urlStr)) {
        const url = getAvatarUrl(rawUrl);
        const ext = (urlStr.split('.').pop() || 'mp4').split(/[?#]/)[0];
        return { url, filename: `brainet-post-${post.id}.${ext}` };
    }

    if (mt === 'images') {
        try {
            const arr = typeof rawUrl === 'string' ? JSON.parse(rawUrl) : rawUrl;
            const first = Array.isArray(arr) && arr.length ? arr[0] : null;
            if (!first) return null;
            const url = getAvatarUrl(first);
            const ext = (String(first).split('.').pop() || 'jpg').split(/[?#]/)[0];
            return { url, filename: `brainet-post-${post.id}-1.${ext}` };
        } catch {
            return null;
        }
    }

    if (mt === 'image' || /\.(jpe?g|png|gif|webp|bmp|svg)(\?|#|$)/i.test(urlStr)) {
        const url = getAvatarUrl(rawUrl);
        const ext = (urlStr.split('.').pop() || 'jpg').split(/[?#]/)[0];
        return { url, filename: `brainet-post-${post.id}.${ext}` };
    }

    return null;
}

export async function triggerPostMediaDownload(url, filename) {
    try {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('fetch failed');
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(objectUrl);
    } catch {
        const a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
}

/** Ratios Instagram feed : portrait max 4:5, paysage max 1.91:1 */
export const IG_ASPECT_MIN = 4 / 5;   // 0.8  — le plus haut
export const IG_ASPECT_MAX = 1.91;    // paysage large
export const clampIgAspect = (w, h) => {
    if (!w || !h) return 1;
    const raw = w / h;
    return Math.min(IG_ASPECT_MAX, Math.max(IG_ASPECT_MIN, raw));
};

/** Aperçu carré type grille profil (Instagram) */
export const getProfilePostThumb = (post) => {
    const effective = !post.content && post.original_post ? post.original_post : post;
    let url = effective?.media_url;
    const mediaType = effective?.media_type;

    // Extraire l'URL si c'est du JSON (cas des slides d'album)
    if (url && typeof url === 'string' && (url.startsWith('{') || url.startsWith('['))) {
        try {
            const parsed = JSON.parse(url);
            if (parsed.url) url = parsed.url;
            else if (Array.isArray(parsed) && parsed[0]?.url) url = parsed[0].url;
            else if (parsed.slides && Array.isArray(parsed.slides) && parsed.slides[0]?.mediaUrl) {
                // Cas d'un album complet
                const firstSlide = parsed.slides[0];
                if (typeof firstSlide.mediaUrl === 'string' && (firstSlide.mediaUrl.startsWith('{') || firstSlide.mediaUrl.startsWith('['))) {
                    const inner = JSON.parse(firstSlide.mediaUrl);
                    url = inner.url || (Array.isArray(inner) ? inner[0]?.url : null);
                } else {
                    url = firstSlide.mediaUrl;
                }
            }
        } catch (e) { }
    }

    if (!url) {
        const t = (effective?.content || '').trim();
        return { type: 'text', preview: t.slice(0, 120) };
    }
    if (mediaType === 'images' || mediaType === 'album') {
        try {
            const arr = typeof url === 'string' ? JSON.parse(url) : url;
            const first = Array.isArray(arr) && arr.length ? arr[0] : (arr.slides ? arr.slides[0]?.mediaUrl : null);
            return first ? { type: 'image', src: getAvatarUrl(first) } : { type: 'text', preview: '' };
        } catch {
            return { type: 'image', src: getAvatarUrl(url) };
        }
    }
    if (mediaType === 'video' || (typeof url === 'string' && /\.(mp4|webm|mov|avi)$/i.test(url))) {
        return { type: 'video', src: getAvatarUrl(url) };
    }
    if (mediaType === 'document') {
        return { type: 'doc' };
    }
    return { type: 'image', src: getAvatarUrl(url) };
};

export const generateAlias = (user) => {
  if (!user) return 'utilisateur';

  const firstName = user.firstName || user.first_name || '';
  const lastName = user.lastName || user.last_name || '';
  const name = user.name || '';

  let fullName = '';
  if (firstName && lastName) {
    fullName = `${firstName}${lastName}`;
  } else if (name) {
    fullName = name.replace(/\s+/g, ''); // Supprimer les espaces
  } else {
    fullName = 'utilisateur';
  }

  return fullName.toLowerCase();
};

// Formate un nombre en format compact (1K, 1.5K, 1M...)
export const formatCount = (n) => {
    if (!n || n < 1000) return n || 0;
    if (n < 1000000) {
        const k = n / 1000;
        return (k % 1 === 0 ? k : parseFloat(k.toFixed(1))) + 'K';
    }
    const m = n / 1000000;
    return (m % 1 === 0 ? m : parseFloat(m.toFixed(1))) + 'M';
};

// Fonction pour formater la date au style Twitter
export const formatTwitterDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();

  const diffMs = now - date;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  // Si posté il y a moins de 24h
  if (diffHours < 24) {
    if (diffHours < 1) {
        const diffMins = Math.floor(diffMs / (1000 * 60));
        if (diffMins < 1) return 'À l\'instant';
        return `${diffMins}m`;
    }
    return `${diffHours}h`;
  }

  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun',
                  'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

  const month = months[date.getMonth()];
  const day = date.getDate();

  return `${month}, ${day}`;
};

export const filterAlbumSlides = (posts) => {
    if (!Array.isArray(posts)) return [];
    return posts.filter(p => {
        // Exclure les reels et moments du feed normal (fallback frontend si backend pas redémarré)
        if (p.media_type === 'reel' || p.media_type === 'moment' || p.media_type === 'live') return false;
        if (!p.media_url) return true;
        try {
            const muStr = typeof p.media_url === 'string' ? p.media_url : JSON.stringify(p.media_url);
            return !muStr.includes('parentAlbumId') && !muStr.includes('frontendAlbumId');
        } catch {
            return true;
        }
    });
};

// ── Persistance des suppressions de posts côté front (localStorage) ──────────
export const getDeletedPostIds = () => {
    try {
        const stored = localStorage.getItem('deleted_post_ids');
        return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
        return new Set();
    }
};

export const addDeletedPostId = (postId) => {
    try {
        const stored = localStorage.getItem('deleted_post_ids');
        const list = stored ? JSON.parse(stored) : [];
        if (!list.includes(postId)) {
            list.push(postId);
            localStorage.setItem('deleted_post_ids', JSON.stringify(list));
        }
    } catch {
        /* ignore */
    }
};

export const filterDeletedPosts = (postsList) => {
    if (!postsList || !Array.isArray(postsList)) return postsList;
    const deletedIds = getDeletedPostIds();
    if (deletedIds.size === 0) return postsList;
    return postsList.filter(p => p && !deletedIds.has(p.id));
};
