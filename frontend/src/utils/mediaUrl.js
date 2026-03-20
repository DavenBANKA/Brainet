const API_ORIGIN = process.env.REACT_APP_API_ORIGIN || 'https://lebrainet.com';

export const resolveMediaUrl = (value) => {
  if (!value || typeof value !== 'string') return '';

  const trimmed = value.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('https//')) {
    return `https://${trimmed.slice('https//'.length)}`;
  }

  if (trimmed.startsWith('http//')) {
    return `http://${trimmed.slice('http//'.length)}`;
  }

  // Prevent mixed-content in production when old records store localhost media URLs.
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    const path = trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, '');
    return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }

  if (trimmed.startsWith('/')) {
    return `${API_ORIGIN}${trimmed}`;
  }

  return `${API_ORIGIN}/${trimmed}`;
};
