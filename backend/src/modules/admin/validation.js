export const PERIODS = Object.freeze({
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '3m': 90 * 24 * 60 * 60 * 1000,
  '1y': 365 * 24 * 60 * 60 * 1000,
});

export function parsePeriod(value = '30d', endAt = new Date()) {
  if (!PERIODS[value]) {
    const error = new Error('Période invalide');
    error.status = 400;
    throw error;
  }
  const end = new Date(endAt);
  const start = new Date(end.getTime() - PERIODS[value]);
  return { key: value, start: start.toISOString(), end: end.toISOString() };
}

export function parsePagination(query) {
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 25, 1), 100);
  const offset = Math.max(Number.parseInt(query.offset, 10) || 0, 0);
  return { limit, offset };
}

export function requireText(value, label, max = 2000) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) {
    const error = new Error(`${label} requis`);
    error.status = 400;
    throw error;
  }
  if (text.length > max) {
    const error = new Error(`${label} trop long`);
    error.status = 400;
    throw error;
  }
  return text;
}

export function parseDuration(value) {
  if (value === undefined || value === null || value === '') return null;
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24 * 365) {
    const error = new Error('Durée temporaire invalide');
    error.status = 400;
    throw error;
  }
  return hours;
}
