-- Brainet : schéma et fonctions du réseau social.

CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
-- Brainet Admin Tablet — backend contract for screens A001-A200.
-- Run after the core social, messaging and referral migrations.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Réutilise la table d'administration historique : aucune seconde base
-- d'identités administratives n'est créée.
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'super_admin';
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS preferences jsonb NOT NULL DEFAULT '{"language":"fr","reducedMotion":false,"interfaceScale":"default","dataDensity":"comfortable","notifications":{}}'::jsonb;
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS rules_accepted_at timestamptz;
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS mfa_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS mfa_secret_encrypted text;
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS last_login_at timestamptz;
ALTER TABLE public.super_admins ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.super_admins(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  user_agent text,
  ip_hash text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_sessions_admin_idx ON public.admin_sessions(admin_id, created_at DESC);

-- Codes de vérification à usage unique (écrans A003/A004). Seule l'empreinte du code est stockée.
CREATE TABLE IF NOT EXISTS public.admin_login_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.super_admins(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  remember boolean NOT NULL DEFAULT false,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  resend_after timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Liens de récupération du mot de passe (écrans A005–A007). Seule l'empreinte du jeton est stockée.
CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.super_admins(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_member_presence (
  member_id text PRIMARY KEY,
  seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_live_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN ('publication','reel','moment','memo','combined','community','report')),
  actor_id text,
  actor_name text,
  actor_avatar_url text,
  target_type text NOT NULL,
  target_id text,
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.moderation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id text,
  target_type text NOT NULL CHECK (target_type IN ('post','comment','reel','moment','combined','profile','community')),
  target_id text NOT NULL,
  combined_part_id text,
  reason text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal','high','sensitive')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewing','decision_pending','processed','appealed')),
  assigned_to uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.moderation_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.moderation_reports(id) ON DELETE CASCADE,
  evidence_type text NOT NULL CHECK (evidence_type IN ('text','image','video','context','combined_part')),
  snapshot jsonb NOT NULL,
  content_hash text NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.moderation_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.moderation_reports(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL REFERENCES public.super_admins(id),
  note text NOT NULL CHECK (char_length(note) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.moderation_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.moderation_reports(id),
  admin_id uuid NOT NULL REFERENCES public.super_admins(id),
  decision text NOT NULL CHECK (decision IN ('keep','hide_temporarily','remove','warn','restrict','suspend')),
  reason text NOT NULL,
  internal_note text,
  scope text NOT NULL DEFAULT 'target',
  duration_hours integer CHECK (duration_hours IS NULL OR duration_hours > 0),
  expires_at timestamptz,
  applied_at timestamptz NOT NULL DEFAULT now(),
  result text NOT NULL DEFAULT 'success' CHECK (result IN ('success','failed')),
  error_code text
);

CREATE TABLE IF NOT EXISTS public.moderation_appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  decision_id uuid NOT NULL REFERENCES public.moderation_decisions(id),
  member_id text NOT NULL,
  message text NOT NULL,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewing','resolved')),
  assigned_to uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  outcome text CHECK (outcome IN ('confirm','modify','cancel')),
  resolution_reason text,
  internal_note text,
  resolved_by uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  reason text,
  result text NOT NULL DEFAULT 'success' CHECK (result IN ('success','failed')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','assigned','waiting_member','closed')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high')),
  assigned_to uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.admin_support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.admin_support_tickets(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('member','admin')),
  sender_id text NOT NULL,
  body text NOT NULL,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.badge_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  offer_code text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending','active','past_due','cancelled','expired')),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'XOF',
  referral_reward_id uuid REFERENCES public.referral_rewards(id) ON DELETE SET NULL,
  discount_percent integer NOT NULL DEFAULT 0 CHECK (discount_percent IN (0,10)),
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE public.referral_rewards DROP CONSTRAINT IF EXISTS referral_rewards_state_check;
  ALTER TABLE public.referral_rewards ADD CONSTRAINT referral_rewards_state_check
    CHECK (state IN ('available','reserved','used','cancelled'));
  ALTER TABLE public.referral_rewards ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
  ALTER TABLE public.referral_rewards ADD COLUMN IF NOT EXISTS cancellation_reason text;
END $$;

CREATE TABLE IF NOT EXISTS public.admin_refund_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id text NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','completed','failed')),
  requested_by uuid NOT NULL REFERENCES public.super_admins(id),
  confirmed_by uuid REFERENCES public.super_admins(id),
  confirmed_at timestamptz,
  provider_reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.platform_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service text NOT NULL CHECK (service IN ('api','database','queues','media','email','payments','notifications')),
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'investigating' CHECK (status IN ('investigating','identified','monitoring','resolved')),
  severity text NOT NULL CHECK (severity IN ('minor','major','critical')),
  started_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  created_by uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE IF EXISTS public.social_posts ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'visible';
ALTER TABLE IF EXISTS public.social_posts ADD COLUMN IF NOT EXISTS hidden_until timestamptz;
ALTER TABLE IF EXISTS public.social_comments ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'visible';
ALTER TABLE IF EXISTS public.social_comments ADD COLUMN IF NOT EXISTS hidden_until timestamptz;
ALTER TABLE IF EXISTS public.students ADD COLUMN IF NOT EXISTS restriction_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_admin_presence_seen ON public.admin_member_presence(seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_live_events_created ON public.admin_live_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_queue ON public.moderation_reports(status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_target ON public.moderation_reports(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_moderation_assignee ON public.moderation_reports(assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON public.admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_admin ON public.admin_audit_log(admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_queue ON public.admin_support_tickets(status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.platform_incidents(status, started_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_admin_audit_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_log is append-only';
END;
$$;

DROP TRIGGER IF EXISTS admin_audit_immutable ON public.admin_audit_log;
CREATE TRIGGER admin_audit_immutable
BEFORE UPDATE OR DELETE ON public.admin_audit_log
FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_audit_mutation();

CREATE OR REPLACE FUNCTION public.apply_brainet_moderation_decision(
  p_report_id uuid,
  p_admin_id uuid,
  p_decision text,
  p_reason text,
  p_note text DEFAULT NULL,
  p_duration_hours integer DEFAULT NULL,
  p_scope text DEFAULT 'target'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r moderation_reports%ROWTYPE;
  decision_id uuid;
  expiry timestamptz;
BEGIN
  IF p_decision NOT IN ('keep','hide_temporarily','remove','warn','restrict','suspend') THEN
    RAISE EXCEPTION 'Invalid moderation decision';
  END IF;
  IF p_reason IS NULL OR btrim(p_reason) = '' THEN RAISE EXCEPTION 'Reason required'; END IF;
  IF p_decision = 'hide_temporarily' AND (p_duration_hours IS NULL OR p_duration_hours <= 0) THEN
    RAISE EXCEPTION 'Duration required';
  END IF;

  SELECT * INTO r FROM moderation_reports WHERE id = p_report_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Report not found'; END IF;
  expiry := CASE WHEN p_duration_hours IS NULL THEN NULL ELSE now() + make_interval(hours => p_duration_hours) END;

  IF r.target_type IN ('post','reel','moment','combined') THEN
    IF p_decision = 'keep' THEN
      UPDATE social_posts SET moderation_status='visible', hidden_until=NULL WHERE id::text=r.target_id;
    ELSIF p_decision = 'hide_temporarily' THEN
      UPDATE social_posts SET moderation_status='hidden', hidden_until=expiry WHERE id::text=r.target_id;
    ELSIF p_decision = 'remove' THEN
      UPDATE social_posts SET moderation_status='removed', deleted_at=COALESCE(deleted_at,now()) WHERE id::text=r.target_id;
    END IF;
  ELSIF r.target_type = 'comment' THEN
    IF p_decision = 'keep' THEN
      UPDATE social_comments SET moderation_status='visible', hidden_until=NULL WHERE id::text=r.target_id;
    ELSIF p_decision = 'hide_temporarily' THEN
      UPDATE social_comments SET moderation_status='hidden', hidden_until=expiry WHERE id::text=r.target_id;
    ELSIF p_decision = 'remove' THEN
      UPDATE social_comments SET moderation_status='removed' WHERE id::text=r.target_id;
    END IF;
  ELSIF r.target_type = 'profile' AND p_decision IN ('restrict','suspend') THEN
    UPDATE students SET status=CASE WHEN p_decision='restrict' THEN 'restricted' ELSE 'suspended' END,
      restriction_until=expiry WHERE id::text=r.target_id;
  END IF;

  INSERT INTO moderation_decisions(report_id,admin_id,decision,reason,internal_note,scope,duration_hours,expires_at)
  VALUES(p_report_id,p_admin_id,p_decision,btrim(p_reason),p_note,COALESCE(p_scope,'target'),p_duration_hours,expiry)
  RETURNING id INTO decision_id;

  UPDATE moderation_reports SET status='processed',updated_at=now() WHERE id=p_report_id;
  INSERT INTO admin_audit_log(admin_id,action,target_type,target_id,reason,metadata)
  VALUES(p_admin_id,'moderation.decision.'||p_decision,r.target_type,r.target_id,p_reason,
    jsonb_build_object('reportId',p_report_id,'decisionId',decision_id,'scope',p_scope,'durationHours',p_duration_hours));

  RETURN jsonb_build_object('applied',true,'decisionId',decision_id,'reportId',p_report_id,'expiresAt',expiry);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_brainet_admin_analytics(p_domain text, p_start timestamptz, p_end timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF p_start >= p_end THEN RAISE EXCEPTION 'Invalid analytics period'; END IF;

  CASE p_domain
    WHEN 'global', 'growth', 'users' THEN
      SELECT jsonb_build_object(
        'membersTotal',(SELECT count(*) FROM students),
        'newAccounts',(SELECT count(*) FROM students WHERE created_at BETWEEN p_start AND p_end),
        'publications',(SELECT count(*) FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL),
        'accountSeries',(SELECT COALESCE(jsonb_agg(x ORDER BY x.bucket_day),'[]'::jsonb) FROM (SELECT date_trunc('day',created_at)::date AS bucket_day,count(*) AS value FROM students WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)
      ) INTO result;
    WHEN 'engagement' THEN
      SELECT jsonb_build_object(
        'likes',(SELECT count(*) FROM social_likes WHERE created_at BETWEEN p_start AND p_end),
        'comments',(SELECT count(*) FROM social_comments WHERE created_at BETWEEN p_start AND p_end),
        'posts',(SELECT count(*) FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL)
      ) INTO result;
    WHEN 'publications', 'reels-moments', 'combined' THEN
      SELECT jsonb_build_object(
        'total',(SELECT count(*) FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL),
        'series',(SELECT COALESCE(jsonb_agg(x ORDER BY x.bucket_day),'[]'::jsonb) FROM (SELECT date_trunc('day',created_at)::date AS bucket_day,count(*) AS value FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL GROUP BY 1) x)
      ) INTO result;
    WHEN 'messaging' THEN
      SELECT jsonb_build_object(
        'conversations',(SELECT count(*) FROM conversations WHERE created_at BETWEEN p_start AND p_end),
        'messages',(SELECT count(*) FROM direct_messages WHERE created_at BETWEEN p_start AND p_end)
      ) INTO result;
    WHEN 'private-groups' THEN
      SELECT jsonb_build_object('groups',(SELECT count(*) FROM organization_groups WHERE type IN ('private','closed') AND created_at BETWEEN p_start AND p_end)) INTO result;
    WHEN 'communities' THEN
      SELECT jsonb_build_object('communities',(SELECT count(*) FROM organization_groups WHERE type='public' AND created_at BETWEEN p_start AND p_end)) INTO result;
    WHEN 'paid-badge' THEN
      SELECT jsonb_build_object('payments',(SELECT count(*) FROM payments WHERE created_at BETWEEN p_start AND p_end)) INTO result;
    WHEN 'referrals' THEN
      SELECT jsonb_build_object(
        'discountPercent',10,'stackable',false,
        'rewards',(SELECT count(*) FROM referral_rewards WHERE created_at BETWEEN p_start AND p_end),
        'used',(SELECT count(*) FROM referral_rewards WHERE state='used' AND used_at BETWEEN p_start AND p_end)
      ) INTO result;
    WHEN 'reports' THEN
      SELECT jsonb_build_object(
        'received',(SELECT count(*) FROM moderation_reports WHERE created_at BETWEEN p_start AND p_end),
        'processed',(SELECT count(*) FROM moderation_reports WHERE status='processed' AND updated_at BETWEEN p_start AND p_end)
      ) INTO result;
    WHEN 'retention', 'performance' THEN
      result := jsonb_build_object('available',false,'reason','metric_collection_required');
    ELSE RAISE EXCEPTION 'Unknown analytics domain';
  END CASE;
  RETURN COALESCE(result,'{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_brainet_admin_refund(p_request_id uuid, p_admin_id uuid, p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE request admin_refund_requests%ROWTYPE;
BEGIN
  IF p_reason IS NULL OR btrim(p_reason)='' THEN RAISE EXCEPTION 'Reason required'; END IF;
  SELECT * INTO request FROM admin_refund_requests WHERE id=p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Refund request not found'; END IF;
  IF request.status <> 'pending' THEN RAISE EXCEPTION 'Refund request already processed'; END IF;

  -- La confirmation marque la demande comme approuvée. Le webhook du prestataire
  -- doit ensuite la passer à completed ou failed, sans exposer de données bancaires.
  UPDATE admin_refund_requests SET status='approved',confirmed_by=p_admin_id,confirmed_at=now(),updated_at=now() WHERE id=p_request_id;
  INSERT INTO admin_audit_log(admin_id,action,target_type,target_id,reason,metadata)
  VALUES(p_admin_id,'payment.refund.approve','payment',request.payment_id,p_reason,jsonb_build_object('refundRequestId',p_request_id));
  RETURN jsonb_build_object('approved',true,'requestId',p_request_id,'paymentId',request.payment_id);
END;
$$;

ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_login_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_member_presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_live_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badge_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_incidents ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON FUNCTION public.apply_brainet_moderation_decision(uuid,uuid,text,text,text,integer,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_brainet_admin_analytics(text,timestamptz,timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.confirm_brainet_admin_refund(uuid,uuid,text) FROM PUBLIC;
