import { supabase } from '../../config/supabase.js';
import { resolveCallerIds } from '../../platform/identity.js';
import { createPrivacyContext, denied } from '../social/privacy.js';

export async function conversationAccess(req, conversationId, { sending = false, db = supabase, resolveIds = resolveCallerIds } = {}) {
  if (typeof conversationId !== 'string' || !conversationId || conversationId.length > 128) throw Object.assign(new Error('Conversation invalide.'), { status: 400 });
  const ids = await resolveIds(req);
  const { data, error } = await db.from('conversation_participants')
    .select('user_id,user_type,blocked_by_me').eq('conversation_id', conversationId);
  if (error) throw error;
  const participant = data?.find(p => ids.has(String(p.user_id)) && p.user_type === req.user.role);
  if (!participant) throw Object.assign(new Error('Accès à cette conversation refusé.'), { status: 403 });
  if (sending && data.some(p => p.blocked_by_me)) {
    throw Object.assign(new Error('Cette conversation est bloquée.'), { status: 403 });
  }
  if (sending) {
    const privacy = await createPrivacyContext(req.user.userId, db);
    for (const other of data.filter(p => !ids.has(String(p.user_id)) && p.user_type === 'student')) {
      if (!await privacy.permits(other.user_id, 'messages')) throw denied('Ce compte ne permet pas les messages de votre compte.');
    }
  }
  return participant;
}
