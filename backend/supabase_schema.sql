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

CREATE OR REPLACE FUNCTION public.brainet_admin_daily(p_start timestamptz, p_end timestamptz, p_values jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  -- Complète une série quotidienne avec des zéros : [{"day":"2026-11-01","value":0}, …]
  SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d::date, 'value', COALESCE((p_values->>(d::date::text))::numeric, 0)) ORDER BY d), '[]'::jsonb)
  FROM generate_series(date_trunc('day', p_start), date_trunc('day', p_end), interval '1 day') AS d;
$$;

CREATE OR REPLACE FUNCTION public.get_brainet_admin_analytics(p_domain text, p_start timestamptz, p_end timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result jsonb;
  kpis jsonb := '{}'::jsonb;
  series jsonb := '{}'::jsonb;
  span interval := p_end - p_start;
  prev_start timestamptz := p_start - (p_end - p_start);
  members_total bigint;
  members_before bigint;
  new_accounts bigint;
  new_prev bigint;
BEGIN
  IF p_start >= p_end THEN RAISE EXCEPTION 'Invalid analytics period'; END IF;

  CASE p_domain
    WHEN 'global', 'growth', 'users' THEN
      SELECT count(*) INTO members_total FROM students;
      SELECT count(*) INTO members_before FROM students WHERE created_at < p_start;
      SELECT count(*) INTO new_accounts FROM students WHERE created_at BETWEEN p_start AND p_end;
      SELECT count(*) INTO new_prev FROM students WHERE created_at BETWEEN prev_start AND p_start;
      series := jsonb_build_object(
        'newAccounts', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date AS d, count(*) AS n FROM students WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'members', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d::date, 'value', (SELECT count(*) FROM students WHERE created_at < d + interval '1 day')) ORDER BY d), '[]'::jsonb) FROM generate_series(date_trunc('day', p_start), date_trunc('day', p_end), interval '1 day') d),
        'previousNewAccounts', brainet_admin_daily(prev_start, p_start, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date AS d, count(*) AS n FROM students WHERE created_at BETWEEN prev_start AND p_start GROUP BY 1) x)),
        'returning', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (
          SELECT a.d, count(DISTINCT a.who) AS n FROM (
            SELECT created_at::date AS d, author_id::text AS who FROM social_posts WHERE created_at BETWEEN p_start AND p_end
            UNION ALL SELECT created_at::date, user_id::text FROM social_likes WHERE created_at BETWEEN p_start AND p_end
            UNION ALL SELECT created_at::date, author_id::text FROM social_comments WHERE created_at BETWEEN p_start AND p_end
          ) a JOIN students s ON s.id::text = a.who AND s.created_at < p_start GROUP BY 1) x))
      );
      kpis := jsonb_build_object(
        'membersTotal', members_total,
        'present', (SELECT count(*) FROM admin_member_presence WHERE seen_at > now() - interval '15 minutes'),
        'newToday', (SELECT count(*) FROM students WHERE created_at >= date_trunc('day', now())),
        'newAccounts', new_accounts,
        'dailyAverage', round(new_accounts::numeric / GREATEST(1, ceil(extract(epoch FROM span) / 86400)), 0),
        'growthPercent', CASE WHEN members_before > 0 THEN round(new_accounts::numeric * 100 / members_before, 2) END,
        'versusPreviousPercent', CASE WHEN new_prev > 0 THEN round((new_accounts - new_prev)::numeric * 100 / new_prev, 1) END,
        'returning', (SELECT count(DISTINCT a.who) FROM (
            SELECT author_id::text AS who FROM social_posts WHERE created_at BETWEEN p_start AND p_end
            UNION ALL SELECT user_id::text FROM social_likes WHERE created_at BETWEEN p_start AND p_end
            UNION ALL SELECT author_id::text FROM social_comments WHERE created_at BETWEEN p_start AND p_end
          ) a JOIN students s ON s.id::text = a.who AND s.created_at < p_start)
      );
      result := jsonb_build_object('membersTotal', members_total, 'newAccounts', new_accounts,
        'publications', (SELECT count(*) FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL),
        'accountSeries', series->'newAccounts');
    WHEN 'engagement' THEN
      kpis := jsonb_build_object(
        'likes', (SELECT count(*) FROM social_likes WHERE created_at BETWEEN p_start AND p_end),
        'comments', (SELECT count(*) FROM social_comments WHERE created_at BETWEEN p_start AND p_end),
        'reposts', (SELECT count(*) FROM social_posts WHERE original_post_id IS NOT NULL AND created_at BETWEEN p_start AND p_end),
        'shares', NULL,
        'favorites', (SELECT count(*) FROM user_favorites WHERE created_at BETWEEN p_start AND p_end),
        'engagementRate', (SELECT CASE WHEN count(*) > 0 THEN round(count(*) FILTER (WHERE likes_count + comments_count > 0)::numeric * 100 / count(*), 1) END FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL));
      series := jsonb_build_object(
        'likes', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_likes WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'comments', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_comments WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'reposts', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE original_post_id IS NOT NULL AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      result := jsonb_build_object('likes', kpis->'likes', 'comments', kpis->'comments',
        'posts', (SELECT count(*) FROM social_posts WHERE created_at BETWEEN p_start AND p_end AND deleted_at IS NULL));
    WHEN 'publications' THEN
      kpis := jsonb_build_object(
        'created', (SELECT count(*) FROM social_posts WHERE created_at BETWEEN p_start AND p_end),
        'deleted', (SELECT count(*) FROM social_posts WHERE deleted_at BETWEEN p_start AND p_end),
        'photos', (SELECT count(*) FROM social_posts WHERE media_type = 'image' AND created_at BETWEEN p_start AND p_end),
        'videos', (SELECT count(*) FROM social_posts WHERE media_type = 'video' AND created_at BETWEEN p_start AND p_end),
        'texts', (SELECT count(*) FROM social_posts WHERE COALESCE(media_type, 'text') = 'text' AND created_at BETWEEN p_start AND p_end));
      series := jsonb_build_object(
        'total', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'photos', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE media_type = 'image' AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'videos', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE media_type = 'video' AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'texts', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE COALESCE(media_type, 'text') = 'text' AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      result := jsonb_build_object('total', kpis->'created', 'series', series->'total');
    WHEN 'messaging' THEN
      kpis := jsonb_build_object(
        'conversations', (SELECT count(*) FROM conversations WHERE created_at BETWEEN p_start AND p_end),
        'messages', (SELECT count(*) FROM direct_messages WHERE created_at BETWEEN p_start AND p_end),
        'activeGroups', (SELECT count(DISTINCT group_id) FROM social_posts WHERE group_id IS NOT NULL AND created_at BETWEEN p_start AND p_end),
        'failureRate', NULL,
        'media', (SELECT count(*) FROM direct_messages WHERE media_url IS NOT NULL AND created_at BETWEEN p_start AND p_end));
      series := jsonb_build_object(
        'messages', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM direct_messages WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'conversations', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM conversations WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      result := jsonb_build_object('conversations', kpis->'conversations', 'messages', kpis->'messages');
    WHEN 'private-groups', 'communities' THEN
      kpis := jsonb_build_object(
        'created', (SELECT count(*) FROM organization_groups g WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) AND g.created_at BETWEEN p_start AND p_end),
        'total', (SELECT count(*) FROM organization_groups g WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END)),
        'newMembers', (SELECT count(*) FROM student_groups m JOIN organization_groups g ON g.id = m.group_id WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) AND m.joined_at BETWEEN p_start AND p_end),
        'posts', (SELECT count(*) FROM group_posts p JOIN organization_groups g ON g.id = p.group_id WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) AND p.created_at BETWEEN p_start AND p_end),
        'averageMembers', (SELECT round(avg(c), 1) FROM (SELECT count(m.student_id) c FROM organization_groups g LEFT JOIN student_groups m ON m.group_id = g.id WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) GROUP BY g.id) x),
        'deleted', NULL);
      series := jsonb_build_object(
        'created', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT g.created_at::date d, count(*) n FROM organization_groups g WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) AND g.created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'members', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT m.joined_at::date d, count(*) n FROM student_groups m JOIN organization_groups g ON g.id = m.group_id WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) AND m.joined_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'posts', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT p.created_at::date d, count(*) n FROM group_posts p JOIN organization_groups g ON g.id = p.group_id WHERE (CASE WHEN p_domain = 'communities' THEN g.type = 'public' ELSE g.type IN ('private','closed') END) AND p.created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      result := CASE WHEN p_domain = 'communities' THEN jsonb_build_object('communities', kpis->'created') ELSE jsonb_build_object('groups', kpis->'created') END;
    WHEN 'paid-badge' THEN
      kpis := jsonb_build_object(
        'started', (SELECT count(*) FROM badge_subscriptions WHERE created_at BETWEEN p_start AND p_end),
        'active', (SELECT count(*) FROM badge_subscriptions WHERE status = 'active'),
        'renewals', NULL,
        'cancellations', (SELECT count(*) FROM badge_subscriptions WHERE status = 'cancelled' AND updated_at BETWEEN p_start AND p_end),
        'paymentsSucceeded', (SELECT count(*) FROM payments p WHERE to_jsonb(p)->>'status' IN ('succeeded','paid','completed','success') AND p.created_at BETWEEN p_start AND p_end),
        'paymentsFailed', (SELECT count(*) FROM payments p WHERE to_jsonb(p)->>'status' IN ('failed','error','declined') AND p.created_at BETWEEN p_start AND p_end));
      series := jsonb_build_object(
        'started', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM badge_subscriptions WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'cancellations', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT updated_at::date d, count(*) n FROM badge_subscriptions WHERE status = 'cancelled' AND updated_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'active', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d::date, 'value', (SELECT count(*) FROM badge_subscriptions b WHERE b.created_at < d + interval '1 day' AND NOT (b.status = 'cancelled' AND b.updated_at < d + interval '1 day'))) ORDER BY d), '[]'::jsonb) FROM generate_series(date_trunc('day', p_start), date_trunc('day', p_end), interval '1 day') d),
        'paymentSuccessRate', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d::date, 'value', (SELECT CASE WHEN count(*) FILTER (WHERE to_jsonb(p)->>'status' IN ('succeeded','paid','completed','success','failed','error','declined')) > 0 THEN round(count(*) FILTER (WHERE to_jsonb(p)->>'status' IN ('succeeded','paid','completed','success'))::numeric * 100 / count(*) FILTER (WHERE to_jsonb(p)->>'status' IN ('succeeded','paid','completed','success','failed','error','declined')), 1) END FROM payments p WHERE p.created_at::date = d::date)) ORDER BY d), '[]'::jsonb) FROM generate_series(date_trunc('day', p_start), date_trunc('day', p_end), interval '1 day') d));
      result := jsonb_build_object('payments', (SELECT count(*) FROM payments WHERE created_at BETWEEN p_start AND p_end));
    WHEN 'referrals' THEN
      kpis := jsonb_build_object(
        'invitations', (SELECT count(*) FROM referrals WHERE created_at BETWEEN p_start AND p_end),
        'pending', (SELECT count(*) FROM referrals r WHERE to_jsonb(r)->>'status' = 'pending' AND r.created_at BETWEEN p_start AND p_end),
        'validated', (SELECT count(*) FROM referrals r WHERE to_jsonb(r)->>'status' IN ('validated','completed','rewarded') AND r.created_at BETWEEN p_start AND p_end),
        'rewardsUsed', (SELECT count(*) FROM referral_rewards WHERE state = 'used' AND used_at BETWEEN p_start AND p_end));
      kpis := kpis || jsonb_build_object('conversionPercent', CASE WHEN (kpis->>'invitations')::numeric > 0 THEN round((kpis->>'validated')::numeric * 100 / (kpis->>'invitations')::numeric, 1) END);
      series := jsonb_build_object(
        'invitations', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM referrals WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'validated', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT r.created_at::date d, count(*) n FROM referrals r WHERE to_jsonb(r)->>'status' IN ('validated','completed','rewarded') AND r.created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'rewardsUsed', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT used_at::date d, count(*) n FROM referral_rewards WHERE state = 'used' AND used_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      result := jsonb_build_object('discountPercent', 10, 'stackable', false, 'rewards', (SELECT count(*) FROM referral_rewards WHERE created_at BETWEEN p_start AND p_end), 'used', kpis->'rewardsUsed');
    WHEN 'reports' THEN
      kpis := jsonb_build_object(
        'received', (SELECT count(*) FROM moderation_reports WHERE created_at BETWEEN p_start AND p_end),
        'pending', (SELECT count(*) FROM moderation_reports WHERE status IN ('pending','reviewing','decision_pending')),
        'processed', (SELECT count(*) FROM moderation_reports WHERE status = 'processed' AND updated_at BETWEEN p_start AND p_end),
        'rejected', (SELECT count(*) FROM moderation_decisions d WHERE d.decision = 'keep' AND d.applied_at BETWEEN p_start AND p_end),
        'averageDelayHours', (SELECT round(avg(extract(epoch FROM updated_at - created_at) / 3600)::numeric, 1) FROM moderation_reports WHERE status = 'processed' AND updated_at BETWEEN p_start AND p_end));
      series := jsonb_build_object(
        'received', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM moderation_reports WHERE created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'processed', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT updated_at::date d, count(*) n FROM moderation_reports WHERE status = 'processed' AND updated_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'previousReceived', brainet_admin_daily(prev_start, p_start, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM moderation_reports WHERE created_at BETWEEN prev_start AND p_start GROUP BY 1) x)),
        'delayHours', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', d::date, 'value', (SELECT round(avg(extract(epoch FROM r.updated_at - r.created_at) / 3600)::numeric, 1) FROM moderation_reports r WHERE r.status = 'processed' AND r.updated_at::date = d::date)) ORDER BY d), '[]'::jsonb) FROM generate_series(date_trunc('day', p_start), date_trunc('day', p_end), interval '1 day') d));
      result := jsonb_build_object('received', kpis->'received', 'processed', kpis->'processed');
    WHEN 'reels-moments' THEN
      kpis := jsonb_build_object(
        'reels', (SELECT count(*) FROM social_posts WHERE media_type = 'reel' AND created_at BETWEEN p_start AND p_end),
        'moments', (SELECT count(*) FROM social_posts WHERE media_type = 'moment' AND created_at BETWEEN p_start AND p_end),
        'reelViews', (SELECT COALESCE(sum(views_count), 0) FROM social_posts WHERE media_type = 'reel' AND created_at BETWEEN p_start AND p_end),
        'reelLikes', (SELECT COALESCE(sum(likes_count), 0) FROM social_posts WHERE media_type = 'reel' AND created_at BETWEEN p_start AND p_end),
        'momentReplies', (SELECT count(*) FROM social_comments c JOIN social_posts p ON p.id = c.post_id WHERE p.media_type = 'moment' AND c.created_at BETWEEN p_start AND p_end),
        'creators', (SELECT count(DISTINCT author_id) FROM social_posts WHERE media_type IN ('reel','moment') AND created_at BETWEEN p_start AND p_end));
      series := jsonb_build_object(
        'reels', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE media_type = 'reel' AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'moments', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE media_type = 'moment' AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      series := series || jsonb_build_object('reelsDay', series->'reels');
    WHEN 'combined' THEN
      kpis := jsonb_build_object(
        'created', (SELECT count(*) FROM social_posts WHERE media_type = 'combined' AND created_at BETWEEN p_start AND p_end),
        'total', (SELECT count(*) FROM social_posts WHERE media_type = 'combined' AND deleted_at IS NULL),
        'averageParts', (SELECT round(avg(jsonb_array_length(CASE WHEN jsonb_typeof(extra->'parts') = 'array' THEN extra->'parts' ELSE '[]'::jsonb END))::numeric, 1) FROM social_posts WHERE media_type = 'combined' AND created_at BETWEEN p_start AND p_end),
        'views', (SELECT COALESCE(sum(views_count), 0) FROM social_posts WHERE media_type = 'combined' AND created_at BETWEEN p_start AND p_end),
        'likes', (SELECT COALESCE(sum(likes_count), 0) FROM social_posts WHERE media_type = 'combined' AND created_at BETWEEN p_start AND p_end),
        'comments', (SELECT COALESCE(sum(comments_count), 0) FROM social_posts WHERE media_type = 'combined' AND created_at BETWEEN p_start AND p_end));
      series := jsonb_build_object('created', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM social_posts WHERE media_type = 'combined' AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
      series := series || jsonb_build_object('createdDay', series->'created');
    WHEN 'retention' THEN
      -- Cohorte : comptes créés pendant la période précédente ; « retenus » = actifs (publication, j'aime, commentaire, message) pendant la période.
      kpis := (WITH acts AS (
          SELECT author_id::text AS who, created_at AS at FROM social_posts WHERE created_at BETWEEN prev_start AND p_end
          UNION ALL SELECT user_id::text, created_at FROM social_likes WHERE created_at BETWEEN prev_start AND p_end
          UNION ALL SELECT author_id::text, created_at FROM social_comments WHERE created_at BETWEEN prev_start AND p_end
          UNION ALL SELECT sender_id::text, created_at FROM direct_messages WHERE created_at BETWEEN prev_start AND p_end),
        cohort AS (SELECT id::text AS id, uid FROM students WHERE created_at BETWEEN prev_start AND p_start),
        actives AS (SELECT DISTINCT who FROM acts WHERE at BETWEEN p_start AND p_end)
        SELECT jsonb_build_object(
          'cohort', (SELECT count(*) FROM cohort),
          'retained', (SELECT count(*) FROM cohort c WHERE EXISTS (SELECT 1 FROM actives a WHERE a.who = c.id OR a.who = c.uid)),
          'activeMembers', (SELECT count(*) FROM actives),
          'active7', (SELECT count(DISTINCT who) FROM acts WHERE at > p_end - interval '7 days'),
          'previousActive', (SELECT count(DISTINCT who) FROM acts WHERE at BETWEEN prev_start AND p_start)));
      kpis := kpis || jsonb_build_object('retentionPercent', CASE WHEN (kpis->>'cohort')::numeric > 0 THEN round((kpis->>'retained')::numeric * 100 / (kpis->>'cohort')::numeric, 1) END);
      series := jsonb_build_object('activeMembers', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (
        SELECT a.at::date d, count(DISTINCT a.who) n FROM (
          SELECT author_id::text AS who, created_at AS at FROM social_posts WHERE created_at BETWEEN p_start AND p_end
          UNION ALL SELECT user_id::text, created_at FROM social_likes WHERE created_at BETWEEN p_start AND p_end
          UNION ALL SELECT author_id::text, created_at FROM social_comments WHERE created_at BETWEEN p_start AND p_end
          UNION ALL SELECT sender_id::text, created_at FROM direct_messages WHERE created_at BETWEEN p_start AND p_end) a GROUP BY 1) x)));
    WHEN 'performance' THEN
      -- Santé mesurée à partir du journal de sécurité (connexions et appels d'authentification enregistrés).
      kpis := jsonb_build_object(
        'events', (SELECT count(*) FROM security_events WHERE created_at BETWEEN p_start AND p_end),
        'failures', (SELECT count(*) FROM security_events WHERE NOT success AND created_at BETWEEN p_start AND p_end),
        'serverErrors', (SELECT count(*) FROM security_events WHERE status_code >= 500 AND created_at BETWEEN p_start AND p_end),
        'presentNow', (SELECT count(*) FROM admin_member_presence WHERE seen_at > now() - interval '15 minutes'));
      kpis := kpis || jsonb_build_object('successRate', CASE WHEN (kpis->>'events')::numeric > 0 THEN round(100 - (kpis->>'failures')::numeric * 100 / (kpis->>'events')::numeric, 1) END);
      series := jsonb_build_object(
        'events', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM security_events WHERE true AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'failures', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM security_events WHERE NOT success AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)),
        'serverErrors', brainet_admin_daily(p_start, p_end, (SELECT COALESCE(jsonb_object_agg(d, n), '{}'::jsonb) FROM (SELECT created_at::date d, count(*) n FROM security_events WHERE status_code >= 500 AND created_at BETWEEN p_start AND p_end GROUP BY 1) x)));
    ELSE RAISE EXCEPTION 'Unknown analytics domain';
  END CASE;
  RETURN COALESCE(result, '{}'::jsonb) || jsonb_build_object('available', true, 'kpis', kpis, 'series', series);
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
REVOKE ALL ON FUNCTION public.brainet_admin_daily(timestamptz,timestamptz,jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.confirm_brainet_admin_refund(uuid,uuid,text) FROM PUBLIC;
