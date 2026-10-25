import { randomUUID } from 'node:crypto';
import { supabase } from '../config/supabase.js';

export async function createMemberSession(member, request, db = supabase) {
  const id = randomUUID();
  const now = new Date();
  const { error } = await db.from('member_sessions').insert({
    id, member_id: String(member.id),
    device: String(request.headers?.['user-agent'] || 'Application Brainet').slice(0, 300),
    created_at: now.toISOString(), last_seen_at: now.toISOString(),
    expires_at: new Date(now.getTime() + 30 * 86400000).toISOString(),
  });
  if (error) throw error;
  return id;
}

export async function assertMemberSession(claims, db = supabase) {
  if (!claims.sid) throw new Error('Reconnectez-vous pour renouveler votre session.');
  const { data, error } = await db.from('member_sessions').select('id,member_id,revoked_at,expires_at,last_seen_at').eq('id', claims.sid).maybeSingle();
  if (error) throw error;
  if (!data || String(data.member_id) !== String(claims.userId) || data.revoked_at || !(Date.parse(data.expires_at) > Date.now())) throw new Error('Session révoquée ou expirée.');
  // Avoid writing on every feed request.
  if (Date.now() - Date.parse(data.last_seen_at) > 300000) {
    const update = await db.from('member_sessions').update({ last_seen_at: new Date().toISOString() }).eq('id', data.id).is('revoked_at', null);
    if (update.error) throw update.error;
  }
  return data;
}
