/**
 * Service de génération d'images Open Graph dynamiques
 * Génère des images professionnelles pour les posts sans média
 */

/**
 * Génère une image SVG pour les posts texte
 */
export function generateTextPostImage(author, content, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    const truncatedContent = content.length > 150 ? content.substring(0, 150) + '...' : content;
    
    const svg = `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
    </defs>
    
    <!-- Background -->
    <rect width="1200" height="630" fill="url(#grad1)"/>
    
    <!-- Content Card -->
    <rect x="80" y="80" width="1040" height="470" rx="20" fill="white" opacity="0.95"/>
    
    <!-- Author Avatar Circle -->
    <circle cx="140" cy="150" r="40" fill="#667eea"/>
    <text x="140" y="165" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle">${authorInitial}</text>
    
    <!-- Author Name -->
    <text x="200" y="155" font-family="Arial, sans-serif" font-size="28" font-weight="600" fill="#0f172a">${escapeXml(author)}</text>
    
    ${group ? `<text x="200" y="185" font-family="Arial, sans-serif" font-size="18" fill="#64748b">${escapeXml(group)}</text>` : ''}
    
    <!-- Content -->
    <foreignObject x="100" y="220" width="1000" height="250">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: Arial, sans-serif; font-size: 24px; line-height: 1.6; color: #334155; padding: 20px;">
            ${escapeXml(truncatedContent)}
        </div>
    </foreignObject>
    
    <!-- Footer -->
    <text x="600" y="540" font-family="Arial, sans-serif" font-size="20" font-weight="600" fill="#667eea" text-anchor="middle">Brainet</text>
    <text x="600" y="570" font-family="Arial, sans-serif" font-size="16" fill="#64748b" text-anchor="middle">Réseau social professionnel</text>
</svg>`;
    
    return svg;
}

/**
 * Génère une image SVG pour les posts vidéo
 */
export function generateVideoPostImage(author, title, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    
    const svg = `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
    </defs>
    
    <!-- Background -->
    <rect width="1200" height="630" fill="url(#grad1)"/>
    
    <!-- Video Player Card -->
    <rect x="80" y="80" width="1040" height="470" rx="20" fill="#1e293b"/>
    
    <!-- Play Button -->
    <circle cx="600" cy="315" r="80" fill="white" opacity="0.9"/>
    <polygon points="570,285 570,345 640,315" fill="#667eea"/>
    
    <!-- Video Icon -->
    <text x="600" y="240" font-family="Arial, sans-serif" font-size="48" fill="white" text-anchor="middle">🎥</text>
    
    <!-- Author Info Bar -->
    <rect x="80" y="80" width="1040" height="80" rx="20" fill="rgba(0,0,0,0.7)"/>
    
    <!-- Author Avatar -->
    <circle cx="140" cy="120" r="30" fill="#667eea"/>
    <text x="140" y="132" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="white" text-anchor="middle">${authorInitial}</text>
    
    <!-- Author Name -->
    <text x="190" y="130" font-family="Arial, sans-serif" font-size="24" font-weight="600" fill="white">${escapeXml(author)}</text>
    
    <!-- Footer Bar -->
    <rect x="80" y="470" width="1040" height="80" rx="20" fill="rgba(0,0,0,0.7)"/>
    <text x="600" y="520" font-family="Arial, sans-serif" font-size="22" font-weight="600" fill="white" text-anchor="middle">Vidéo sur Brainet</text>
</svg>`;
    
    return svg;
}

/**
 * Génère une image SVG pour les posts document
 */
export function generateDocumentPostImage(author, filename, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    
    const svg = `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
    </defs>
    
    <!-- Background -->
    <rect width="1200" height="630" fill="url(#grad1)"/>
    
    <!-- Document Card -->
    <rect x="80" y="80" width="1040" height="470" rx="20" fill="white" opacity="0.95"/>
    
    <!-- Document Icon -->
    <text x="600" y="280" font-family="Arial, sans-serif" font-size="120" text-anchor="middle">📎</text>
    
    <!-- Author Avatar -->
    <circle cx="140" cy="150" r="40" fill="#667eea"/>
    <text x="140" y="165" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle">${authorInitial}</text>
    
    <!-- Author Name -->
    <text x="200" y="155" font-family="Arial, sans-serif" font-size="28" font-weight="600" fill="#0f172a">${escapeXml(author)}</text>
    
    ${group ? `<text x="200" y="185" font-family="Arial, sans-serif" font-size="18" fill="#64748b">${escapeXml(group)}</text>` : ''}
    
    <!-- Document Name -->
    <text x="600" y="360" font-family="Arial, sans-serif" font-size="24" font-weight="600" fill="#334155" text-anchor="middle">${escapeXml(filename || 'Document')}</text>
    
    <!-- Footer -->
    <text x="600" y="500" font-family="Arial, sans-serif" font-size="20" font-weight="600" fill="#667eea" text-anchor="middle">Document partagé sur Brainet</text>
</svg>`;
    
    return svg;
}

/**
 * Génère une image SVG pour les posts localisation
 */
export function generateLocationPostImage(author, address, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    
    const svg = `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
    </defs>
    
    <!-- Background -->
    <rect width="1200" height="630" fill="url(#grad1)"/>
    
    <!-- Map Card -->
    <rect x="80" y="80" width="1040" height="470" rx="20" fill="white" opacity="0.95"/>
    
    <!-- Location Pin -->
    <text x="600" y="300" font-family="Arial, sans-serif" font-size="140" text-anchor="middle">📍</text>
    
    <!-- Author Avatar -->
    <circle cx="140" cy="150" r="40" fill="#667eea"/>
    <text x="140" y="165" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle">${authorInitial}</text>
    
    <!-- Author Name -->
    <text x="200" y="155" font-family="Arial, sans-serif" font-size="28" font-weight="600" fill="#0f172a">${escapeXml(author)}</text>
    
    ${group ? `<text x="200" y="185" font-family="Arial, sans-serif" font-size="18" fill="#64748b">${escapeXml(group)}</text>` : ''}
    
    <!-- Address -->
    <text x="600" y="380" font-family="Arial, sans-serif" font-size="22" fill="#334155" text-anchor="middle">${escapeXml(address || 'Localisation partagée')}</text>
    
    <!-- Footer -->
    <text x="600" y="500" font-family="Arial, sans-serif" font-size="20" font-weight="600" fill="#667eea" text-anchor="middle">Localisation sur Brainet</text>
</svg>`;
    
    return svg;
}

/**
 * Échappe les caractères XML
 */
function escapeXml(unsafe) {
    if (!unsafe) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

export const ogImageGenerator = {
    generateTextPostImage,
    generateVideoPostImage,
    generateDocumentPostImage,
    generateLocationPostImage
};
