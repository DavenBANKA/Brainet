-- Migration pour les notifications de renouvellement des organisations
-- ExÉ©cuter ce script dans Supabase SQL Editor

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

-- 2. Index pour amÉ©liorer les performances
CREATE INDEX IF NOT EXISTS idx_org_notifications_org ON organization_notifications(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_notifications_read ON organization_notifications(read);
CREATE INDEX IF NOT EXISTS idx_org_notifications_created ON organization_notifications(created_at);

-- 3. Ajouter un champ pour suivre la derniÉ¨re date de gÉ©nÉ©ration de notification
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS last_notification_date DATE,
ADD COLUMN IF NOT EXISTS next_payment_due DATE;

-- 4. Fonction pour gÉ©nÉ©rer les notifications de renouvellement automatiquement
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
    -- Calculer les jours restants jusqu'É  la fin du mois
    days_left := EXTRACT(DAY FROM (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day' - CURRENT_DATE));
    
    -- GÉ©nÉ©rer une notification si on est É  4, 3, 2, 1 ou 0 jours de la fin du mois
    IF days_left IN (4, 3, 2, 1, 0) THEN
      -- VÉ©rifier si une notification n'a pas dÉ©jÉ  É©tÉ© crÉ©É©e aujourd'hui
      IF NOT EXISTS (
        SELECT 1 FROM organization_notifications 
        WHERE organization_id = org.id 
        AND DATE(created_at) = CURRENT_DATE
        AND days_remaining = days_left
      ) THEN
        -- CrÉ©er le message selon les jours restants
        IF days_left = 0 THEN
          notification_title := 'Renouvellement requis aujourd''hui';
          notification_message := 'Votre abonnement expire aujourd''hui. Veuillez renouveler immÉ©diatement pour continuer É  utiliser nos services.';
        ELSIF days_left = 1 THEN
          notification_title := 'Renouvellement requis demain';
          notification_message := 'Votre abonnement expire dans 1 jour. Pensez É  renouveler pour É©viter toute interruption de service.';
        ELSE
          notification_title := 'Rappel de renouvellement';
          notification_message := 'Votre abonnement expire dans ' || days_left || ' jours. Pensez É  renouveler votre abonnement.';
        END IF;
        
        -- InsÉ©rer la notification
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
COMMENT ON FUNCTION generate_renewal_notifications() IS 'GÉ©nÉ¨re automatiquement les notifications de renouvellement pour les organisations actives';

-- Fin de la migration
