import express from 'express';
import { supabase } from '../../config/supabase.js';
import { authenticateToken, requireStudent } from '../../middleware/auth.js';
import { findStudent, publicStudent } from '../../platform/memberIdentity.js';
import { messagingService } from '../../services/messagingService.js';

const router = express.Router();
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const run = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (error) { next(error); } };
const text = (value, max, label, required = true) => {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw fail(`${label} invalide.`);
  return value.trim();
};
router.use(authenticateToken, requireStudent);
// The principal is always resolved from the verified token, never from the request body.
router.use(async (req, res, next) => {
  try {
    req.member = await findStudent(supabase, req.user.userId);
    if (!req.member) throw fail('Profil introuvable.', 404);
    if (['banned', 'suspended'].includes(req.member.status)) throw fail('Compte suspendu.', 403);
    next();
  } catch (error) { next(error); }
});
router.put('/profile', run(async (req, res) => {
  const displayName = text(req.body.displayName, 50, 'Nom');
  const username = text(req.body.username, 30, 'Pseudo').toLowerCase();
  if (!/^[a-z0-9._]{3,30}$/.test(username)) throw fail('Pseudo invalide.');
  const links = req.body.links || [];
  if (!Array.isArray(links) || links.length > 3 || links.some((link) => {
    try { const u = new URL(link); return !['https:', 'http:'].includes(u.protocol) || String(link).length > 2000; } catch { return true; }
  })) throw fail('Liens invalides.');
  const settings = { ...req.member.settings, username, pronouns: text(req.body.pronouns || '', 50, 'Pronoms', false), links };
  const names = displayName.split(/\s+/);
  const { data, error } = await supabase.from('students').update({ first_name: names.shift(), last_name: names.join(' '), bio: text(req.body.bio || '', 150, 'Biographie', false), location: text(req.body.location || '', 120, 'Localisation', false), settings }).eq('id', req.member.id).select('id').single();
  if (error?.code === '23505') throw fail('Ce pseudo est déjà pris.', 409);
  if (error) throw error;
  res.json(data);
}));
router.get('/sessions', run(async (req, res) => {
  const { data, error } = await supabase.from('member_sessions').select('id,device,created_at,last_seen_at,expires_at').eq('member_id', String(req.member.id)).is('revoked_at', null).gt('expires_at', new Date().toISOString()).order('last_seen_at', { ascending: false });
  if (error) throw error;
  res.json((data || []).map(session => ({ ...session, current: session.id === req.user.sid })));
}));
router.post('/sessions/revoke-others', run(async (req, res) => {
  if (!req.user.sid) throw fail('Reconnectez-vous avant de gérer vos sessions.', 409);
  const { error } = await supabase.from('member_sessions').update({ revoked_at: new Date().toISOString() }).eq('member_id', String(req.member.id)).neq('id', req.user.sid).is('revoked_at', null);
  if (error) throw error;
  res.json({ success: true });
}));
router.delete('/sessions/:id', run(async (req, res) => {
  const { error } = await supabase.from('member_sessions').update({ revoked_at: new Date().toISOString() }).eq('member_id', String(req.member.id)).eq('id', req.params.id);
  if (error) throw error;
  res.json({ success: true });
}));
router.put('/privacy', run(async (req, res) => {
  const privacy = {};
  if (!['public', 'private'].includes(req.body.visibility || 'public')) throw fail('Visibilité invalide.');
  privacy.visibility = req.body.visibility || 'public';
  for (const key of ['messages', 'comments', 'mentions', 'collaborations']) {
    if (!['everyone', 'followers', 'nobody'].includes(req.body[key] || 'everyone')) throw fail('Règle de confidentialité invalide.');
    privacy[key] = req.body[key] || 'everyone';
  }
  const { error } = await supabase.from('students').update({ settings: { ...req.member.settings, privacy } }).eq('id', req.member.id);
  if (error) throw error;
  res.json({ privacy });
}));
router.post('/reports', run(async (req, res) => {
  const targetType = ['student','organization'].includes(req.body.targetType) ? 'profile' : req.body.targetType;
  if (!['post','comment','reel','moment','combined','profile','community'].includes(targetType)) throw fail('Type de signalement invalide.');
  const { data, error } = await supabase.from('moderation_reports').insert({ reporter_id: String(req.member.id), target_type: targetType, target_id: text(req.body.targetId, 128, 'Cible'), reason: text(req.body.reason, 120, 'Motif'), description: text(req.body.details || '', 5000, 'Précisions', false) }).select('id,status').single();
  if (error) throw error;
  res.status(201).json(data);
}));
router.post('/support', run(async (req, res) => {
  const category = req.body.category || 'general';
  if (!['general','account','security','post','messaging','referral','badge','report'].includes(category)) throw fail('Catégorie invalide.');
  const { data, error } = await supabase.rpc('brainet_create_support_ticket', { p_member_id: String(req.member.id), p_subject: text(req.body.subject, 150, 'Sujet'), p_message: text(req.body.message, 5000, 'Message'), p_category: category });
  if (error) throw error;
  res.status(201).json(data);
}));
router.get('/support', run(async (req, res) => {
  const { data, error } = await supabase.from('admin_support_tickets').select('id,subject,category,status,created_at,admin_support_messages(id,sender_type,body,created_at)').eq('member_id', String(req.member.id)).order('created_at', { ascending: false });
  if (error) throw error;
  res.json(data);
}));
router.get('/blocked', run(async (req, res) => {
  const conversations = await messagingService.getConversations(String(req.member.uid || req.member.id));
  res.json(conversations.filter((c) => c.blockedByMe).map((c) => ({ conversation_id: c.id, name: c.otherParticipant?.name || 'Membre' })));
}));
router.get('/follow-requests', run(async (req, res) => {
  const { data, error } = await supabase.from('member_follow_requests').select('id,follower_id,follower_type,created_at').eq('target_id', String(req.member.id));
  if (error) throw error;
  res.json(await Promise.all((data || []).map(async request => {
    const follower = request.follower_type === 'student' ? await findStudent(supabase, request.follower_id) : null;
    return { ...request, profile: follower ? publicStudent(follower) : { name: 'Membre Brainet' } };
  })));
}));
router.post('/follow-requests/:id', run(async (req, res) => {
  if (typeof req.body.accept !== 'boolean') throw fail('Décision requise.');
  const { data, error } = await supabase.rpc('brainet_decide_follow_request', { p_request_id: req.params.id, p_member_id: String(req.member.id), p_accept: req.body.accept });
  if (error) throw error;
  res.json(data);
}));
export default router;
