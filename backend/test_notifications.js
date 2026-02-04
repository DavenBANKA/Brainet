import { supabase } from './src/config/supabase.js';

async function testNotifications() {
  console.log('ðŸ§ª Test du systÉ¨me de notifications\n');

  try {
    // 1. RÉ©cupÉ©rer une organisation de test
    const { data: orgs, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'active')
      .limit(1);

    if (orgError) throw orgError;

    if (!orgs || orgs.length === 0) {
      console.log('Œ Aucune organisation active trouvÉ©e');
      console.log('ðŸ’¡ CrÉ©ez d\'abord une organisation et approuvez-la');
      return;
    }

    const org = orgs[0];
    console.log(`œ… Organisation trouvÉ©e: ${org.name} (${org.email})\n`);

    // 2. CrÉ©er une notification de test
    console.log('ðŸ“ CrÉ©ation d\'une notification de test...');
    const { data: notif, error: notifError } = await supabase
      .from('organization_notifications')
      .insert({
        organization_id: org.id,
        type: 'renewal_reminder',
        title: 'Test de notification',
        message: 'Ceci est une notification de test pour vÉ©rifier le systÉ¨me.',
        days_remaining: 3,
        read: false
      })
      .select()
      .single();

    if (notifError) throw notifError;

    console.log('œ… Notification crÉ©É©e avec succÉ¨s!');
    console.log(`   ID: ${notif.id}`);
    console.log(`   Titre: ${notif.title}`);
    console.log(`   Message: ${notif.message}\n`);

    // 3. RÉ©cupÉ©rer toutes les notifications de l'organisation
    console.log('ðŸ“‹ RÉ©cupÉ©ration des notifications...');
    const { data: allNotifs, error: getAllError } = await supabase
      .from('organization_notifications')
      .select('*')
      .eq('organization_id', org.id)
      .order('created_at', { ascending: false });

    if (getAllError) throw getAllError;

    console.log(`œ… ${allNotifs.length} notification(s) trouvÉ©e(s):`);
    allNotifs.forEach((n, index) => {
      console.log(`   ${index + 1}. ${n.title} - ${n.read ? 'Lu' : 'Non lu'} - ${new Date(n.created_at).toLocaleString('fr-FR')}`);
    });

    console.log('\nœ… Test terminÉ© avec succÉ¨s!');
    console.log('\nðŸ’¡ Prochaines É©tapes:');
    console.log('   1. DÉ©marrer le worker: node workers/notificationWorker.js');
    console.log('   2. Se connecter sur le frontend avec cette organisation');
    console.log('   3. VÉ©rifier que la notification apparaÉ®t dans le popup');

  } catch (error) {
    console.error('Œ Erreur lors du test:', error.message);
  }
}

testNotifications();
