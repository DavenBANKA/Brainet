// Utilitaires pour le partage de contenu

/**
 * Lien public d’un post (Open Graph servi par le backend sur GET /post/:id).
 * En local, définir REACT_APP_SHARE_OG_BASE=http://localhost:5000 pour que WhatsApp lise les métas.
 */
export const generatePostShareUrl = (postId) => {
    const utm = 'utm_source=share&utm_medium=social&utm_campaign=brainet_post';
    const base =
        (typeof process !== 'undefined' &&
            (process.env.REACT_APP_SHARE_OG_BASE || process.env.REACT_APP_PUBLIC_SITE_URL)) ||
        (typeof window !== 'undefined' ? window.location.origin : '');
    const clean = String(base).replace(/\/$/, '');
    return `${clean}/post/${postId}?${utm}`;
};

export const generateShareUrl = (postId, type = 'post') => {
    const baseUrl = window.location.origin;

    switch (type) {
        case 'post':
            return generatePostShareUrl(postId);
        case 'profile':
            return `${baseUrl}/dashboard?user=${postId}`;
        default:
            return `${baseUrl}/dashboard`;
    }
};

export const shareToSocial = (url, text = '', platform = 'twitter') => {
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);
    
    const shareUrls = {
        twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
        whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
        telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`
    };
    
    if (shareUrls[platform]) {
        window.open(shareUrls[platform], '_blank', 'width=600,height=400');
    }
};

export const copyToClipboard = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        // Fallback pour les navigateurs plus anciens
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        return true;
    }
};