import { supabase } from './src/config/supabase.js';

async function testNotifications() {
  console.log('🧪 Test du système de notifications\n');

  try {
    // 1. Récupérer une organisation de test
    const { data: orgs, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'active')
      .limit(1);

    if (orgError) throw orgError;

    if (!orgs || orgs.length === 0) {
      console.log('❌ Aucune organisation active trouvée');
      console.log('💡 Créez d\'abord une organisation et approuvez-la');
      return;
    }

    const org = orgs[0];
    console.log(`✅ Organisation trouvée: ${org.name} (${org.email})\n`);

    // 2. Créer une notification de test
    console.log('📝 Création d\'une notification de test...');
    const { data: notif, error: notifError } = await supabase
      .from('organization_notifications')
      .insert({
        organization_id: org.id,
        type: 'renewal_reminder',
        title: 'Test de notification',
        message: 'Ceci est une notification de test pour vérifier le système.',
        days_remaining: 3,
        read: false
      })
      .select()
      .single();

    if (notifError) throw notifError;

    console.log('✅ Notification créée avec succès!');
    console.log(`   ID: ${notif.id}`);
    console.log(`   Titre: ${notif.title}`);
    console.log(`   Message: ${notif.message}\n`);

    // 3. Récupérer toutes les notifications de l'organisation
    console.log('📋 Récupération des notifications...');
    const { data: allNotifs, error: getAllError } = await supabase
      .from('organization_notifications')
      .select('*')
      .eq('organization_id', org.id)
      .order('created_at', { ascending: false });

    if (getAllError) throw getAllError;

    console.log(`✅ ${allNotifs.length} notification(s) trouvée(s):`);
    allNotifs.forEach((n, index) => {
      console.log(`   ${index + 1}. ${n.title} - ${n.read ? 'Lu' : 'Non lu'} - ${new Date(n.created_at).toLocaleString('fr-FR')}`);
    });

    console.log('\n✅ Test terminé avec succès!');
    console.log('\n💡 Prochaines étapes:');
    console.log('   1. Démarrer le worker: node workers/notificationWorker.js');
    console.log('   2. Se connecter sur le frontend avec cette organisation');
    console.log('   3. Vérifier que la notification apparaît dans le popup');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error.message);
  }
}

testNotifications();
