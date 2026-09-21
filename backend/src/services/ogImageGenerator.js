/**
 * Service de génération d'images Open Graph dynamiques
 * Génère des images PNG pour les posts sans média (WhatsApp, Facebook, LinkedIn exigent PNG/JPEG)
 */

import { mediaServiceClient } from './mediaServiceClient.js';

/**
 * Crée une image PNG à partir d'un SVG brut.
 * La rasterisation est déléguée au media-service (Rust / resvg).
 */
async function svgToPng(svgString) {
    return mediaServiceClient.svgToPng(svgString);
}

/**
 * Génère une image SVG pour les posts texte
 */
function generateTextPostSvg(author, content, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    const truncatedContent = content.length > 150 ? content.substring(0, 150) + '...' : content;
    
    return `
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
    <text x="600" y="570" font-family="Arial, sans-serif" font-size="16" fill="#64748b" text-anchor="middle">Le réseau social professionnel</text>
</svg>`;
}

/**
 * Génère une image SVG pour les posts vidéo
 */
function generateVideoPostSvg(author, title, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    
    return `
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
}

/**
 * Génère une image SVG pour les posts document
 */
function generateDocumentPostSvg(author, filename, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    
    return `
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
    
    <!-- Document Icon (SVG natif, pas d'emoji) -->
    <rect x="540" y="180" width="120" height="150" rx="8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
    <path d="M620,180 L660,220 L660,180 Z" fill="#94a3b8"/>
    <rect x="560" y="210" width="80" height="4" rx="2" fill="#cbd5e1"/>
    <rect x="560" y="225" width="60" height="4" rx="2" fill="#cbd5e1"/>
    <rect x="560" y="240" width="70" height="4" rx="2" fill="#cbd5e1"/>
    <rect x="560" y="255" width="50" height="4" rx="2" fill="#cbd5e1"/>
    
    <!-- Author Avatar -->
    <circle cx="140" cy="150" r="40" fill="#667eea"/>
    <text x="140" y="165" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle">${authorInitial}</text>
    
    <!-- Author Name -->
    <text x="200" y="155" font-family="Arial, sans-serif" font-size="28" font-weight="600" fill="#0f172a">${escapeXml(author)}</text>
    
    ${group ? `<text x="200" y="185" font-family="Arial, sans-serif" font-size="18" fill="#64748b">${escapeXml(group)}</text>` : ''}
    
    <!-- Document Name -->
    <text x="600" y="400" font-family="Arial, sans-serif" font-size="24" font-weight="600" fill="#334155" text-anchor="middle">${escapeXml(filename || 'Document')}</text>
    
    <!-- Footer -->
    <text x="600" y="500" font-family="Arial, sans-serif" font-size="20" font-weight="600" fill="#667eea" text-anchor="middle">Document partagé sur Brainet</text>
</svg>`;
}

/**
 * Génère une image SVG pour les posts localisation
 */
function generateLocationPostSvg(author, address, group = null) {
    const authorInitial = author.charAt(0).toUpperCase();
    
    return `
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
    
    <!-- Location Pin (SVG natif) -->
    <path d="M600,200 C570,200 545,225 545,255 C545,300 600,360 600,360 C600,360 655,300 655,255 C655,225 630,200 600,200 Z" fill="#ef4444"/>
    <circle cx="600" cy="255" r="20" fill="white"/>
    
    <!-- Author Avatar -->
    <circle cx="140" cy="150" r="40" fill="#667eea"/>
    <text x="140" y="165" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle">${authorInitial}</text>
    
    <!-- Author Name -->
    <text x="200" y="155" font-family="Arial, sans-serif" font-size="28" font-weight="600" fill="#0f172a">${escapeXml(author)}</text>
    
    ${group ? `<text x="200" y="185" font-family="Arial, sans-serif" font-size="18" fill="#64748b">${escapeXml(group)}</text>` : ''}
    
    <!-- Address -->
    <text x="600" y="420" font-family="Arial, sans-serif" font-size="22" fill="#334155" text-anchor="middle">${escapeXml(address || 'Localisation partagée')}</text>
    
    <!-- Footer -->
    <text x="600" y="500" font-family="Arial, sans-serif" font-size="20" font-weight="600" fill="#667eea" text-anchor="middle">Localisation sur Brainet</text>
</svg>`;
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
    generateTextPostImage: generateTextPostSvg,
    generateVideoPostImage: generateVideoPostSvg,
    generateDocumentPostImage: generateDocumentPostSvg,
    generateLocationPostImage: generateLocationPostSvg,
    svgToPng
};
