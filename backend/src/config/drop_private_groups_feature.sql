-- Retrait des groupes privés « à code / lien » (API /join-group, invite_code, group_invite_links).
-- À exécuter dans le SQL Editor Supabase après déploiement du backend sans ces routes.

-- 1) Jetons de liens d’invitation
DROP TABLE IF EXISTS group_invite_links CASCADE;

-- 2) Index et colonne code invitation sur organization_groups
DROP INDEX IF EXISTS idx_organization_groups_invite_code;
ALTER TABLE organization_groups DROP COLUMN IF EXISTS invite_code;

-- 3) (Optionnel) Supprimer les groupes « salon » sans rattachement entreprise (anciens flux à code uniquement).
-- Décommentez si vous n’avez plus besoin de ces lignes.
-- DELETE FROM student_groups WHERE group_id IN (
--   SELECT id FROM organization_groups WHERE type = 'private' AND organization_id IS NULL
-- );
-- DELETE FROM organization_groups WHERE type = 'private' AND organization_id IS NULL;
