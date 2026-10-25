-- Apply AFTER the existing social, referral and administrative schemas.
BEGIN;
DO $$ BEGIN
  IF to_regclass('public.social_comments') IS NOT NULL THEN
    ALTER TABLE social_comments ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES social_comments(id) ON DELETE CASCADE;
    CREATE INDEX IF NOT EXISTS social_comments_parent_idx ON social_comments(parent_id);
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS students_username_unique ON public.students(lower(settings->>'username'))
  WHERE settings->>'username' IS NOT NULL AND settings->>'username' <> '';

CREATE TABLE IF NOT EXISTS public.member_follow_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id text NOT NULL,
  follower_type text NOT NULL CHECK (follower_type IN ('student','organization')),
  target_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_id,follower_type,target_id),
  CHECK(follower_id <> target_id)
);
ALTER TABLE public.member_follow_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.member_sessions (
  id uuid PRIMARY KEY,
  member_id text NOT NULL,
  device text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS member_sessions_owner_idx ON public.member_sessions(member_id);
ALTER TABLE public.member_sessions ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.push_device_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_uid text NOT NULL,
  fcm_token text NOT NULL UNIQUE, platform text DEFAULT 'web',
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.push_device_tokens ADD COLUMN IF NOT EXISTS session_id uuid REFERENCES public.member_sessions(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS push_device_tokens_owner_idx ON public.push_device_tokens(student_uid);
ALTER TABLE public.push_device_tokens ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.member_password_resets (
  token_hash text PRIMARY KEY,
  member_id text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE INDEX IF NOT EXISTS member_password_resets_email_created ON public.member_password_resets(email,created_at);
ALTER TABLE public.member_password_resets ENABLE ROW LEVEL SECURITY;

DROP FUNCTION IF EXISTS public.brainet_create_support_ticket(text,text,text);
CREATE OR REPLACE FUNCTION public.brainet_create_support_ticket(p_member_id text,p_subject text,p_message text,p_category text DEFAULT 'general')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ticket uuid;
BEGIN
  IF length(trim(p_subject)) NOT BETWEEN 1 AND 150 OR length(trim(p_message)) NOT BETWEEN 1 AND 5000 THEN RAISE EXCEPTION 'INVALID_SUPPORT'; END IF;
  IF p_category NOT IN ('general','account','security','post','messaging','referral','badge','report') THEN RAISE EXCEPTION 'INVALID_CATEGORY'; END IF;
  INSERT INTO admin_support_tickets(member_id,subject,category) VALUES(p_member_id,p_subject,p_category) RETURNING id INTO ticket;
  INSERT INTO admin_support_messages(ticket_id,sender_type,sender_id,body) VALUES(ticket,'member',p_member_id,p_message);
  RETURN jsonb_build_object('id',ticket,'status','open');
END; $$;

CREATE OR REPLACE FUNCTION public.brainet_decide_follow_request(p_request_id uuid,p_member_id text,p_accept boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE request member_follow_requests;
BEGIN
  SELECT * INTO request FROM member_follow_requests WHERE id=p_request_id AND target_id=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'REQUEST_NOT_FOUND'; END IF;
  IF p_accept AND NOT EXISTS(SELECT 1 FROM social_follows WHERE follower_id=request.follower_id AND following_id=p_member_id) THEN
    INSERT INTO social_follows(follower_id,follower_type,following_id,following_type) VALUES(request.follower_id,request.follower_type,p_member_id,'student');
  END IF;
  DELETE FROM member_follow_requests WHERE id=request.id;
  RETURN jsonb_build_object('accepted',p_accept);
END; $$;

CREATE OR REPLACE FUNCTION public.brainet_consume_password_reset(p_hash text,p_password_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE reset_row member_password_resets;
BEGIN
  SELECT * INTO reset_row FROM member_password_resets WHERE token_hash=p_hash AND used_at IS NULL AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE students SET password_hash=p_password_hash WHERE id::text=reset_row.member_id AND lower(email)=reset_row.email;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE member_password_resets SET used_at=now() WHERE member_id=reset_row.member_id AND used_at IS NULL;
  UPDATE member_sessions SET revoked_at=now() WHERE member_id=reset_row.member_id AND revoked_at IS NULL;
  RETURN true;
END; $$;

REVOKE ALL ON FUNCTION public.brainet_create_support_ticket(text,text,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.brainet_decide_follow_request(uuid,text,boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.brainet_consume_password_reset(text,text) FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    GRANT EXECUTE ON FUNCTION public.brainet_create_support_ticket(text,text,text,text) TO service_role;
    GRANT EXECUTE ON FUNCTION public.brainet_decide_follow_request(uuid,text,boolean) TO service_role;
    GRANT EXECUTE ON FUNCTION public.brainet_consume_password_reset(text,text) TO service_role;
  END IF;
END $$;
CREATE OR REPLACE FUNCTION public.brainet_delete_member(p_member_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE member_uid text; keys text[]; item record;
BEGIN
  SELECT uid INTO member_uid FROM students WHERE id::text=p_member_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  keys := array_remove(ARRAY[p_member_id,member_uid],NULL);
  -- Each operation participates in the same transaction. Any FK error rolls everything back.
  FOR item IN SELECT * FROM (VALUES
    ('student_notifications','student_id'),('user_favorites','user_id'),('social_likes','user_id'),
    ('social_comment_likes','user_id'),('social_comments','author_id'),('direct_messages','sender_id'),
    ('conversation_participants','user_id'),('student_groups','student_id'),('push_device_tokens','student_uid')
  ) AS targets(tbl,col) LOOP
    IF to_regclass('public.'||item.tbl) IS NOT NULL THEN
      EXECUTE format('DELETE FROM public.%I WHERE %I::text=ANY($1)',item.tbl,item.col) USING keys;
    END IF;
  END LOOP;
  DELETE FROM social_follows WHERE follower_id::text=ANY(keys) OR following_id::text=ANY(keys);
  DELETE FROM member_follow_requests WHERE follower_id=ANY(keys) OR target_id=ANY(keys);
  DELETE FROM member_password_resets WHERE member_id=p_member_id;
  DELETE FROM member_sessions WHERE member_id=p_member_id;
  IF to_regclass('public.social_posts') IS NOT NULL THEN
    UPDATE social_posts SET deleted_at=now() WHERE author_id::text=ANY(keys);
  END IF;
  IF to_regclass('public.organization_groups') IS NOT NULL THEN
    UPDATE organization_groups SET created_by=NULL WHERE created_by::text=p_member_id;
  END IF;
  DELETE FROM students WHERE id::text=p_member_id;
  RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.brainet_delete_member(text) FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    GRANT EXECUTE ON FUNCTION public.brainet_delete_member(text) TO service_role;
  END IF;
END $$;
COMMIT;
