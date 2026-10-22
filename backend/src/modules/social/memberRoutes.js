import express from 'express';
import crypto from 'node:crypto';
import { authenticateToken } from '../../middleware/auth.js';
import { supabase } from '../../config/supabase.js';
import { referralService } from '../../services/referralRuntime.js';

const router = express.Router();
const PRICE = Number(process.env.BADGE_PRICE_XOF || 2500);
const OFFERS = [{ code: 'monthly', label: 'Mensuel', months: 1, amount: PRICE }, { code: 'annual', label: 'Annuel', months: 12, amount: PRICE * 10 }];
router.post('/badge/webhook', async (req, res, next) => { try { const secret = process.env.PAYMENT_WEBHOOK_SECRET; if (!secret) return res.status(503).json({ error: 'Webhook de paiement non configuré.' }); const signature = String(req.headers['x-brainet-signature'] || ''); const expected = crypto.createHmac('sha256', secret).update(`${req.body.reference}:${req.body.status}`).digest('hex'); if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return res.status(401).json({ error: 'Signature invalide.' }); const status = req.body.status === 'paid' ? 'active' : 'past_due'; const { data: current, error: currentError } = await supabase.from('badge_subscriptions').select('*').eq('id', req.body.reference).single(); if (currentError) throw currentError; if (status === 'active' && current.referral_reward_id) { const { data: reward, error: rewardError } = await supabase.from('referral_rewards').select('reservation_id').eq('id', current.referral_reward_id).single(); if (rewardError) throw rewardError; await referralService.consumeReward(current.member_id, current.referral_reward_id, reward.reservation_id, String(req.body.paymentId || req.body.reference)); } const { data, error } = await supabase.from('badge_subscriptions').update({ status, started_at: status === 'active' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('id', req.body.reference).select().single(); if (error) throw error; res.json(data); } catch (e) { next(e); } });
router.use(authenticateToken);

router.get('/badge/offers', (req, res) => res.json({ currency: 'XOF', offers: OFFERS }));
router.get('/badge/subscriptions', async (req, res, next) => { try { const { data, error } = await supabase.from('badge_subscriptions').select('*').eq('member_id', String(req.user.userId)).order('created_at', { ascending: false }); if (error) throw error; res.json(data || []); } catch (e) { next(e); } });
router.post('/badge/checkout', async (req, res, next) => { try {
  const offer = OFFERS.find((item) => item.code === req.body.offerCode);
  if (!offer) return res.status(400).json({ error: 'Offre invalide.' });
  let discount = 0, rewardId = null, reservationId = null;
  if (req.body.rewardId) { const member = await referralService.memberFor(req.user); const reserved = await referralService.reserveReward(member, req.body.rewardId); discount = 10; rewardId = req.body.rewardId; reservationId = reserved.reservationId; }
  const amount = Math.round(offer.amount * (100 - discount) / 100);
  const { data, error } = await supabase.from('badge_subscriptions').insert({ member_id: String(req.user.userId), offer_code: offer.code, status: 'pending', amount, currency: 'XOF', referral_reward_id: rewardId, discount_percent: discount }).select().single();
  if (error) throw error;
  const checkoutBase = process.env.PAYMENT_CHECKOUT_URL;
  res.status(201).json({ subscription: data, reservationId, amount, currency: 'XOF', checkoutUrl: checkoutBase ? `${checkoutBase}${checkoutBase.includes('?') ? '&' : '?'}reference=${encodeURIComponent(data.id)}&amount=${amount}` : null, providerConfigured: Boolean(checkoutBase) });
} catch (e) { next(e); } });
router.post('/badge/subscriptions/:id/cancel', async (req, res, next) => { try { const { data, error } = await supabase.from('badge_subscriptions').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', req.params.id).eq('member_id', String(req.user.userId)).select().maybeSingle(); if (error) throw error; if (!data) return res.status(404).json({ error: 'Abonnement introuvable.' }); res.json(data); } catch (e) { next(e); } });
router.get('/support/tickets', async (req, res, next) => { try { const { data, error } = await supabase.from('admin_support_tickets').select('*').eq('member_id', String(req.user.userId)).order('created_at', { ascending: false }); if (error) throw error; res.json(data || []); } catch (e) { next(e); } });
router.post('/support/tickets', async (req, res, next) => { try { const subject = String(req.body.subject || '').trim().slice(0, 160), body = String(req.body.body || '').trim().slice(0, 10000), category = String(req.body.category || 'general').slice(0, 50); if (!subject || !body) return res.status(400).json({ error: 'Sujet et message requis.' }); const { data: ticket, error } = await supabase.from('admin_support_tickets').insert({ member_id: String(req.user.userId), subject, category }).select().single(); if (error) throw error; const { error: messageError } = await supabase.from('admin_support_messages').insert({ ticket_id: ticket.id, sender_type: 'member', sender_id: String(req.user.userId), body, attachments: [] }); if (messageError) throw messageError; res.status(201).json(ticket); } catch (e) { next(e); } });
router.get('/support/tickets/:id', async (req, res, next) => { try { const { data: ticket, error } = await supabase.from('admin_support_tickets').select('*').eq('id', req.params.id).eq('member_id', String(req.user.userId)).maybeSingle(); if (error) throw error; if (!ticket) return res.status(404).json({ error: 'Demande introuvable.' }); const { data: messages, error: messagesError } = await supabase.from('admin_support_messages').select('*').eq('ticket_id', ticket.id).order('created_at'); if (messagesError) throw messagesError; res.json({ ticket, messages: messages || [] }); } catch (e) { next(e); } });

export default router;
