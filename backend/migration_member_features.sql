-- =============================================================================
-- Brainet — fonctionnalités membre complètes (web Daven-frontend + console)
-- =============================================================================
-- Idempotent : peut être rejoué sans risque (IF NOT EXISTS partout).
-- À appliquer APRÈS supabase_schema.sql, dans l'éditeur SQL de Supabase.
--
-- Identifiant membre : `member_id` / `*_id` en text = students.id (uuid en texte),
-- comme dans les tables d'administration existantes.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Profil et informations personnelles
-- -----------------------------------------------------------------------------
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS is_private boolean NOT NULL DEFAULT false;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS pronouns text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS website_label text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS website_url text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS birth_date date;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS deletion_requested_at timestamptz;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS deletion_scheduled_for timestamptz;

-- -----------------------------------------------------------------------------
-- 2. Réglages (notifications, confidentialité, langue, thème)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.member_settings (
  member_id text PRIMARY KEY,
  notifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  privacy jsonb NOT NULL DEFAULT '{}'::jsonb,
  language text NOT NULL DEFAULT 'fr',
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('dark','light','system')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Sécurité : sessions, mot de passe oublié, changement d'e-mail
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.member_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  user_agent text,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_reason text
);
CREATE INDEX IF NOT EXISTS idx_member_sessions_member ON public.member_sessions (member_id, revoked_at);

CREATE TABLE IF NOT EXISTS public.member_password_resets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_member_password_resets_member ON public.member_password_resets (member_id);

CREATE TABLE IF NOT EXISTS public.member_email_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  new_email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. Relations : blocages, sourdines, publications masquées, demandes de suivi
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.member_blocks (
  member_id text NOT NULL,
  blocked_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, blocked_id),
  CHECK (member_id <> blocked_id)
);
CREATE INDEX IF NOT EXISTS idx_member_blocks_blocked ON public.member_blocks (blocked_id);

-- Réglages par compte suivi : sourdine des publications / Moments, alertes de publication.
CREATE TABLE IF NOT EXISTS public.member_account_prefs (
  member_id text NOT NULL,
  target_id text NOT NULL,
  mute_posts boolean NOT NULL DEFAULT false,
  mute_moments boolean NOT NULL DEFAULT false,
  notify_posts boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, target_id)
);
CREATE INDEX IF NOT EXISTS idx_member_account_prefs_target ON public.member_account_prefs (target_id) WHERE notify_posts;

-- Sourdine d'une conversation ou d'un groupe / d'une communauté.
CREATE TABLE IF NOT EXISTS public.member_mutes (
  member_id text NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('conversation','group')),
  target_id text NOT NULL,
  muted_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS public.member_hidden_posts (
  member_id text NOT NULL,
  post_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, post_id)
);

CREATE TABLE IF NOT EXISTS public.social_follow_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id text NOT NULL,
  target_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  CHECK (requester_id <> target_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_follow_requests_pending
  ON public.social_follow_requests (requester_id, target_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_follow_requests_target ON public.social_follow_requests (target_id, status);

-- -----------------------------------------------------------------------------
-- 5. Création : brouillons et Combiné
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.member_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('post','reel','moment','memo','combined')),
  title text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_member_drafts_member ON public.member_drafts (member_id, updated_at DESC);

ALTER TABLE public.social_posts ADD COLUMN IF NOT EXISTS cover_url text;
-- Validation des publications de groupe (distinct de moderation_status, réservé à la modération admin).
ALTER TABLE public.social_posts ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'approved'
  CHECK (approval_status IN ('approved','pending','rejected'));

CREATE TABLE IF NOT EXISTS public.combined_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position >= 0),
  part_type text NOT NULL CHECK (part_type IN ('image','video','text','audio','pdf','memo')),
  media_url text,
  thumbnail_url text,
  content text,
  duration_seconds integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (media_url IS NOT NULL OR content IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_combined_parts_post ON public.combined_parts (post_id, position);

-- -----------------------------------------------------------------------------
-- 6. Groupes privés et communautés : réglages, rôles, adhésions, modération
-- -----------------------------------------------------------------------------
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS rules jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS handle text;
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS join_policy text NOT NULL DEFAULT 'open'
  CHECK (join_policy IN ('open','approval','invite'));
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS post_approval boolean NOT NULL DEFAULT false;
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS feed_order text NOT NULL DEFAULT 'recent'
  CHECK (feed_order IN ('recent','popular'));
ALTER TABLE public.organization_groups ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS uq_organization_groups_handle
  ON public.organization_groups (lower(handle)) WHERE handle IS NOT NULL;

ALTER TABLE public.student_groups ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member'
  CHECK (role IN ('owner','moderator','member'));
ALTER TABLE public.student_groups ADD COLUMN IF NOT EXISTS request_message text;

-- -----------------------------------------------------------------------------
-- 7. Paiements (badge) — table lue par la console, jamais créée jusqu'ici
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS subscription_id uuid;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS amount numeric(12,2);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS currency text DEFAULT 'XOF';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS status text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS provider_reference text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_provider_reference
  ON public.payments (provider_reference) WHERE provider_reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_member ON public.payments (member_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 8. Badge : renouvellement automatique (« Annuler le renouvellement »)
-- -----------------------------------------------------------------------------
ALTER TABLE public.badge_subscriptions ADD COLUMN IF NOT EXISTS auto_renew boolean NOT NULL DEFAULT true;

-- -----------------------------------------------------------------------------
-- 9. Moyens de connexion (Firebase : Google, Apple, Microsoft, e-mail…) et
--    vérification d'e-mail des comptes à mot de passe
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.member_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  provider text NOT NULL,
  provider_uid text NOT NULL,
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_uid)
);
CREATE INDEX IF NOT EXISTS idx_member_identities_member ON public.member_identities (member_id);

