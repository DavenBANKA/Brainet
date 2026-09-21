-- Alignement final_exams avec les communautés (organization_id = Brainet Academy).
-- À exécuter sur Supabase si la table a (ou aura) une colonne organization_id UUID.
-- Référence : même UUID que createCommunity / backend/src/config/brainetOrg.js

ALTER TABLE final_exams
  ADD COLUMN IF NOT EXISTS organization_id UUID;

UPDATE final_exams
SET organization_id = 'a86c13d9-2afd-4eb4-a8de-df7642878234'::uuid
WHERE organization_id IS NULL;

-- Valeur par défaut typée côté PostgreSQL (évite 42804 si le client envoie une chaîne mal typée).
ALTER TABLE final_exams
  ALTER COLUMN organization_id SET DEFAULT 'a86c13d9-2afd-4eb4-a8de-df7642878234'::uuid;
