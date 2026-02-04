import { supabase } from '../src/config/supabase.js';

// Fonction pour gÉ©nÉ©rer les notifications de renouvellement
async function generateRenewalNotifications() {
  try {
    console.log('ðŸ”” GÉ©nÉ©ration des notifications de renouvellement...');

    // RÉ©cupÉ©rer toutes les organisations actives
    const { data: organizations, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'active');

    if (orgError) {
      console.error('Erreur lors de la rÉ©cupÉ©ration des organisations:', orgError);
      return;
    }

    const now = new Date();
    const currentDay = now.getDate();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = lastDayOfMonth - currentDay;

    console.log(`ðŸ“… Jour actuel: ${currentDay}, Dernier jour du mois: ${lastDayOfMonth}, Jours restants: ${daysLeft}`);

    // GÉ©nÉ©rer des notifications si on est É  4, 3, 2, 1 ou 0 jours de la fin du mois
    if ([4, 3, 2, 1, 0].includes(daysLeft)) {
      for (const org of organizations) {
        // VÉ©rifier si une notification n'a pas dÉ©jÉ  É©tÉ© crÉ©É©e aujourd'hui pour cette organisation
        const { data: existingNotif, error: checkError } = await supabase
          .from('organization_notifications')
          .select('id')
          .eq('organization_id', org.id)
          .gte('created_at', new Date(now.setHours(0, 0, 0, 0)).toISOString())
          .eq('days_remaining', daysLeft)
          .single();

        if (checkError && checkError.code !== 'PGRST116') {
          console.error('Erreur lors de la vÉ©rification:', checkError);
          continue;
        }

        if (existingNotif) {
          console.log(`­ï¸  Notification dÉ©jÉ  crÉ©É©e aujourd'hui pour ${org.name}`);
          continue;
        }

        // CrÉ©er le message selon les jours restants
        let title, message;
        if (daysLeft === 0) {
          title = 'Renouvellement requis aujourd\'hui';
          message = 'Votre abonnement expire aujourd\'hui. Veuillez renouveler immÉ©diatement pour continuer É  utiliser nos services.';
        } else if (daysLeft === 1) {
          title = 'Renouvellement requis demain';
          message = 'Votre abonnement expire dans 1 jour. Pensez É  renouveler pour É©viter toute interruption de service.';
        } else {
          title = 'Rappel de renouvellement';
          message = `Votre abonnement expire dans ${daysLeft} jours. Pensez É  renouveler votre abonnement.`;
        }

        // InsÉ©rer la notification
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
          console.error(`Erreur lors de la crÉ©ation de la notification pour ${org.name}:`, insertError);
        } else {
          console.log(`œ… Notification crÉ©É©e pour ${org.name} (${daysLeft} jours restants)`);
        }
      }
    } else {
      console.log(`„¹ï¸  Pas de notifications É  gÉ©nÉ©rer aujourd'hui (${daysLeft} jours restants)`);
    }

    console.log('œ… GÉ©nÉ©ration des notifications terminÉ©e');
  } catch (error) {
    console.error('Œ Erreur lors de la gÉ©nÉ©ration des notifications:', error);
  }
}

// ExÉ©cuter la fonction immÉ©diatement
generateRenewalNotifications();

// ExÉ©cuter toutes les heures
setInterval(generateRenewalNotifications, 60 * 60 * 1000);

console.log('ðŸš€ Worker de notifications dÉ©marrÉ© - VÉ©rification toutes les heures');
