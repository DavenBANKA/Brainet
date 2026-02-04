-- Ajout support Avatars et AmÉ©lioration MÉ©dias

-- 1. Ajouter la colonne avatar_url aux É©tudiants et entreprises
ALTER TABLE students ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 2. CrÉ©ation (logique) du bucket de stockage 'uploads' via policies si nÉ©cessaire
-- Note: Dans Supabase, la crÉ©ation de buckets se fait souvent via l'UI ou l'API Storage
-- Ce script prÉ©pare juste les tables.

-- 3. Mise É  jour de la vue ou des requÉªtes pour inclure l'avatar
-- (Les requÉªtes existantes select * feront l'affaire)
