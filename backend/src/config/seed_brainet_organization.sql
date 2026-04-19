-- À exécuter une fois sur Supabase : ligne « Brainet Academy » pour les FK organization_groups.organization_id.
-- Mot de passe factice (ne pas utiliser pour la connexion) : hash bcrypt de « BrainetSeed-NoLogin ».

INSERT INTO organizations (
  id,
  name,
  email,
  password_hash,
  access_code,
  status,
  subscription_status
)
VALUES (
  'a86c13d9-2afd-4eb4-a8de-df7642878234',
  'Brainet Academy',
  'brainet.academy.system@noreply.brainet',
  '$2b$10$LzRu6eJlk6h1.vtyASBx7uqtDppAhUmVgR7t46t66/WatO1lpbFM2',
  'BRN-ACAD-SYS',
  'active',
  'unpaid'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = COALESCE(NULLIF(TRIM(organizations.email), ''), EXCLUDED.email),
  password_hash = COALESCE(organizations.password_hash, EXCLUDED.password_hash),
  access_code = COALESCE(organizations.access_code, EXCLUDED.access_code),
  status = CASE
    WHEN organizations.status IN ('rejected', 'suspended') THEN organizations.status
    ELSE COALESCE(organizations.status, EXCLUDED.status)
  END;
