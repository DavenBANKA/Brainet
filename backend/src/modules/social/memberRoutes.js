import { publish } from '../../platform/realtime.js';
import express from 'express';
import { emails } from '../../platform/emails.js';
import crypto from 'node:crypto';
import { authenticateToken } from '../../middleware/auth.js';
import { supabase } from '../../config/supabase.js';
import { referralService } from '../../services/referralRuntime.js';
import { findStudent } from '../member/context.js';

const router = express.Router();
const PRICE = Number(process.env.BADGE_PRICE_XOF || 2500);
/** Vente du badge : fermée tant que BADGE_SALES_OPEN n'est pas « true » (page « bientôt disponible »). */
const SALES_OPEN = () => process.env.BADGE_SALES_OPEN === 'true';
const WAITLIST = { workspace: 'platform', collection: 'liste-attente-badge' };
const OFFERS = [{ code: 'monthly', label: 'Mensuel', months: 1, amount: PRICE }, { code: 'annual', label: 'Annuel', months: 12, amount: PRICE * 10 }];
router.post('/badge/webhook', async (req, res, next) => { try { const secret = process.env.PAYMENT_WEBHOOK_SECRET; if (!secret) return res.status(503).json({ error: 'Webhook de paiement non configuré.' }); const signature = String(req.headers['x-brainet-signature'] || ''); const expected = crypto.createHmac('sha256', secret).update(`${req.body.reference}:${req.body.status}`).digest('hex'); if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return res.status(401).json({ error: 'Signature invalide.' }); const status = req.body.status === 'paid' ? 'active' : 'past_due'; const { data: current, error: currentError } = await supabase.from('badge_subscriptions').select('*').eq('id', req.body.reference).single(); if (currentError) throw currentError; const providerRef = String(req.body.paymentId || req.body.reference); const { data: known } = await supabase.from('payments').select('id').eq('provider_reference', providerRef).maybeSingle(); if (known) return res.json({ ...current, duplicate: true }); await supabase.from('payments').insert({ member_id: current.member_id, subscription_id: current.id, amount: current.amount, currency: current.currency, status: status === 'active' ? 'succeeded' : 'failed', provider: String(req.body.provider || 'checkout'), provider_reference: providerRef }); if (status === 'active' && current.referral_reward_id) { const { data: reward, error: rewardError } = await supabase.from('referral_rewards').select('reservation_id').eq('id', current.referral_reward_id).single(); if (rewardError) throw rewardError; await referralService.consumeReward(current.member_id, current.referral_reward_id, reward.reservation_id, String(req.body.paymentId || req.body.reference)); } const offer = OFFERS.find((o) => o.code === current.offer_code); const base = current.ends_at && new Date(current.ends_at) > new Date() ? new Date(current.ends_at) : new Date(); if (offer) base.setMonth(base.getMonth() + offer.months); const patch = status === 'active' ? { status, started_at: current.started_at || new Date().toISOString(), ends_at: base.toISOString(), updated_at: new Date().toISOString() } : { status, updated_at: new Date().toISOString() }; const { data, error } = await supabase.from('badge_subscriptions').update(patch).eq('id', req.body.reference).select().single(); if (error) throw error; if (status === 'active') { await supabase.from('students').update({ is_premium: true }).eq('id', current.member_id); const { data: member } = await supabase.from('students').select('email, first_name').eq('id', current.member_id).maybeSingle(); if (member?.email) emails.badgeActivated({ to: member.email, firstName: member.first_name, endsAt: patch.ends_at, amount: current.amount, currency: current.currency || 'XOF' }).catch(() => {}); } res.json(data); } catch (e) { next(e); } });
router.use(authenticateToken);

