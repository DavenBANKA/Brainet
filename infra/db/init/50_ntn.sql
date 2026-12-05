-- =============================================================================
-- NTN-Sync : synchronisation par delta façon NUID (RFC-NTN, Livre II §26).
--
-- * ntn_journal : chaque changement du NOYAU d'un objet (post, profil) reçoit un
--   numéro de révision global croissant. La version d'un objet = la révision de
--   sa dernière entrée. Les compteurs (likes, vues…) ne sont PAS des changements
--   de noyau : ils voyagent à part, dans l'« état vivant », en quelques octets.
-- * op 'A' = NEURON_ANNOUNCE (créé / modifié), 'R' = NEURON_RETRACT (supprimé,
--   masqué, retiré) : un client qui a l'objet en cache doit l'oublier.
-- * ntn_media : variantes de diffusion (images par largeur, vidéos par hauteur)
--   et BlurHash, produites une seule fois puis servies depuis R2.
--
-- Script idempotent : réappliqué à chaque déploiement par infra/db/migrate.sh.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ntn_journal (
  rev bigserial PRIMARY KEY,
  genre text NOT NULL CHECK (genre IN ('post', 'profil')),
  nuid text NOT NULL,
  auteur text,
  op char(1) NOT NULL CHECK (op IN ('A', 'R')),
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ntn_journal_objet ON public.ntn_journal (genre, nuid, rev DESC);
CREATE INDEX IF NOT EXISTS idx_ntn_journal_auteur ON public.ntn_journal (auteur, rev);

CREATE TABLE IF NOT EXISTS public.ntn_media (
  source text NOT NULL,
  -- largeur (image, ex. 480) ou hauteur (vidéo, ex. 360) ; 0 = l'original (porte le BlurHash).
  taille integer NOT NULL CHECK (taille >= 0),
  url text,
  octets integer,
  blurhash text,
  cree_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source, taille)
);

-- Colonnes « vivantes » : leur changement n'est pas une nouvelle version du noyau.
CREATE OR REPLACE FUNCTION public.ntn_noyau(ligne jsonb) RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
  SELECT ligne - ARRAY[
    'likes_count', 'comments_count', 'shares_count', 'reposts_count', 'views_count',
    'followers_count', 'following_count', 'updated_at', 'last_seen_at', 'last_active_at',
    'password_hash', 'email_verified_at', 'restriction_until'
  ]
$$;

CREATE OR REPLACE FUNCTION public.ntn_journaliser_post() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  avant jsonb := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END;
  apres jsonb := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END;
  visible boolean;
BEGIN
  IF TG_OP = 'UPDATE' AND public.ntn_noyau(avant) = public.ntn_noyau(apres) THEN
    RETURN NEW;
  END IF;
  visible := apres IS NOT NULL
    AND (apres ->> 'deleted_at') IS NULL
    AND coalesce(apres ->> 'status', 'published') = 'published'
    AND coalesce(apres ->> 'moderation_status', 'approved') NOT IN ('rejected', 'removed', 'hidden')
    AND coalesce(apres ->> 'approval_status', 'approved') NOT IN ('pending', 'rejected');
  INSERT INTO public.ntn_journal (genre, nuid, auteur, op)
  VALUES ('post', coalesce(apres ->> 'id', avant ->> 'id'),
          coalesce(apres ->> 'author_id', avant ->> 'author_id'),
          CASE WHEN visible THEN 'A' ELSE 'R' END);
  RETURN coalesce(NEW, OLD);
END $$;

CREATE OR REPLACE FUNCTION public.ntn_journaliser_profil() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND public.ntn_noyau(to_jsonb(OLD)) = public.ntn_noyau(to_jsonb(NEW)) THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.ntn_journal (genre, nuid, auteur, op)
  VALUES ('profil', coalesce(NEW.id, OLD.id)::text, coalesce(NEW.id, OLD.id)::text,
          CASE WHEN TG_OP = 'DELETE' OR NEW.deleted_at IS NOT NULL THEN 'R' ELSE 'A' END);
  RETURN coalesce(NEW, OLD);
END $$;

DROP TRIGGER IF EXISTS ntn_journal_post ON public.social_posts;
CREATE TRIGGER ntn_journal_post AFTER INSERT OR UPDATE OR DELETE ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.ntn_journaliser_post();

DROP TRIGGER IF EXISTS ntn_journal_profil ON public.students;
CREATE TRIGGER ntn_journal_profil AFTER INSERT OR UPDATE OR DELETE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.ntn_journaliser_profil();

-- -----------------------------------------------------------------------------
-- Modération NTN : MinHash des textes (spam coordonné), pHash des images.
-- -----------------------------------------------------------------------------
ALTER TABLE public.ntn_media ADD COLUMN IF NOT EXISTS phash text;

CREATE TABLE IF NOT EXISTS public.ntn_textes (
  post_id text PRIMARY KEY,
  auteur text NOT NULL,
  bandes text[] NOT NULL,
  signature bigint[] NOT NULL,
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ntn_textes_bandes ON public.ntn_textes USING gin (bandes);
CREATE INDEX IF NOT EXISTS idx_ntn_textes_date ON public.ntn_textes (cree_le DESC);

-- Empreintes perceptuelles d'images interdites (ajoutées par la modération) : un envoi
-- à distance de Hamming ≤ 6 de l'une d'elles est refusé, même recadré ou recompressé.
CREATE TABLE IF NOT EXISTS public.ntn_empreintes_bannies (
  phash text PRIMARY KEY CHECK (phash ~ '^[0-9a-f]{16}$'),
  raison text NOT NULL,
  cree_le timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Messagerie hors ligne (CRDT « ensemble croissant ») : un message porte l'identifiant
-- choisi par le téléphone ; un renvoi après coupure ne crée jamais de doublon.
-- -----------------------------------------------------------------------------
ALTER TABLE public.direct_messages ADD COLUMN IF NOT EXISTS client_id text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_direct_messages_client
  ON public.direct_messages (conversation_id, client_id) WHERE client_id IS NOT NULL;
