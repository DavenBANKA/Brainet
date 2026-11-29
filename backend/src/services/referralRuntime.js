import { supabase } from '../config/supabase.js';
import { createReferralService } from './referralService.js';
const deliveryUrl = process.env.EMAIL_DELIVERY_URL;
const deliveryToken = process.env.EMAIL_DELIVERY_TOKEN;
const sendVerificationEmail =
  deliveryUrl && deliveryToken
    ? async (message) => {
        const url = new URL(deliveryUrl);
        if (url.protocol !== 'https:') throw new Error('La passerelle e-mail doit utiliser HTTPS.');
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${deliveryToken}`,
          },
          body: JSON.stringify({ ...message, template: 'brainet-email-verification' }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error('Échec de livraison.');
      }
    : undefined;
export const referralService = createReferralService({
  db: supabase,
  baseUrl: process.env.PUBLIC_SITE_URL || 'https://yann.horyzonshq.tech',
  discountPercent: Number(process.env.REFERRAL_BADGE_DISCOUNT_PERCENT || 10),
  rewardBoth: process.env.REFERRAL_REWARD_BOTH === 'true',
  sendVerificationEmail,
});
