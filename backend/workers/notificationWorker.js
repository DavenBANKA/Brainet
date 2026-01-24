import { supabase } from '../src/config/supabase.js';

// Fonction pour générer les notifications de renouvellement
async function generateRenewalNotifications() {
  try {
    console.log('🔔 Génération des notifications de renouvellement...');

    // Récupérer toutes les organisations actives
    const { data: organizations, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'active');

    if (orgError) {
      console.error('Erreur lors de la récupération des organisations:', orgError);
      return;
    }

    const now = new Date();
    const currentDay = now.getDate();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = lastDayOfMonth - currentDay;

    console.log(`📅 Jour actuel: ${currentDay}, Dernier jour du mois: ${lastDayOfMonth}, Jours restants: ${daysLeft}`);

    // Générer des notifications si on est à 4, 3, 2, 1 ou 0 jours de la fin du mois
    if ([4, 3, 2, 1, 0].includes(daysLeft)) {
      for (const org of organizations) {
        // Vérifier si une notification n'a pas déjà été créée aujourd'hui pour cette organisation
        const { data: existingNotif, error: checkError } = await supabase
          .from('organization_notifications')
          .select('id')
          .eq('organization_id', org.id)
          .gte('created_at', new Date(now.setHours(0, 0, 0, 0)).toISOString())
          .eq('days_remaining', daysLeft)
          .single();

        if (checkError && checkError.code !== 'PGRST116') {
          console.error('Erreur lors de la vérification:', checkError);
          continue;
        }

        if (existingNotif) {
          console.log(`⏭️  Notification déjà créée aujourd'hui pour ${org.name}`);
          continue;
        }

        // Créer le message selon les jours restants
        let title, message;
        if (daysLeft === 0) {
          title = 'Renouvellement requis aujourd\'hui';
          message = 'Votre abonnement expire aujourd\'hui. Veuillez renouveler immédiatement pour continuer à utiliser nos services.';
        } else if (daysLeft === 1) {
          title = 'Renouvellement requis demain';
          message = 'Votre abonnement expire dans 1 jour. Pensez à renouveler pour éviter toute interruption de service.';
        } else {
          title = 'Rappel de renouvellement';
          message = `Votre abonnement expire dans ${daysLeft} jours. Pensez à renouveler votre abonnement.`;
        }

        // Insérer la notification
        const { error: insertError } = await supabase
          .from('organization_notifications')
          .insert({
            organization_id: org.id,
            type: 'renewal_reminder',
            title,
            message,
            days_remaining: daysLeft,
            read: false
          });

        if (insertError) {
          console.error(`Erreur lors de la création de la notification pour ${org.name}:`, insertError);
        } else {
          console.log(`✅ Notification créée pour ${org.name} (${daysLeft} jours restants)`);
        }
      }
    } else {
      console.log(`ℹ️  Pas de notifications à générer aujourd'hui (${daysLeft} jours restants)`);
    }

    console.log('✅ Génération des notifications terminée');
  } catch (error) {
    console.error('❌ Erreur lors de la génération des notifications:', error);
  }
}

// Exécuter la fonction immédiatement
generateRenewalNotifications();

// Exécuter toutes les heures
setInterval(generateRenewalNotifications, 60 * 60 * 1000);

console.log('🚀 Worker de notifications démarré - Vérification toutes les heures');
