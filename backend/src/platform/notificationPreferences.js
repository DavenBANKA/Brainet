import { supabase } from '../config/supabase.js';
import { findStudent } from './memberIdentity.js';

export const notificationKeys = ['enabled', 'likes', 'comments', 'follows', 'follow_requests', 'mentions', 'collaborations', 'messages', 'groups', 'communities'];
export function allowsNotification(settings, type) {
  const preferences = settings?.notifications || {};
  if (preferences.enabled === false) return false;
  const value = String(type || '').toLowerCase();
  const category = value.includes('collab') ? 'collaborations'
    : value.includes('request') && value.includes('follow') ? 'follow_requests'
    : value.includes('follow') ? 'follows'
    : value.includes('like') || value.includes('reaction') ? 'likes'
    : value.includes('comment') || value.includes('reply') ? 'comments'
    : value.includes('mention') || value.includes('tag') ? 'mentions'
    : value.includes('message') ? 'messages'
    : value.includes('community') ? 'communities'
    : value.includes('group') ? 'groups' : null;
  return !category || preferences[category] !== false;
}

export async function notificationRecipient(id, type, db = supabase) {
  const member = await findStudent(db, String(id), 'id,uid,settings,status');
  return member && !['banned', 'suspended'].includes(member.status) && allowsNotification(member.settings, type) ? member : null;
}

export function validateNotificationSettings(incoming) {
  if (!incoming || Array.isArray(incoming) || typeof incoming !== 'object' ||
      Object.keys(incoming).some(key => key !== 'notifications')) {
    throw Object.assign(new Error('Ces paramètres doivent être modifiés dans leur formulaire dédié.'), { status: 400 });
  }
  const preferences = incoming.notifications;
  if (!preferences || Array.isArray(preferences) || typeof preferences !== 'object' ||
      Object.entries(preferences).some(([key, value]) => !notificationKeys.includes(key) || typeof value !== 'boolean')) {
    throw Object.assign(new Error('Préférences de notification invalides.'), { status: 400 });
  }
  return { notifications: { ...preferences } };
}
