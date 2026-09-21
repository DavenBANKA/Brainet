-- Migration pour les communautÉ©s publiques
-- Permet É  tout le monde de crÉ©er et rejoindre des groupes ouverts

-- 1. Modifier la table organization_groups pour la rendre plus flexible
ALTER TABLE organization_groups 
ALTER COLUMN organization_id DROP NOT NULL;

-- 2. Ajouter les colonnes type et created_by
ALTER TABLE organization_groups
ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'public', -- 'public' ou 'private' (B2B)
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES students(id) ON DELETE SET NULL;

-- 3. Ajouter une contrainte de cohÉ©rence
-- Un groupe B2B (private) DOIT avoir une organization_id
-- Un groupe public peut en avoir une ou pas (si crÉ©É© par un admin)
-- COMMENT: En pratique on laisse flexible pour l'instant.

-- 4. Index pour les recherches
CREATE INDEX IF NOT EXISTS idx_groups_type ON organization_groups(type);

-- 5. Commentaires
COMMENT ON COLUMN organization_groups.type IS 'public: tout le monde peut rejoindre, private: nÉ©cessite code entreprise';
COMMENT ON COLUMN organization_groups.created_by IS 'L''É©tudiant qui a crÉ©É© la communautÉ© publique';
