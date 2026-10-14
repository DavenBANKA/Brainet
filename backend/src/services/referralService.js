import { randomBytes, createHash } from 'node:crypto';

export function referralError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}
export function normalizeReferralCode(value) {
  if (typeof value !== 'string') throw referralError('Code de parrainage requis.');
  const code = value.trim().toUpperCase();
  if (!/^[A-F0-9]{12}$/.test(code)) throw referralError('Code de parrainage invalide.');
  return code;
}
export function calculateBadgeDiscount(amountMinor, percentage) {
  if (
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0 ||
    !Number.isInteger(percentage) ||
    percentage < 1 ||
    percentage > 100
  ) {
    throw referralError('Prix ou remise invalide.');
  }
  const discount = Number((BigInt(amountMinor) * BigInt(percentage)) / 100n);
  return {
    originalAmount: amountMinor,
    discountAmount: discount,
    payableAmount: amountMinor - discount,
  };
}

export function createReferralService({
  db,
  baseUrl,
  discountPercent = 10,
  rewardBoth = false,
  sendVerificationEmail,
}) {
  if (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 100) {
    throw new Error('REFERRAL_BADGE_DISCOUNT_PERCENT doit être un entier entre 1 et 100.');
  }
  const site = new URL(baseUrl);
  if (!['https:', 'http:'].includes(site.protocol)) throw new Error('PUBLIC_SITE_URL invalide.');
  async function rpc(name, args) {
    const { data, error } = await db.rpc(name, args);
    if (error) {
      const known = {
        REFERRAL_NOT_FOUND: 404,
        REFERRAL_SELF: 400,
        REFERRAL_ALREADY_ATTRIBUTED: 409,
        REFERRAL_EXPIRED: 409,
        REFERRAL_CYCLE: 409,
        REFERRAL_MEMBER_NOT_FOUND: 404,
        REFERRAL_MEMBER_BLOCKED: 403,
        REFERRAL_REWARD_UNAVAILABLE: 409,
        REFERRAL_EMAIL_INVALID: 400,
        REFERRAL_EMAIL_RATE_LIMIT: 429,
      };
      for (const [message, status] of Object.entries(known)) {
        if (String(error.message).includes(message)) throw referralError(message, status);
      }
      throw referralError('Le service de parrainage est indisponible.', 503);
    }
    return data;
  }
  async function memberFor(user) {
    if (user?.role !== 'student' || !user.userId) throw referralError('Compte membre requis.', 403);
    const fields = 'id, uid, email, first_name, last_name, settings, status, email_verified_at';
    let result = await db.from('students').select(fields).eq('uid', user.userId).maybeSingle();
    if (result.error) throw referralError('Profil indisponible.', 503);
    if (!result.data)
      result = await db.from('students').select(fields).eq('id', user.userId).maybeSingle();
    if (result.error) throw referralError('Profil indisponible.', 503);
    if (!result.data) throw referralError('Profil introuvable.', 404);
    if (['banned', 'suspended'].includes(result.data.status))
      throw referralError('Compte suspendu.', 403);
    return result.data;
  }
  async function codeFor(memberId) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, error } = await db.rpc('ensure_brainet_referral_code', {
        p_member_id: String(memberId),
        p_code: randomBytes(6).toString('hex').toUpperCase(),
      });
      if (!error) return data;
      if (error.code !== '23505') throw referralError('Code indisponible.', 503);
    }
    throw referralError('Code indisponible.', 503);
  }
  async function qualify(member, verified = false) {
    return rpc('qualify_brainet_referral', {
      p_member_id: String(member.id),
      p_email_verified: verified === true,
      p_discount: discountPercent,
      p_reward_both: rewardBoth,
    });
  }
  return {
    memberFor,
    async me(member) {
      const code = await codeFor(member.id);
      const overview = await rpc('brainet_referral_summary', { p_member_id: String(member.id) });
      const link = new URL('/invite', site);
      link.searchParams.set('ref', code);
      return { code, invitationUrl: link.href, ...overview };
    },
    async attribute(member, rawCode, emailVerified = false) {
      const code = normalizeReferralCode(rawCode);
      await codeFor(member.id);
      const referral = await rpc('attribute_brainet_referral', {
        p_member_id: String(member.id),
        p_code: code,
      });
      const qualification = await qualify(member, emailVerified);
      return { referral, qualification };
    },
    qualify,
    async list(member, { offset = 0, limit = 20 } = {}) {
      const { data, error, count } = await db
        .from('referrals')
        .select('id, status, created_at, qualified_at', { count: 'exact' })
        .eq('referrer_id', String(member.id))
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + limit - 1);
      if (error) throw referralError('Liste indisponible.', 503);
      return { items: data || [], total: count || 0, offset, limit };
    },
    async rewards(member) {
      const { data, error } = await db
        .from('referral_rewards')
        .select('id, discount_percent, state, expires_at, created_at, reserved_until')
        .eq('owner_id', String(member.id))
        .order('created_at', { ascending: false });
      if (error) throw referralError('Avantages indisponibles.', 503);
      return data || [];
    },
    async reserveReward(member, rewardId) {
      if (
        typeof rewardId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rewardId)
      )
        throw referralError('Avantage invalide.');
      return rpc('reserve_brainet_referral_reward', {
        p_member_id: String(member.id),
        p_reward_id: rewardId,
      });
    },
    // À appeler uniquement depuis le traitement serveur d'un paiement confirmé.
    async consumeReward(memberId, rewardId, reservationId, paymentId) {
      if (!paymentId || typeof paymentId !== 'string' || paymentId.length > 200)
        throw referralError('Référence de paiement invalide.');
      return rpc('consume_brainet_referral_reward', {
        p_member_id: String(memberId),
        p_reward_id: rewardId,
        p_reservation_id: reservationId,
        p_payment_id: paymentId,
      });
    },
    async requestEmailVerification(member) {
      if (!sendVerificationEmail) throw referralError('Envoi des e-mails non configuré.', 503);
      const token = randomBytes(32).toString('hex');
      const hash = createHash('sha256').update(token).digest('hex');
      await rpc('issue_brainet_email_verification', {
        p_member_id: String(member.id),
        p_token_hash: hash,
      });
      const link = new URL('/verify-email', site);
      link.hash = `token=${token}`;
      try {
        await sendVerificationEmail({ to: member.email, verificationUrl: link.href });
      } catch {
        await db.from('referral_email_verifications').delete().eq('token_hash', hash);
        throw referralError('Envoi de l’e-mail impossible. Réessayez.', 503);
      }
      return { sent: true };
    },
    async confirmEmail(token) {
      if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
        throw referralError('Lien de vérification invalide.');
      const hash = createHash('sha256').update(token).digest('hex');
      const memberId = await rpc('confirm_brainet_email_verification', { p_token_hash: hash });
      return { verified: true, qualification: await qualify({ id: memberId }) };
    },
  };
}
