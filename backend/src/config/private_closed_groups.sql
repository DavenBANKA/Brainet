-- Groupes privés sociaux (type = 'closed')
-- Non listés dans /students/groups/public, non visibles en recherche globale.
-- Adhésion : uniquement par l’administrateur (created_by = students.id), via l’API POST .../members.
-- Aucune migration structurelle obligatoire si organization_groups.type est déjà TEXT (voir migration_public_communities.sql).

COMMENT ON COLUMN organization_groups.type IS
  'public: communauté ouverte ; private: cercle intra-organisation ; closed: groupe privé, membres invités par le créateur uniquement';
