-- Brainet : schéma et fonctions du réseau social.

CREATE TABLE IF NOT EXISTS organization_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_groups (
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  group_id UUID REFERENCES organization_groups(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'active',
  joined_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (student_id, group_id)
);

CREATE TABLE IF NOT EXISTS student_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  group_id UUID REFERENCES organization_groups(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_org_groups_org ON organization_groups(organization_id);

CREATE INDEX IF NOT EXISTS idx_student_groups_group ON student_groups(group_id);

CREATE INDEX IF NOT EXISTS idx_student_notifications_student ON student_notifications(student_id);

CREATE INDEX IF NOT EXISTS idx_student_notifications_read ON student_notifications(read);

CREATE OR REPLACE FUNCTION notify_students_new_group()
RETURNS TRIGGER AS $$
BEGIN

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

DROP TRIGGER IF EXISTS trigger_notify_students_new_group ON organization_groups;

CREATE TRIGGER trigger_notify_students_new_group
AFTER INSERT ON organization_groups
FOR EACH ROW
EXECUTE FUNCTION notify_students_new_group();

COMMENT ON TABLE organization_groups IS 'Groupes crÉ©É©s par une entreprise pour organiser ses É©tudiants';

COMMENT ON TABLE student_groups IS 'Appartenance des É©tudiants aux diffÉ©rents groupes de leur entreprise';

COMMENT ON TABLE student_notifications IS 'Centre de notifications pour les É©tudiants (invitations groupes, etc.)';

CREATE TABLE IF NOT EXISTS group_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES organization_groups(id) ON DELETE CASCADE NOT NULL,
  author_id UUID NOT NULL,
  author_type TEXT NOT NULL,
  content TEXT,
  post_type TEXT DEFAULT 'text',
  resource_url TEXT,
  resource_meta JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_group_posts_group ON group_posts(group_id);

CREATE INDEX IF NOT EXISTS idx_group_posts_created ON group_posts(created_at DESC);
