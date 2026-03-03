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
