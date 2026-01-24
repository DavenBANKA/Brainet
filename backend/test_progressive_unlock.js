// Script de test pour vérifier le déblocage progressif des modules
import { supabase } from './src/config/supabase.js';

async function testProgressiveUnlock() {
  console.log('🧪 Test du déblocage progressif des modules\n');

  try {
    // 1. Récupérer une inscription active
    const { data: enrollments, error: enrollError } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('status', 'active')
      .limit(1);

    if (enrollError) throw enrollError;

    if (!enrollments || enrollments.length === 0) {
      console.log('❌ Aucune inscription active trouvée');
      console.log('💡 Créez d\'abord un compte et inscrivez-vous à un cours');
      return;
    }

    const enrollment = enrollments[0];
    console.log(`📚 Inscription trouvée:`);
    console.log(`   - ID: ${enrollment.id}`);
    console.log(`   - Cours: ${enrollment.courses.title}`);
    console.log(`   - Date d'inscription: ${enrollment.created_at}`);
    console.log(`   - Jour actuel (DB): ${enrollment.current_day}`);

    // 2. Calculer le jour actuel basé sur la date d'inscription
    const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
    const today = new Date();
    const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24)) + 1;
    const actualCurrentDay = Math.min(daysSinceEnrollment, 30);

    console.log(`\n📅 Calcul de progression:`);
    console.log(`   - Date d'inscription: ${enrollmentDate.toLocaleDateString()}`);
    console.log(`   - Aujourd'hui: ${today.toLocaleDateString()}`);
    console.log(`   - Jours écoulés: ${daysSinceEnrollment - 1}`);
    console.log(`   - Jour actuel calculé: ${actualCurrentDay}`);

    // 3. Mettre à jour si nécessaire
    if (actualCurrentDay !== enrollment.current_day) {
      console.log(`\n🔄 Mise à jour nécessaire: ${enrollment.current_day} → ${actualCurrentDay}`);
      
      const { data: updated, error: updateError } = await supabase
        .from('enrollments')
        .update({ current_day: actualCurrentDay })
        .eq('id', enrollment.id)
        .select()
        .single();

      if (updateError) throw updateError;

      console.log(`✅ Progression mise à jour avec succès`);
      console.log(`   - Nouveau current_day: ${updated.current_day}`);
    } else {
      console.log(`\n✅ Progression déjà à jour (jour ${actualCurrentDay})`);
    }

    // 4. Récupérer les modules et afficher leur statut
    const { data: modules, error: modulesError } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('course_id', enrollment.course_id)
      .order('day_number', { ascending: true });

    if (modulesError) throw modulesError;

    console.log(`\n📖 Statut des modules (${modules.length} modules):`);
    
    const completed = modules.filter(m => m.day_number < actualCurrentDay);
    const current = modules.filter(m => m.day_number === actualCurrentDay);
    const locked = modules.filter(m => m.day_number > actualCurrentDay);

    console.log(`   ✅ Terminés: ${completed.length} modules (jours 1-${actualCurrentDay - 1})`);
    console.log(`   🔵 En cours: ${current.length} module (jour ${actualCurrentDay})`);
    console.log(`   🔒 Verrouillés: ${locked.length} modules (jours ${actualCurrentDay + 1}-30)`);

    // 5. Afficher les 5 prochains modules
    console.log(`\n📋 Prochains modules à débloquer:`);
    const nextModules = modules
      .filter(m => m.day_number >= actualCurrentDay)
      .slice(0, 5);

    nextModules.forEach(module => {
      const status = module.day_number === actualCurrentDay ? '🔵 EN COURS' : '🔒 VERROUILLÉ';
      const daysUntilUnlock = module.day_number - actualCurrentDay;
      const unlockInfo = daysUntilUnlock > 0 ? ` (dans ${daysUntilUnlock} jour${daysUntilUnlock > 1 ? 's' : ''})` : '';
      console.log(`   ${status} Jour ${module.day_number}: ${module.title}${unlockInfo}`);
    });

    console.log(`\n✨ Test terminé avec succès !`);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

// Exécuter le test
testProgressiveUnlock();