router.get('/badge/offers', (req, res) => res.json({ currency: 'XOF', available: SALES_OPEN(), offers: SALES_OPEN() ? OFFERS : [], providerConfigured: Boolean(process.env.PAYMENT_CHECKOUT_URL) }));
router.get('/badge/subscriptions', async (req, res, next) => { try { const { data, error } = await supabase.from('badge_subscriptions').select('*').eq('member_id', String(req.user.userId)).order('created_at', { ascending: false }); if (error) throw error; res.json(data || []); } catch (e) { next(e); } });
router.post('/badge/checkout', async (req, res, next) => { try {
  if (!SALES_OPEN()) return res.status(503).json({ error: 'Le badge Brainet sera bientôt disponible.', code: 'BADGE_COMING_SOON' });
  const offer = OFFERS.find((item) => item.code === req.body.offerCode);
  if (!offer) return res.status(400).json({ error: 'Offre invalide.' });
  // Sans prestataire de paiement, ne rien réserver ni créer d'abonnement « en attente » orphelin.
  if (!process.env.PAYMENT_CHECKOUT_URL) return res.status(503).json({ error: 'Le paiement en ligne n’est pas encore disponible.', code: 'PAYMENT_NOT_CONFIGURED' });
  let discount = 0, rewardId = null, reservationId = null;
  if (req.body.rewardId) { const member = await referralService.memberFor(req.user); const reserved = await referralService.reserveReward(member, req.body.rewardId); discount = 10; rewardId = req.body.rewardId; reservationId = reserved.reservationId; }
  const amount = Math.round(offer.amount * (100 - discount) / 100);
  const { data, error } = await supabase.from('badge_subscriptions').insert({ member_id: String(req.user.userId), offer_code: offer.code, status: 'pending', amount, currency: 'XOF', referral_reward_id: rewardId, discount_percent: discount }).select().single();
  if (error) throw error;
  const checkoutBase = process.env.PAYMENT_CHECKOUT_URL;
  res.status(201).json({ subscription: data, reservationId, amount, currency: 'XOF', checkoutUrl: checkoutBase ? `${checkoutBase}${checkoutBase.includes('?') ? '&' : '?'}reference=${encodeURIComponent(data.id)}&amount=${amount}` : null, providerConfigured: Boolean(checkoutBase) });
} catch (e) { next(e); } });
// Annuler : un abonnement actif reste actif jusqu'à sa fin, sans renouvellement ; un paiement en attente est abandonné.
router.post('/badge/subscriptions/:id/cancel', async (req, res, next) => { try { const { data: sub, error: subError } = await supabase.from('badge_subscriptions').select('*').eq('id', req.params.id).eq('member_id', String(req.user.userId)).maybeSingle(); if (subError) throw subError; if (!sub) return res.status(404).json({ error: 'Abonnement introuvable.' }); const patch = sub.status === 'active' ? { auto_renew: false, updated_at: new Date().toISOString() } : { status: 'cancelled', auto_renew: false, updated_at: new Date().toISOString() }; const { data, error } = await supabase.from('badge_subscriptions').update(patch).eq('id', sub.id).select().single(); if (error) throw error; res.json(data); } catch (e) { next(e); } });
router.post('/badge/subscriptions/:id/reactivate', async (req, res, next) => { try { const { data: sub, error: subError } = await supabase.from('badge_subscriptions').select('*').eq('id', req.params.id).eq('member_id', String(req.user.userId)).maybeSingle(); if (subError) throw subError; if (!sub) return res.status(404).json({ error: 'Abonnement introuvable.' }); if (sub.status !== 'active' || (sub.ends_at && new Date(sub.ends_at) < new Date())) return res.status(409).json({ error: 'Seul un abonnement en cours peut être renouvelé. Choisissez une nouvelle offre.' }); const { data, error } = await supabase.from('badge_subscriptions').update({ auto_renew: true, updated_at: new Date().toISOString() }).eq('id', sub.id).select().single(); if (error) throw error; res.json(data); } catch (e) { next(e); } });
router.get('/badge/status', async (req, res, next) => { try {
  const student = await findStudent(String(req.user.userId));
  const keys = [...new Set([String(req.user.userId), student?.id, student?.uid].filter(Boolean).map(String))];
  const { data, error } = await supabase.from('badge_subscriptions').select('*').in('member_id', keys).order('created_at', { ascending: false });
  if (error) throw error;
  const now = new Date();
  const active = (data || []).find((s) => s.status === 'active' && (!s.ends_at || new Date(s.ends_at) > now));
  // Badge attribué par l'équipe Brainet (sans paiement).
  let grant = null;
  if (!active && student?.id) {
    const g = await supabase.from('admin_badge_grants').select('expires_at, created_at').eq('member_id', String(student.id)).is('revoked_at', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!g.error && g.data && (!g.data.expires_at || new Date(g.data.expires_at) > now)) grant = g.data;
  }
  let premium = false;
  if (student?.id) { const p = await supabase.from('students').select('is_premium').eq('id', String(student.id)).maybeSingle(); premium = Boolean(!p.error && p.data?.is_premium); }
  const isActive = Boolean(active) || Boolean(grant) || premium;
  res.json({
    active: isActive,
    source: active ? 'subscription' : (grant || premium) ? 'grant' : null,
    subscription: active || (data || [])[0] || null,
    endsAt: active?.ends_at || grant?.expires_at || null,
    autoRenew: active ? active.auto_renew !== false : false,
    salesOpen: SALES_OPEN(),
  });
} catch (e) { next(e); } });
// Liste d'attente du lancement : visible dans la console (Gestion de la plateforme › Liste d'attente du badge).
router.get('/badge/waitlist', async (req, res, next) => { try {
  const student = await findStudent(String(req.user.userId));
  const id = String(student?.id || req.user.userId);
  const { data, error } = await supabase.from('admin_records').select('id').eq('workspace', WAITLIST.workspace).eq('collection', WAITLIST.collection).eq('data->>memberId', id).limit(1);
  if (error) throw error;
  res.json({ joined: Boolean(data?.length) });
} catch (e) { next(e); } });
router.post('/badge/waitlist', async (req, res, next) => { try {
  const student = await findStudent(String(req.user.userId));
  const id = String(student?.id || req.user.userId);
  const { data: existing, error: e1 } = await supabase.from('admin_records').select('id').eq('workspace', WAITLIST.workspace).eq('collection', WAITLIST.collection).eq('data->>memberId', id).limit(1);
  if (e1) throw e1;
  if (existing?.length) return res.json({ joined: true });
  const name = [student?.first_name, student?.last_name].filter(Boolean).join(' ').trim() || 'Membre';
  const { error } = await supabase.from('admin_records').insert({ ...WAITLIST, title: name, status: 'waiting', data: { memberId: id, username: student?.settings?.username || null, email: student?.email || null, joinedAt: new Date().toISOString() }, created_by: id });
  if (error) throw error;
  res.status(201).json({ joined: true });
} catch (e) { next(e); } });
router.delete('/badge/waitlist', async (req, res, next) => { try {
  const student = await findStudent(String(req.user.userId));
  const id = String(student?.id || req.user.userId);
  const { error } = await supabase.from('admin_records').delete().eq('workspace', WAITLIST.workspace).eq('collection', WAITLIST.collection).eq('data->>memberId', id);
  if (error) throw error;
  res.json({ joined: false });
} catch (e) { next(e); } });
router.get('/badge/subscriptions/:id/receipt', async (req, res, next) => { try { const { data: sub, error } = await supabase.from('badge_subscriptions').select('*').eq('id', req.params.id).eq('member_id', String(req.user.userId)).maybeSingle(); if (error) throw error; if (!sub) return res.status(404).json({ error: 'Abonnement introuvable.' }); const { data: payments, error: payError } = await supabase.from('payments').select('*').eq('subscription_id', sub.id).order('created_at', { ascending: false }); if (payError) throw payError; res.json({ subscription: sub, offer: OFFERS.find((o) => o.code === sub.offer_code) || null, payments: payments || [] }); } catch (e) { next(e); } });
router.get('/support/tickets', async (req, res, next) => { try { const { data, error } = await supabase.from('admin_support_tickets').select('*').eq('member_id', String(req.user.userId)).order('created_at', { ascending: false }); if (error) throw error; res.json(data || []); } catch (e) { next(e); } });
router.post('/support/tickets', async (req, res, next) => { try { const subject = String(req.body.subject || '').trim().slice(0, 160), body = String(req.body.body || '').trim().slice(0, 10000), category = String(req.body.category || 'general').slice(0, 50); if (!subject || !body) return res.status(400).json({ error: 'Sujet et message requis.' }); const { data: ticket, error } = await supabase.from('admin_support_tickets').insert({ member_id: String(req.user.userId), subject, category }).select().single(); if (error) throw error; publish({ type: 'admin:ticket', audience: 'admins', data: { id: ticket.id, subject, category } }); const { error: messageError } = await supabase.from('admin_support_messages').insert({ ticket_id: ticket.id, sender_type: 'member', sender_id: String(req.user.userId), body, attachments: [] }); if (messageError) throw messageError; res.status(201).json(ticket); } catch (e) { next(e); } });
router.get('/support/tickets/:id', async (req, res, next) => { try { const { data: ticket, error } = await supabase.from('admin_support_tickets').select('*').eq('id', req.params.id).eq('member_id', String(req.user.userId)).maybeSingle(); if (error) throw error; if (!ticket) return res.status(404).json({ error: 'Demande introuvable.' }); const { data: messages, error: messagesError } = await supabase.from('admin_support_messages').select('*').eq('ticket_id', ticket.id).order('created_at'); if (messagesError) throw messagesError; res.json({ ticket, messages: messages || [] }); } catch (e) { next(e); } });

export default router;
