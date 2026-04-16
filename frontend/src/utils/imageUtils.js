/**
 * Utility functions for handling image URLs
 */

export const getApiBaseUrl = () => {
  const envApiUrl = process.env.REACT_APP_API_URL;
  if (envApiUrl && envApiUrl.trim()) {
    return envApiUrl.replace(/\/api\/?$/, '');
  }

  if (typeof window !== 'undefined' && window.location) {
      if (window.location.port === '3000') {
        return `https://${window.location.hostname}`;
      }
      return window.location.origin;
  }

  return '';
};

const API_BASE_URL = getApiBaseUrl();

/**
 * Get the full URL for an avatar image
 * @param {string} avatarUrl - The avatar URL from the database
 * @returns {string} - The full URL to the avatar image
 */
export const getAvatarUrl = (avatarUrl) => {
  if (!avatarUrl) return null;
  
  // If it's already a full URL (http/https), return as is
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }
  
  // If it's a relative path, prepend the API base URL
  return `${API_BASE_URL}${avatarUrl.startsWith('/') ? '' : '/'}${avatarUrl}`;
};

/**
 * Get the full URL for any uploaded image
 * @param {string} imagePath - The image path from the database
 * @returns {string} - The full URL to the image
 */
export const getImageUrl = (imagePath) => {
  return getAvatarUrl(imagePath);
};

/** URL absolue pour médias (messages, pièces jointes) — gère chemins relatifs, R2, blob/data. */
export const getMediaUrl = (path) => {
  if (path == null || typeof path !== 'string') return '';
  const p = path.trim();
  if (!p) return '';
  if (p.startsWith('http://') || p.startsWith('https://') || p.startsWith('blob:') || p.startsWith('data:')) {
    return p;
  }
  return `${API_BASE_URL}${p.startsWith('/') ? '' : '/'}${p}`;
};

export default {
  getAvatarUrl,
  getImageUrl,
  getMediaUrl
};