CREATE TABLE IF NOT EXISTS public.member_email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS auth_provider text;

-- ─────────────────────────────────────────────────────────────────────────
-- 10. Journal de sécurité (connexions, mots de passe, e-mail, sessions…)
--     Conservation : 90 jours (purge par le worker de maintenance).
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS security_events (
  id bigserial PRIMARY KEY,
  event_type text NOT NULL,
  success boolean NOT NULL,
  status_code integer,
  member_id text,
  email text,
  ip text,
  user_agent text,
  country text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_security_events_created ON security_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_member ON security_events (member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_ip ON security_events (ip, created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────
-- 11. Console d'administration : espaces de travail (modération, bureau,
--     plateforme). Chaque outil range ses fiches dans une « collection ».
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace text NOT NULL,
  collection text NOT NULL,
  title text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_records_ws ON admin_records (workspace, collection, updated_at DESC);

-- Badges attribués par l'administration (sans paiement).
CREATE TABLE IF NOT EXISTS admin_badge_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL,
  reason text,
  granted_by text,
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by text,
  revoke_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_badge_grants_member ON admin_badge_grants (member_id, created_at DESC);

-- Annonces officielles (« messages publicitaires » de Brainet) affichées dans le fil.
CREATE TABLE IF NOT EXISTS official_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  media_url text,
  cta_label text,
  cta_url text,
  placement text NOT NULL DEFAULT 'feed',
  status text NOT NULL DEFAULT 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  frequency integer NOT NULL DEFAULT 8,
  impressions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_official_announcements_live ON official_announcements (status, placement);

-- Preuves de consentement aux cookies (RGPD / ePrivacy). Aucune donnée en clair :
-- l'IP et le navigateur sont stockés sous forme d'empreinte. Purge après 13 mois.
CREATE TABLE IF NOT EXISTS cookie_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consent_id text NOT NULL,
  member_id text,
  version integer NOT NULL DEFAULT 1,
  choices jsonb NOT NULL DEFAULT '{}'::jsonb,
  method text NOT NULL DEFAULT 'custom',
  page text,
  gpc boolean NOT NULL DEFAULT false,
  ip_hash text,
  ua_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cookie_consents_created ON cookie_consents (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cookie_consents_consent ON cookie_consents (consent_id, created_at DESC);

-- Secrets de la plateforme saisis depuis la console (ex. compte de service
-- Firebase), chiffrés par l'API (AES-256-GCM) ; lisibles par service_role seul.
CREATE TABLE IF NOT EXISTS platform_secrets (
  name text PRIMARY KEY,
  value text NOT NULL,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON platform_secrets FROM PUBLIC;

-- Conversation effacée de son côté : les messages antérieurs à cette date ne s'affichent plus.
ALTER TABLE conversation_participants ADD COLUMN IF NOT EXISTS cleared_at timestamptz;
