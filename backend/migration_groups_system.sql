-- Migration pour le systÉ¨me de groupes Intra-Entreprise
-- ExÉ©cuter ce script dans Supabase SQL Editor

-- 1. Table des Groupes d'organisation
CREATE TABLE IF NOT EXISTS organization_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Table d'association É‰tudiants-Groupes (Many-to-Many)
CREATE TABLE IF NOT EXISTS student_groups (
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  group_id UUID REFERENCES organization_groups(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'active', -- active, pending, archived
  joined_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (student_id, group_id)
);

-- 3. Table des Notifications pour les É‰tudiants (Groupes etc.)
CREATE TABLE IF NOT EXISTS student_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  group_id UUID REFERENCES organization_groups(id) ON DELETE SET NULL,
  type TEXT NOT NULL, -- group_invitation, company_announcement, system
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. Index pour optimiser les jointures
CREATE INDEX IF NOT EXISTS idx_org_groups_org ON organization_groups(organization_id);
CREATE INDEX IF NOT EXISTS idx_student_groups_group ON student_groups(group_id);
CREATE INDEX IF NOT EXISTS idx_student_notifications_student ON student_notifications(student_id);
CREATE INDEX IF NOT EXISTS idx_student_notifications_read ON student_notifications(read);

-- 5. Fonction pour notifier tous les É©tudiants d'une organisation lors de la crÉ©ation d'un groupe
CREATE OR REPLACE FUNCTION notify_students_new_group()
RETURNS TRIGGER AS $$
BEGIN
  -- InsÉ©rer une notification pour chaque É©tudiant appartenant É  l'organisation du nouveau groupe
  INSERT INTO student_notifications (student_id, organization_id, group_id, type, title, message)
  SELECT 
    s.id, 
    NEW.organization_id, 
    NEW.id, 
    'group_invitation', 
    'Nouveau groupe disponible : ' || NEW.name,
    'L''entreprise a crÉ©É© un nouveau groupe. Souhaitez-vous le rejoindre ?'
  FROM students s
  WHERE s.organization_id = NEW.organization_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Trigger pour notifier lors de l'insertion d'un groupe
DROP TRIGGER IF EXISTS trigger_notify_students_new_group ON organization_groups;
CREATE TRIGGER trigger_notify_students_new_group
AFTER INSERT ON organization_groups
FOR EACH ROW
EXECUTE FUNCTION notify_students_new_group();

-- 7. Commentaires
COMMENT ON TABLE organization_groups IS 'Groupes crÉ©É©s par une entreprise pour organiser ses É©tudiants';
COMMENT ON TABLE student_groups IS 'Appartenance des É©tudiants aux diffÉ©rents groupes de leur entreprise';
COMMENT ON TABLE student_notifications IS 'Centre de notifications pour les É©tudiants (invitations groupes, etc.)';

-- 8. Table des Publications/Partage de groupe
CREATE TABLE IF NOT EXISTS group_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES organization_groups(id) ON DELETE CASCADE NOT NULL,
  author_id UUID NOT NULL, -- Peut Éªtre un student_id
  author_type TEXT NOT NULL, -- 'student' ou 'organization'
  content TEXT, -- Peut Éªtre vide si c'est juste un fichier
  post_type TEXT DEFAULT 'text', -- 'text', 'image', 'document', 'course_share'
  resource_url TEXT, -- URL de l'image/doc ou ID du cours
  resource_meta JSONB, -- MÉ©tadonnÉ©es (titre fichier, nom cours, etc.)
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index pour le flux de groupe
CREATE INDEX IF NOT EXISTS idx_group_posts_group ON group_posts(group_id);
CREATE INDEX IF NOT EXISTS idx_group_posts_created ON group_posts(created_at DESC);

-- 9. Table des Cours assignÉ©s au Groupe
CREATE TABLE IF NOT EXISTS group_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES organization_groups(id) ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
  assigned_by UUID NOT NULL, -- Qui a assignÉ©
  assigner_type TEXT DEFAULT 'organization', -- 'organization' ou 'super_admin'
  assigned_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(group_id, course_id)
);
