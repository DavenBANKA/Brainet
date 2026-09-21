-- Salons privés sans entreprise : organization_groups.organization_id doit pouvoir être NULL.
-- À exécuter dans Supabase → SQL Editor (projet lié à SUPABASE_URL du backend).

-- 1. Autoriser NULL
ALTER TABLE organization_groups
  ALTER COLUMN organization_id DROP NOT NULL;

-- 2. Supprimer toute DEFAULT sur organization_id (chaîne vide, texte, etc.) — sinon INSERT sans
--    valeur explicite tente d’appliquer cette DEFAULT et provoque 42804 (uuid vs varchar).
ALTER TABLE organization_groups
  ALTER COLUMN organization_id DROP DEFAULT;

-- Vérification (optionnel) : is_nullable doit être YES
-- SELECT column_name, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'organization_groups' AND column_name = 'organization_id';
