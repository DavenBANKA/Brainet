-- Migration pour les notifications de renouvellement des organisations
-- Exécuter ce script dans Supabase SQL Editor

-- 1. Table des notifications pour les organisations
CREATE TABLE IF NOT EXISTS organization_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- renewal_reminder, payment_due, payment_overdue
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  days_remaining INTEGER, -- Nombre de jours avant la fin du mois
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_org_notifications_org ON organization_notifications(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_notifications_read ON organization_notifications(read);
CREATE INDEX IF NOT EXISTS idx_org_notifications_created ON organization_notifications(created_at);

-- 3. Ajouter un champ pour suivre la dernière date de génération de notification
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS last_notification_date DATE,
ADD COLUMN IF NOT EXISTS next_payment_due DATE;

-- 4. Fonction pour générer les notifications de renouvellement automatiquement
CREATE OR REPLACE FUNCTION generate_renewal_notifications()
RETURNS void AS $$
DECLARE
  org RECORD;
  days_left INTEGER;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Pour chaque organisation active
  FOR org IN SELECT * FROM organizations WHERE status = 'active' LOOP
    -- Calculer les jours restants jusqu'à la fin du mois
    days_left := EXTRACT(DAY FROM (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day' - CURRENT_DATE));
    
    -- Générer une notification si on est à 4, 3, 2, 1 ou 0 jours de la fin du mois
    IF days_left IN (4, 3, 2, 1, 0) THEN
      -- Vérifier si une notification n'a pas déjà été créée aujourd'hui
      IF NOT EXISTS (
        SELECT 1 FROM organization_notifications 
        WHERE organization_id = org.id 
        AND DATE(created_at) = CURRENT_DATE
        AND days_remaining = days_left
      ) THEN
        -- Créer le message selon les jours restants
        IF days_left = 0 THEN
          notification_title := 'Renouvellement requis aujourd''hui';
          notification_message := 'Votre abonnement expire aujourd''hui. Veuillez renouveler immédiatement pour continuer à utiliser nos services.';
        ELSIF days_left = 1 THEN
          notification_title := 'Renouvellement requis demain';
          notification_message := 'Votre abonnement expire dans 1 jour. Pensez à renouveler pour éviter toute interruption de service.';
        ELSE
          notification_title := 'Rappel de renouvellement';
          notification_message := 'Votre abonnement expire dans ' || days_left || ' jours. Pensez à renouveler votre abonnement.';
        END IF;
        
        -- Insérer la notification
        INSERT INTO organization_notifications (
          organization_id,
          type,
          title,
          message,
          days_remaining,
          read
        ) VALUES (
          org.id,
          'renewal_reminder',
          notification_title,
          notification_message,
          days_left,
          FALSE
        );
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 5. Commentaires pour documentation
COMMENT ON TABLE organization_notifications IS 'Notifications pour les organisations (rappels de renouvellement, etc.)';
COMMENT ON COLUMN organization_notifications.days_remaining IS 'Nombre de jours restants avant la fin du mois';
COMMENT ON FUNCTION generate_renewal_notifications() IS 'Génère automatiquement les notifications de renouvellement pour les organisations actives';

-- Fin de la migration
