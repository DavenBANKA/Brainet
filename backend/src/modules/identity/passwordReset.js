import express from 'express';
import { randomBytes, createHash } from 'node:crypto';
import bcrypt from 'bcrypt';
import { supabase } from '../../config/supabase.js';

export const passwordValid = (value) => typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value, 'utf8') <= 72;
export const hashResetToken = (value) => createHash('sha256').update(value).digest('hex');
export function createPasswordResetRouter({ db = supabase, deliver = deliverReset } = {}) {
  const router = express.Router();
  router.post('/request', async (req, res, next) => {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'Adresse e-mail invalide.' });
      if (deliver === deliverReset && (!process.env.EMAIL_DELIVERY_URL || !process.env.EMAIL_DELIVERY_TOKEN)) return res.status(503).json({ error: 'L’envoi d’e-mails n’est pas encore configuré par l’équipe.' });
      const { data: member, error } = await db.from('students').select('id,email,password_hash').eq('email', email).maybeSingle();
      if (error) throw error;
      if (member?.password_hash) {
        const { data: recent, error: recentError } = await db.from('member_password_resets').select('created_at').eq('email', email).gte('created_at', new Date(Date.now() - 3600000).toISOString()).order('created_at', { ascending: false });
        if (recentError) throw recentError;
        if ((recent?.length || 0) < 5 && (!recent?.[0] || Date.now() - new Date(recent[0].created_at).getTime() > 60000)) {
          const token = randomBytes(32).toString('hex');
          const tokenHash = hashResetToken(token);
          const { error: insertError } = await db.from('member_password_resets').insert({ token_hash: tokenHash, member_id: String(member.id), email, expires_at: new Date(Date.now() + 30 * 60000).toISOString() });
          if (insertError) throw insertError;
          const link = new URL('/reset-password', process.env.PUBLIC_SITE_URL || 'http://localhost:8081');
          link.searchParams.set('token', token);
          try { await deliver({ to: email, url: link.href }); }
          catch (deliveryError) { await db.from('member_password_resets').delete().eq('token_hash', tokenHash); throw deliveryError; }
        }
      }
      res.json({ message: 'Si ce compte existe, un lien de récupération a été envoyé.' });
    } catch (error) { next(error); }
  });
  router.post('/confirm', async (req, res, next) => {
    try {
      if (!/^[a-f0-9]{64}$/.test(req.body.token || '') || !passwordValid(req.body.password)) return res.status(400).json({ error: 'Lien ou mot de passe invalide (8 caractères minimum, 72 octets maximum).' });
      const { data, error } = await db.rpc('brainet_consume_password_reset', { p_hash: hashResetToken(req.body.token), p_password_hash: await bcrypt.hash(req.body.password, 12) });
      if (error) throw error;
      if (!data) return res.status(400).json({ error: 'Ce lien est expiré ou a déjà été utilisé.' });
      res.json({ success: true });
    } catch (error) { next(error); }
  });
  return router;
}
async function deliverReset(message) {
  const url = new URL(process.env.EMAIL_DELIVERY_URL);
  if (url.protocol !== 'https:') throw new Error('Passerelle e-mail HTTPS requise.');
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.EMAIL_DELIVERY_TOKEN}` }, body: JSON.stringify({ ...message, template: 'brainet-password-reset' }), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Livraison e-mail indisponible.');
}
