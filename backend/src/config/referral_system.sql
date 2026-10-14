-- À appliquer séparément à Supabase/PostgreSQL. Aucune exécution automatique.
BEGIN;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
CREATE TABLE IF NOT EXISTS public.referral_codes (
  owner_id text PRIMARY KEY, code text NOT NULL UNIQUE CHECK (code ~ '^[A-F0-9]{12}$'), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id text NOT NULL REFERENCES public.referral_codes(owner_id) ON DELETE CASCADE,
  referred_id text NOT NULL UNIQUE REFERENCES public.referral_codes(owner_id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','qualified')),
  created_at timestamptz NOT NULL DEFAULT now(), qualified_at timestamptz,
  CHECK (referrer_id <> referred_id)
);
CREATE INDEX IF NOT EXISTS referrals_referrer_idx ON public.referrals(referrer_id, created_at DESC, id DESC);
CREATE TABLE IF NOT EXISTS public.referral_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), referral_id uuid NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  owner_id text NOT NULL REFERENCES public.referral_codes(owner_id) ON DELETE CASCADE,
  discount_percent integer NOT NULL CHECK (discount_percent BETWEEN 1 AND 100),
  state text NOT NULL DEFAULT 'available' CHECK (state IN ('available','reserved','used')),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days',
  reservation_id uuid, reserved_until timestamptz, payment_id text UNIQUE, used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(referral_id, owner_id)
);
CREATE INDEX IF NOT EXISTS referral_rewards_owner_idx ON public.referral_rewards(owner_id, created_at DESC);
CREATE TABLE IF NOT EXISTS public.referral_email_verifications (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[a-f0-9]{64}$'), member_id text NOT NULL,
  email text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '1 hour'
);
CREATE INDEX IF NOT EXISTS referral_email_member_idx ON public.referral_email_verifications(member_id, created_at DESC);
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_email_verifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.referral_codes, public.referrals, public.referral_rewards, public.referral_email_verifications FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.referral_codes, public.referrals, public.referral_rewards, public.referral_email_verifications TO service_role;

