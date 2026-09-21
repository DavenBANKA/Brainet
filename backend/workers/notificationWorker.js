import { supabase } from '../src/config/supabase.js';

// Fonction pour gé©né©rer les notifications de renouvellement
async function generateRenewalNotifications() {
  try {
    console.log('ðŸ”” Gé©né©ration des notifications de renouvellement...');

    // Ré©cupé©rer toutes les organisations actives
    const { data: organizations, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'active');

    if (orgError) {
      console.error('Erreur lors de la ré©cupé©ration des organisations:', orgError);
      return;
    }

    const now = new Date();
    const currentDay = now.getDate();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = lastDayOfMonth - currentDay;

    console.log(`ðŸ“… Jour actuel: ${currentDay}, Dernier jour du mois: ${lastDayOfMonth}, Jours restants: ${daysLeft}`);

    // Gé©né©rer des notifications si on est é  4, 3, 2, 1 ou 0 jours de la fin du mois
    if ([4, 3, 2, 1, 0].includes(daysLeft)) {
      for (const org of organizations) {
        // Vé©rifier si une notification n'a pas dé©jé  é©té© cré©é©e aujourd'hui pour cette organisation
        const { data: existingNotif, error: checkError } = await supabase
          .from('organization_notifications')
          .select('id')
          .eq('organization_id', org.id)
          .gte('created_at', new Date(now.setHours(0, 0, 0, 0)).toISOString())
          .eq('days_remaining', daysLeft)
          .single();

        if (checkError && checkError.code !== 'PGRST116') {
          console.error('Erreur lors de la vé©rification:', checkError);
          continue;
        }

        if (existingNotif) {
          console.log(`­ï¸  Notification dé©jé  cré©é©e aujourd'hui pour ${org.name}`);
          continue;
        }

        // Cré©er le message selon les jours restants
        let title, message;
        if (daysLeft === 0) {
          title = 'Renouvellement requis aujourd\'hui';
          message = 'Votre abonnement expire aujourd\'hui. Veuillez renouveler immé©diatement pour continuer é  utiliser nos services.';
        } else if (daysLeft === 1) {
          title = 'Renouvellement requis demain';
          message = 'Votre abonnement expire dans 1 jour. Pensez é  renouveler pour é©viter toute interruption de service.';
        } else {
          title = 'Rappel de renouvellement';
          message = `Votre abonnement expire dans ${daysLeft} jours. Pensez é  renouveler votre abonnement.`;
        }

        // Insé©rer la notification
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
          console.error(`Erreur lors de la cré©ation de la notification pour ${org.name}:`, insertError);
        } else {
          console.log(`… Notification cré©é©e pour ${org.name} (${daysLeft} jours restants)`);
        }
      }
    } else {
      console.log(`„¹ï¸  Pas de notifications é  gé©né©rer aujourd'hui (${daysLeft} jours restants)`);
    }

    console.log('… Gé©né©ration des notifications terminé©e');
  } catch (error) {
    console.error(' Erreur lors de la gé©né©ration des notifications:', error);
  }
}

// Exé©cuter la fonction immé©diatement
generateRenewalNotifications();

// Exé©cuter toutes les heures
setInterval(generateRenewalNotifications, 60 * 60 * 1000);

console.log(' Worker de notifications dé©marré© - Vé©rification toutes les heures');
