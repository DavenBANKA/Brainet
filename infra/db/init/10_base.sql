-- =============================================================================
-- Brainet — schéma de base consolidé (nouvelle base PostgreSQL, vide)
-- =============================================================================
-- Regroupe en un seul fichier les tables historiques éparpillées dans
-- backend/*.sql et backend/src/config/*.sql, telles que le code les utilise.
-- Les identifiants « polymorphes » (étudiant ou organisation, uid Firebase ou
-- id) sont en TEXT pour accepter les deux formes sans erreur de type.
-- Viennent ensuite : supabase_schema.sql (administration), referral_system.sql
-- (parrainage) et migration_member_features.sql (fonctions membre).
-- =============================================================================

-- --- Comptes -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.super_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text,
  password_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  password_hash text,
  phone text,
  address text,
  siret text,
  description text,
  website text,
  logo_url text,
  avatar_url text,
  cover_url text,
  access_code text UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  is_premium boolean NOT NULL DEFAULT false,
  default_group_id uuid,
  last_notification_date date,
  next_payment_due date,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uid text UNIQUE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  name text,
  email text UNIQUE NOT NULL,
  password_hash text,
  auth_provider text DEFAULT 'password',
  avatar_url text,
  cover_url text,
  bio text,
  headline text,
  location text,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  registered_with_code text,
  status text NOT NULL DEFAULT 'active',
  restriction_until timestamptz,
  is_premium boolean NOT NULL DEFAULT false,
  email_verified_at timestamptz,
  followers_count integer NOT NULL DEFAULT 0,
  following_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_students_org ON public.students (organization_id);
CREATE INDEX IF NOT EXISTS idx_students_username ON public.students ((settings ->> 'username'));

-- --- Groupes privés et communautés ----------------------------------------------
CREATE TABLE IF NOT EXISTS public.organization_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'public' CHECK (type IN ('public', 'private', 'closed')),
  created_by text,
  creator_id text,
  who_can_post varchar(20) NOT NULL DEFAULT 'all',
  avatar_url text,
  cover_url text,
  image_url text,
  invite_code text UNIQUE,
  member_count integer NOT NULL DEFAULT 0,
  status text DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_groups_type ON public.organization_groups (type);
CREATE INDEX IF NOT EXISTS idx_org_groups_org ON public.organization_groups (organization_id);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizations_default_group_fk') THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_default_group_fk FOREIGN KEY (default_group_id) REFERENCES public.organization_groups(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.student_groups (
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.organization_groups(id) ON DELETE CASCADE,
  organization_id uuid,
  status text NOT NULL DEFAULT 'active',
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, group_id)
);
CREATE INDEX IF NOT EXISTS idx_student_groups_group ON public.student_groups (group_id);

CREATE TABLE IF NOT EXISTS public.group_invite_links (
  group_id uuid PRIMARY KEY REFERENCES public.organization_groups(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Publications de groupe d'organisation (fil historique des entreprises)
CREATE TABLE IF NOT EXISTS public.group_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid REFERENCES public.organization_groups(id) ON DELETE CASCADE,
  author_id text NOT NULL,
  author_type text NOT NULL DEFAULT 'organization',
  content text,
  post_type text DEFAULT 'text',
  resource_url text,
  resource_meta jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- --- Réseau social ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id text NOT NULL,
  author_type text NOT NULL DEFAULT 'student',
  content text,
  media_type text DEFAULT 'text',
  media_url text,
  filename text,
  extra jsonb,
  location text,
  original_post_id uuid REFERENCES public.social_posts(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.organization_groups(id) ON DELETE SET NULL,
  organization_id uuid,
  student_id text,
  is_pinned boolean NOT NULL DEFAULT false,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  shares_count integer NOT NULL DEFAULT 0,
  reposts_count integer NOT NULL DEFAULT 0,
  views_count integer NOT NULL DEFAULT 0,
  status text DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz,
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_social_posts_created ON public.social_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_author ON public.social_posts (author_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_group ON public.social_posts (group_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_media ON public.social_posts (media_type, created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.social_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  user_type text NOT NULL DEFAULT 'student',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id, user_type)
);

CREATE TABLE IF NOT EXISTS public.social_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  author_id text NOT NULL,
  author_type text NOT NULL DEFAULT 'student',
  content text NOT NULL,
  likes_count integer NOT NULL DEFAULT 0,
  status text DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_social_comments_post ON public.social_comments (post_id, created_at);

CREATE TABLE IF NOT EXISTS public.social_comment_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL REFERENCES public.social_comments(id) ON DELETE CASCADE,
  post_id uuid REFERENCES public.social_posts(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  user_type text NOT NULL DEFAULT 'student',
  created_at timestamptz DEFAULT now(),
  UNIQUE (comment_id, user_id, user_type)
);

CREATE TABLE IF NOT EXISTS public.social_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id text NOT NULL,
  follower_type text NOT NULL DEFAULT 'student',
  following_id text NOT NULL,
  following_type text NOT NULL DEFAULT 'student',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (follower_id, follower_type, following_id, following_type)
);
CREATE INDEX IF NOT EXISTS idx_social_follows_following ON public.social_follows (following_id);

CREATE TABLE IF NOT EXISTS public.user_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  user_type text NOT NULL DEFAULT 'student',
  item_id text NOT NULL,
  item_type text NOT NULL DEFAULT 'post',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, user_type, item_id, item_type)
);

CREATE TABLE IF NOT EXISTS public.user_interests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text NOT NULL,
  subject text NOT NULL,
  weight integer NOT NULL DEFAULT 1,
  last_interaction timestamptz DEFAULT now(),
  UNIQUE (user_id, subject)
);

CREATE TABLE IF NOT EXISTS public.ai_moderation_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id text,
  author_type text,
  content text,
  score numeric,
  reasons jsonb,
  flagged_at timestamptz DEFAULT now()
);

-- --- Messagerie --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  last_message_at timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  user_type text NOT NULL DEFAULT 'student',
  joined_at timestamptz DEFAULT now(),
  blocked_by_me boolean DEFAULT false,
  deleted_for_me boolean DEFAULT false,
  cleared_at timestamptz,
  UNIQUE (conversation_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_participants_user ON public.conversation_participants (user_id);

CREATE TABLE IF NOT EXISTS public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id text NOT NULL,
  sender_type text NOT NULL DEFAULT 'student',
  content text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  read boolean DEFAULT false,
  media_url text,
  media_type text DEFAULT 'text'
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.direct_messages (conversation_id, created_at);

-- --- Notifications -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL,
  organization_id uuid,
  group_id uuid,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  actor_id text,
  resource_id text,
  resource_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_student_notifications_student ON public.student_notifications (student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.organization_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  days_remaining integer,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.push_device_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_uid text NOT NULL,
  fcm_token text NOT NULL UNIQUE,
  platform text DEFAULT 'web',
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_push_device_tokens_student_uid ON public.push_device_tokens (student_uid);

-- --- Plateforme --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  start_time time,
  end_time time,
  is_active boolean DEFAULT true,
  priority integer DEFAULT 0,
  recurrence_type text,
  recurrence_interval integer,
  recurrence_days jsonb,
  created_by uuid REFERENCES public.super_admins(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_mode boolean DEFAULT false,
  commission_rate numeric DEFAULT 15,
  ai_temperature numeric DEFAULT 0.7,
  max_students_per_org integer DEFAULT 500,
  announcement_message text DEFAULT '',
  updated_at timestamptz DEFAULT now()
);
INSERT INTO public.system_settings (maintenance_mode) SELECT false WHERE NOT EXISTS (SELECT 1 FROM public.system_settings);

CREATE TABLE IF NOT EXISTS public.feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text,
  content text NOT NULL,
  rating integer CHECK (rating BETWEEN 1 AND 5),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'read', 'replied')),
  response text,
  is_public boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- --- Fonctions appelées par l'API (RPC) ----------------------------------------------
CREATE OR REPLACE FUNCTION public.get_trending_posts(limit_val integer, offset_val integer)
RETURNS SETOF public.social_posts LANGUAGE sql STABLE AS $$
  SELECT * FROM public.social_posts
  WHERE deleted_at IS NULL AND group_id IS NULL
  ORDER BY (
    ((COALESCE(likes_count,0)*12 + COALESCE(comments_count,0)*25 + COALESCE(reposts_count,0)*40
      + LN(COALESCE(views_count,0)+1)*10
      + CASE WHEN created_at > now() - interval '12 hours' THEN 60 ELSE 0 END
      + CASE WHEN COALESCE(views_count,0) = 0 THEN 30 ELSE 0 END)
     / POWER(EXTRACT(EPOCH FROM (now() - created_at))/3600 + 2, 1.5)) * (0.9 + random()*0.2)
  ) DESC
  LIMIT limit_val OFFSET offset_val
$$;

CREATE OR REPLACE FUNCTION public.get_trending_groups(limit_val integer)
RETURNS SETOF public.organization_groups LANGUAGE sql STABLE AS $$
  SELECT og.* FROM public.organization_groups og
  LEFT JOIN (SELECT group_id, count(*) AS activity_count FROM public.social_posts
             WHERE created_at > now() - interval '7 days' GROUP BY group_id) a ON a.group_id = og.id
  WHERE og.type = 'public'
  ORDER BY (COALESCE(a.activity_count,0)*10) / POWER(EXTRACT(EPOCH FROM (now() - og.created_at))/3600 + 2, 1.2) DESC
  LIMIT limit_val
$$;

CREATE OR REPLACE FUNCTION public.increment_views(post_id uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE public.social_posts SET views_count = COALESCE(views_count,0) + 1 WHERE id = post_id
$$;
CREATE OR REPLACE FUNCTION public.increment_comment_likes(p_comment_id uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE public.social_comments SET likes_count = COALESCE(likes_count,0) + 1 WHERE id = p_comment_id
$$;
CREATE OR REPLACE FUNCTION public.decrement_comment_likes(p_comment_id uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE public.social_comments SET likes_count = GREATEST(0, COALESCE(likes_count,0) - 1) WHERE id = p_comment_id
$$;
CREATE OR REPLACE FUNCTION public.increment_reposts_count(p_post_id uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE public.social_posts SET reposts_count = COALESCE(reposts_count,0) + 1 WHERE id = p_post_id
$$;
CREATE OR REPLACE FUNCTION public.decrement_comments_count(p_post_id uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE public.social_posts SET comments_count = GREATEST(0, COALESCE(comments_count,0) - 1) WHERE id = p_post_id
$$;

CREATE OR REPLACE FUNCTION public.get_conversation_between_users(user1 text, user2 text)
RETURNS TABLE (conversation_id uuid) LANGUAGE sql STABLE AS $$
  SELECT p1.conversation_id
  FROM public.conversation_participants p1
  JOIN public.conversation_participants p2 ON p1.conversation_id = p2.conversation_id
  WHERE p1.user_id = user1 AND p2.user_id = user2
    AND (SELECT count(*) FROM public.conversation_participants c WHERE c.conversation_id = p1.conversation_id) = 2
$$;

CREATE OR REPLACE FUNCTION public.log_user_interest(uid text, subj text) RETURNS void LANGUAGE sql AS $$
  INSERT INTO public.user_interests (user_id, subject, weight) VALUES (uid, subj, 1)
  ON CONFLICT (user_id, subject) DO UPDATE SET weight = public.user_interests.weight + 1, last_interaction = now()
$$;

-- Code d'accès d'organisation : 8 caractères lisibles, unique.
CREATE OR REPLACE FUNCTION public.generate_access_code() RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..8 LOOP
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.organizations WHERE access_code = code);
  END LOOP;
  RETURN code;
END $$;

-- Création d'un groupe par un étudiant (communauté publique ou groupe privé).
CREATE OR REPLACE FUNCTION public.create_organization_group_student(p_name text, p_description text, p_type text, p_created_by text DEFAULT NULL)
RETURNS public.organization_groups LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.organization_groups%ROWTYPE;
BEGIN
  INSERT INTO public.organization_groups (name, description, type, created_by, creator_id)
  VALUES (p_name, p_description, p_type, NULLIF(btrim(p_created_by), ''), NULLIF(btrim(p_created_by), ''))
  RETURNING * INTO r;
  RETURN r;
END $$;

-- Compteurs d'abonnés / abonnements sur students.
CREATE OR REPLACE FUNCTION public.update_follow_counts() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.students SET following_count = following_count + 1 WHERE id::text = NEW.follower_id OR uid = NEW.follower_id;
    UPDATE public.students SET followers_count = followers_count + 1 WHERE id::text = NEW.following_id OR uid = NEW.following_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.students SET following_count = GREATEST(0, following_count - 1) WHERE id::text = OLD.follower_id OR uid = OLD.follower_id;
    UPDATE public.students SET followers_count = GREATEST(0, followers_count - 1) WHERE id::text = OLD.following_id OR uid = OLD.following_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trg_update_follow_counts ON public.social_follows;
CREATE TRIGGER trg_update_follow_counts AFTER INSERT OR DELETE ON public.social_follows
  FOR EACH ROW EXECUTE FUNCTION public.update_follow_counts();

-- Compteur de membres des groupes.
CREATE OR REPLACE FUNCTION public.update_group_member_count() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE gid uuid := COALESCE(NEW.group_id, OLD.group_id);
BEGIN
  UPDATE public.organization_groups
     SET member_count = (SELECT count(*) FROM public.student_groups WHERE group_id = gid AND status = 'active')
   WHERE id = gid;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trg_update_group_member_count ON public.student_groups;
CREATE TRIGGER trg_update_group_member_count AFTER INSERT OR UPDATE OR DELETE ON public.student_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_group_member_count();

-- Compteurs de J'aime, commentaires et partages (le code s'appuie sur ces déclencheurs ;
-- la suppression d'un commentaire décrémente déjà via decrement_comments_count).
CREATE OR REPLACE FUNCTION public.update_likes_count() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN UPDATE public.social_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN UPDATE public.social_posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trigger_update_likes_count ON public.social_likes;
CREATE TRIGGER trigger_update_likes_count AFTER INSERT OR DELETE ON public.social_likes
  FOR EACH ROW EXECUTE FUNCTION public.update_likes_count();

CREATE OR REPLACE FUNCTION public.update_comments_count() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.social_posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trigger_update_comments_count ON public.social_comments;
CREATE TRIGGER trigger_update_comments_count AFTER INSERT ON public.social_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_comments_count();

CREATE OR REPLACE FUNCTION public.update_shares_count() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.original_post_id IS NOT NULL THEN
    UPDATE public.social_posts SET shares_count = shares_count + 1 WHERE id = NEW.original_post_id;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trigger_update_shares_count ON public.social_posts;
CREATE TRIGGER trigger_update_shares_count AFTER INSERT ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_shares_count();