CREATE OR REPLACE FUNCTION public.ensure_brainet_referral_code(p_member_id text, p_code text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result text; member_status text;
BEGIN
  SELECT status INTO member_status FROM students WHERE id::text=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'REFERRAL_MEMBER_NOT_FOUND'; END IF;
  IF member_status IN ('banned','suspended') THEN RAISE EXCEPTION 'REFERRAL_MEMBER_BLOCKED'; END IF;
  SELECT code INTO result FROM referral_codes WHERE owner_id=p_member_id;
  IF result IS NULL THEN INSERT INTO referral_codes(owner_id,code) VALUES(p_member_id,p_code) RETURNING code INTO result; END IF;
  RETURN result;
END; $$;

CREATE OR REPLACE FUNCTION public.attribute_brainet_referral(p_member_id text, p_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE member_row record; sponsor text; existing referrals%ROWTYPE;
BEGIN
  -- Sérialise aussi les liens concurrents pour empêcher les cycles A -> B -> A.
  PERFORM pg_advisory_xact_lock(773814921);
  SELECT id,created_at,status,email INTO member_row FROM students WHERE id::text=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'REFERRAL_MEMBER_NOT_FOUND'; END IF;
  IF member_row.status IN ('banned','suspended') THEN RAISE EXCEPTION 'REFERRAL_MEMBER_BLOCKED'; END IF;
  SELECT owner_id INTO sponsor FROM referral_codes WHERE code=p_code;
  IF sponsor IS NULL THEN RAISE EXCEPTION 'REFERRAL_NOT_FOUND'; END IF;
  IF sponsor=p_member_id THEN RAISE EXCEPTION 'REFERRAL_SELF'; END IF;
  IF NOT EXISTS (SELECT 1 FROM students WHERE id::text=sponsor AND COALESCE(status,'active') NOT IN ('banned','suspended')) THEN RAISE EXCEPTION 'REFERRAL_MEMBER_BLOCKED'; END IF;
  IF EXISTS (SELECT 1 FROM students WHERE id::text=sponsor AND lower(email)=lower(member_row.email)) THEN RAISE EXCEPTION 'REFERRAL_SELF'; END IF;
  SELECT * INTO existing FROM referrals WHERE referred_id=p_member_id;
  IF FOUND THEN
    IF existing.referrer_id=sponsor THEN RETURN to_jsonb(existing); END IF;
    RAISE EXCEPTION 'REFERRAL_ALREADY_ATTRIBUTED';
  END IF;
  IF member_row.created_at IS NULL OR member_row.created_at < now()-interval '7 days' THEN RAISE EXCEPTION 'REFERRAL_EXPIRED'; END IF;
  IF EXISTS (WITH RECURSIVE chain(id) AS (
    SELECT sponsor UNION SELECT r.referrer_id FROM referrals r JOIN chain c ON r.referred_id=c.id
  ) SELECT 1 FROM chain WHERE id=p_member_id) THEN RAISE EXCEPTION 'REFERRAL_CYCLE'; END IF;
  INSERT INTO referrals(referrer_id,referred_id) VALUES(sponsor,p_member_id) RETURNING * INTO existing;
  RETURN to_jsonb(existing);
END; $$;

CREATE OR REPLACE FUNCTION public.qualify_brainet_referral(p_member_id text, p_email_verified boolean, p_discount integer, p_reward_both boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE member_row record; relation referrals%ROWTYPE;
BEGIN
  IF p_discount IS NULL OR p_discount NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Invalid discount'; END IF;
  SELECT settings,email_verified_at,status,first_name,last_name,email INTO member_row FROM students WHERE id::text=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'REFERRAL_MEMBER_NOT_FOUND'; END IF;
  IF member_row.status IN ('banned','suspended') THEN RAISE EXCEPTION 'REFERRAL_MEMBER_BLOCKED'; END IF;
  IF p_email_verified THEN UPDATE students SET email_verified_at=COALESCE(email_verified_at,now()) WHERE id::text=p_member_id; END IF;
  SELECT * INTO relation FROM referrals WHERE referred_id=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status','unattributed'); END IF;
  IF relation.status='qualified' THEN RETURN jsonb_build_object('status','qualified'); END IF;
  IF NOT (COALESCE(p_email_verified,false) OR member_row.email_verified_at IS NOT NULL)
    OR COALESCE(member_row.settings->>'onboarding_completed','false') <> 'true'
    OR length(trim(COALESCE(member_row.first_name,'')))=0 OR length(trim(COALESCE(member_row.last_name,'')))=0
    OR length(COALESCE(member_row.settings->>'username',''))<3 THEN
    RETURN jsonb_build_object('status','pending');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM students WHERE id::text=relation.referrer_id AND COALESCE(status,'active') NOT IN ('banned','suspended')) THEN RAISE EXCEPTION 'REFERRAL_MEMBER_BLOCKED'; END IF;
  UPDATE referrals SET status='qualified',qualified_at=now() WHERE id=relation.id;
  INSERT INTO referral_rewards(referral_id,owner_id,discount_percent) VALUES(relation.id,relation.referrer_id,p_discount) ON CONFLICT DO NOTHING;
  IF p_reward_both THEN INSERT INTO referral_rewards(referral_id,owner_id,discount_percent) VALUES(relation.id,p_member_id,p_discount) ON CONFLICT DO NOTHING; END IF;
  RETURN jsonb_build_object('status','qualified');
END; $$;

CREATE OR REPLACE FUNCTION public.brainet_referral_summary(p_member_id text) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object('total',COUNT(*),'pending',COUNT(*) FILTER (WHERE status='pending'),'qualified',COUNT(*) FILTER (WHERE status='qualified'),
    'availableRewards',(SELECT COUNT(*) FROM referral_rewards WHERE owner_id=p_member_id AND expires_at>now() AND (state='available' OR (state='reserved' AND reserved_until<=now()))))
  FROM referrals WHERE referrer_id=p_member_id;
$$;

CREATE OR REPLACE FUNCTION public.reserve_brainet_referral_reward(p_member_id text, p_reward_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE reward referral_rewards%ROWTYPE;
BEGIN
  SELECT * INTO reward FROM referral_rewards WHERE id=p_reward_id AND owner_id=p_member_id FOR UPDATE;
  IF NOT FOUND OR reward.state='used' OR reward.expires_at<=now() THEN RAISE EXCEPTION 'REFERRAL_REWARD_UNAVAILABLE'; END IF;
  IF reward.state='reserved' AND reward.reserved_until>now() THEN RETURN jsonb_build_object('rewardId',reward.id,'reservationId',reward.reservation_id,'discountPercent',reward.discount_percent,'reservedUntil',reward.reserved_until); END IF;
  UPDATE referral_rewards SET state='reserved',reservation_id=gen_random_uuid(),reserved_until=LEAST(expires_at,now()+interval '15 minutes') WHERE id=p_reward_id RETURNING * INTO reward;
  RETURN jsonb_build_object('rewardId',reward.id,'reservationId',reward.reservation_id,'discountPercent',reward.discount_percent,'reservedUntil',reward.reserved_until);
END; $$;

CREATE OR REPLACE FUNCTION public.consume_brainet_referral_reward(p_member_id text, p_reward_id uuid, p_reservation_id uuid, p_payment_id text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE reward referral_rewards%ROWTYPE;
BEGIN
  IF p_payment_id IS NULL OR length(p_payment_id) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Invalid payment'; END IF;
  SELECT * INTO reward FROM referral_rewards WHERE id=p_reward_id AND owner_id=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'REFERRAL_REWARD_UNAVAILABLE'; END IF;
  IF reward.state='used' AND reward.payment_id=p_payment_id AND reward.reservation_id=p_reservation_id THEN RETURN jsonb_build_object('used',true,'paymentId',p_payment_id); END IF;
  IF reward.state<>'reserved' OR reward.reservation_id IS DISTINCT FROM p_reservation_id OR reward.expires_at<=now() OR reward.reserved_until<=now() THEN RAISE EXCEPTION 'REFERRAL_REWARD_UNAVAILABLE'; END IF;
  UPDATE referral_rewards SET state='used',payment_id=p_payment_id,used_at=now() WHERE id=p_reward_id;
  RETURN jsonb_build_object('used',true,'paymentId',p_payment_id);
END; $$;

CREATE OR REPLACE FUNCTION public.issue_brainet_email_verification(p_member_id text, p_token_hash text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE recipient text;
BEGIN
  SELECT email INTO recipient FROM students WHERE id::text=p_member_id FOR UPDATE;
  IF recipient IS NULL THEN RAISE EXCEPTION 'REFERRAL_MEMBER_NOT_FOUND'; END IF;
  IF EXISTS (SELECT 1 FROM referral_email_verifications WHERE member_id=p_member_id AND created_at>now()-interval '1 minute') THEN RAISE EXCEPTION 'REFERRAL_EMAIL_RATE_LIMIT'; END IF;
  DELETE FROM referral_email_verifications WHERE member_id=p_member_id;
  INSERT INTO referral_email_verifications(token_hash,member_id,email) VALUES(p_token_hash,p_member_id,recipient);
END; $$;

CREATE OR REPLACE FUNCTION public.confirm_brainet_email_verification(p_token_hash text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE verification referral_email_verifications%ROWTYPE;
BEGIN
  SELECT * INTO verification FROM referral_email_verifications WHERE token_hash=p_token_hash;
  IF NOT FOUND THEN RAISE EXCEPTION 'REFERRAL_EMAIL_INVALID'; END IF;
  PERFORM 1 FROM students WHERE id::text=verification.member_id FOR UPDATE;
  SELECT * INTO verification FROM referral_email_verifications WHERE token_hash=p_token_hash FOR UPDATE;
  IF NOT FOUND OR verification.expires_at<=now() THEN RAISE EXCEPTION 'REFERRAL_EMAIL_INVALID'; END IF;
  UPDATE students SET email_verified_at=now() WHERE id::text=verification.member_id AND email=verification.email;
  IF NOT FOUND THEN RAISE EXCEPTION 'REFERRAL_EMAIL_INVALID'; END IF;
  DELETE FROM referral_email_verifications WHERE token_hash=p_token_hash;
  RETURN verification.member_id;
END; $$;

CREATE OR REPLACE FUNCTION public.cleanup_brainet_referral_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  DELETE FROM referral_codes WHERE owner_id=OLD.id::text;
  DELETE FROM referral_email_verifications WHERE member_id=OLD.id::text;
  RETURN OLD;
END; $$;
DROP TRIGGER IF EXISTS cleanup_brainet_referral_member ON public.students;
CREATE TRIGGER cleanup_brainet_referral_member AFTER DELETE ON public.students FOR EACH ROW EXECUTE FUNCTION public.cleanup_brainet_referral_member();

-- Les RPC ont accès à l'identité serveur ; aucun appel direct depuis une application cliente.
REVOKE ALL ON FUNCTION public.ensure_brainet_referral_code(text,text), public.attribute_brainet_referral(text,text),
  public.qualify_brainet_referral(text,boolean,integer,boolean), public.brainet_referral_summary(text),
  public.reserve_brainet_referral_reward(text,uuid), public.consume_brainet_referral_reward(text,uuid,uuid,text),
  public.issue_brainet_email_verification(text,text), public.confirm_brainet_email_verification(text), public.cleanup_brainet_referral_member()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_brainet_referral_code(text,text), public.attribute_brainet_referral(text,text),
  public.qualify_brainet_referral(text,boolean,integer,boolean), public.brainet_referral_summary(text),
  public.reserve_brainet_referral_reward(text,uuid), public.consume_brainet_referral_reward(text,uuid,uuid,text),
  public.issue_brainet_email_verification(text,text), public.confirm_brainet_email_verification(text), public.cleanup_brainet_referral_member()
  TO service_role;
COMMIT;
