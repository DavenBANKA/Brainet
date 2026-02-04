-- Migration pour le systÉ¨me B2B Brainet
-- ExÉ©cuter ce script dans Supabase SQL Editor

-- 1. Table des Super Admins (CrÉ©ateurs)
CREATE TABLE IF NOT EXISTS super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Table des Organisations (Entreprises)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  siret TEXT,
  access_code TEXT UNIQUE NOT NULL, -- Code de 12 caractÉ¨res
  status TEXT DEFAULT 'pending', -- pending, active, suspended, rejected
  created_at TIMESTAMP DEFAULT NOW(),
  approved_at TIMESTAMP,
  approved_by UUID REFERENCES super_admins(id),
  last_payment_date TIMESTAMP,
  subscription_status TEXT DEFAULT 'unpaid' -- unpaid, active, overdue, cancelled
);

-- 3. Table des Notifications pour le Super Admin
CREATE TABLE IF NOT EXISTS admin_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- pending_approval, payment_received, payment_failed
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. Modifier la table students pour ajouter organization_id
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS registered_with_code TEXT;

-- 5. Table des paiements (historique)
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  currency TEXT DEFAULT 'EUR',
  status TEXT NOT NULL, -- pending, completed, failed, refunded
  payment_method TEXT, -- stripe, bank_transfer, etc.
  stripe_payment_id TEXT,
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 6. Index pour amÉ©liorer les performances
CREATE INDEX IF NOT EXISTS idx_organizations_status ON organizations(status);
CREATE INDEX IF NOT EXISTS idx_organizations_access_code ON organizations(access_code);
CREATE INDEX IF NOT EXISTS idx_students_organization ON students(organization_id);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_read ON admin_notifications(read);
CREATE INDEX IF NOT EXISTS idx_payments_organization ON payments(organization_id);

-- 7. Fonction pour gÉ©nÉ©rer un code d'accÉ¨s unique de 12 caractÉ¨res
CREATE OR REPLACE FUNCTION generate_access_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Sans O, 0, I, 1 pour É©viter confusion
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..12 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    -- Ajouter un tiret tous les 4 caractÉ¨res (sauf É  la fin)
    IF i % 4 = 0 AND i < 12 THEN
      result := result || '-';
    END IF;
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 8. Trigger pour gÉ©nÉ©rer automatiquement un code d'accÉ¨s lors de la crÉ©ation d'une organisation
CREATE OR REPLACE FUNCTION set_access_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.access_code IS NULL OR NEW.access_code = '' THEN
    NEW.access_code := generate_access_code();
    -- VÉ©rifier l'unicitÉ© (trÉ¨s rare collision mais on vÉ©rifie quand mÉªme)
    WHILE EXISTS (SELECT 1 FROM organizations WHERE access_code = NEW.access_code) LOOP
      NEW.access_code := generate_access_code();
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_access_code
BEFORE INSERT ON organizations
FOR EACH ROW
EXECUTE FUNCTION set_access_code();

-- 9. CrÉ©er le premier super admin (TOI)
-- IMPORTANT : Change l'email et le mot de passe !
-- Le mot de passe 'admin123' sera hashÉ© dans le code, ceci est juste un exemple
INSERT INTO super_admins (email, password_hash, name)
VALUES (
  'admin@Brainet.com',
  '$2b$10$placeholder', -- Ce sera remplacÉ© par le vrai hash dans le code
  'Super Admin'
) ON CONFLICT (email) DO NOTHING;

-- 10. Vue pour les statistiques du super admin
CREATE OR REPLACE VIEW admin_dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM organizations WHERE status = 'active') as active_organizations,
  (SELECT COUNT(*) FROM organizations WHERE status = 'pending') as pending_organizations,
  (SELECT COUNT(*) FROM organizations WHERE status = 'suspended') as suspended_organizations,
  (SELECT COUNT(*) FROM students WHERE organization_id IS NOT NULL) as total_students,
  (SELECT COUNT(*) FROM payments WHERE status = 'completed' AND DATE_TRUNC('month', paid_at) = DATE_TRUNC('month', NOW())) as payments_this_month,
  (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'completed' AND DATE_TRUNC('month', paid_at) = DATE_TRUNC('month', NOW())) as revenue_this_month,
  (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'completed') as total_revenue;

-- 11. Vue pour les statistiques d'une organisation
CREATE OR REPLACE VIEW organization_stats AS
SELECT
  o.id as organization_id,
  o.name as organization_name,
  COUNT(DISTINCT s.id) as total_students,
  COUNT(DISTINCT CASE WHEN e.status = 'active' THEN s.id END) as active_students,
  COUNT(DISTINCT e.id) as total_enrollments,
  COUNT(DISTINCT c.id) as certificates_issued,
  COALESCE(AVG(e.current_day), 0) as avg_progress
FROM organizations o
LEFT JOIN students s ON s.organization_id = o.id
LEFT JOIN enrollments e ON e.student_id = s.id
LEFT JOIN certificates c ON c.enrollment_id = e.id
GROUP BY o.id, o.name;

-- 12. Fonction pour crÉ©er une notification admin automatiquement
CREATE OR REPLACE FUNCTION create_admin_notification()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'pending' AND (OLD IS NULL OR OLD.status != 'pending') THEN
    INSERT INTO admin_notifications (organization_id, type, title, message)
    VALUES (
      NEW.id,
      'pending_approval',
      'Nouvelle demande d''inscription',
      'L''entreprise ' || NEW.name || ' a demandÉ© É  rejoindre Brainet.'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_admin_notification
AFTER INSERT OR UPDATE ON organizations
FOR EACH ROW
EXECUTE FUNCTION create_admin_notification();

-- 13. Commentaires pour documentation
COMMENT ON TABLE organizations IS 'Table des entreprises clientes (B2B)';
COMMENT ON TABLE super_admins IS 'Table des super administrateurs (crÉ©ateurs de la plateforme)';
COMMENT ON TABLE admin_notifications IS 'Notifications pour le super admin';
COMMENT ON TABLE payments IS 'Historique des paiements des entreprises';
COMMENT ON COLUMN organizations.access_code IS 'Code unique de 12 caractÉ¨res pour inscription des É©tudiants';
COMMENT ON COLUMN organizations.status IS 'pending: en attente, active: approuvÉ©, suspended: suspendu, rejected: rejetÉ©';
COMMENT ON COLUMN students.organization_id IS 'Lien vers l''entreprise É  laquelle appartient l''É©tudiant';
COMMENT ON COLUMN students.registered_with_code IS 'Code d''accÉ¨s utilisÉ© lors de l''inscription';

-- Fin de la migration

