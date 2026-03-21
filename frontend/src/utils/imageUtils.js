/**
 * Utility functions for handling image URLs
 */

const resolveApiBaseUrl = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL;

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    return isLocalHost ? 'http://localhost:5000/api' : `${window.location.origin}/api`;
  }

  return 'http://localhost:5000/api';
};

export const getApiBaseUrl = () => resolveApiBaseUrl();

export const getAssetBaseUrl = () => getApiBaseUrl().replace(/\/api\/?$/, '');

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
  const assetBaseUrl = getAssetBaseUrl();
  return `${assetBaseUrl}${avatarUrl.startsWith('/') ? '' : '/'}${avatarUrl}`;
};

/**
 * Get the full URL for any uploaded image
 * @param {string} imagePath - The image path from the database
 * @returns {string} - The full URL to the image
 */
export const getImageUrl = (imagePath) => {
  return getAvatarUrl(imagePath);
};

const imageUtils = {
  getApiBaseUrl,
  getAssetBaseUrl,
  getAvatarUrl,
  getImageUrl
};

export default imageUtils;
