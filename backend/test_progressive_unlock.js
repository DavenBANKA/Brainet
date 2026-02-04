// Script de test pour vÉ©rifier le dÉ©blocage progressif des modules
import { supabase } from './src/config/supabase.js';

async function testProgressiveUnlock() {
  console.log('ðŸ§ª Test du dÉ©blocage progressif des modules\n');

  try {
    // 1. RÉ©cupÉ©rer une inscription active
    const { data: enrollments, error: enrollError } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('status', 'active')
      .limit(1);

    if (enrollError) throw enrollError;

    if (!enrollments || enrollments.length === 0) {
      console.log('Œ Aucune inscription active trouvÉ©e');
      console.log('ðŸ’¡ CrÉ©ez d\'abord un compte et inscrivez-vous É  un cours');
      return;
    }

    const enrollment = enrollments[0];
    console.log(`ðŸ“š Inscription trouvÉ©e:`);
    console.log(`   - ID: ${enrollment.id}`);
    console.log(`   - Cours: ${enrollment.courses.title}`);
    console.log(`   - Date d'inscription: ${enrollment.created_at}`);
    console.log(`   - Jour actuel (DB): ${enrollment.current_day}`);

    // 2. Calculer le jour actuel basÉ© sur la date d'inscription
    const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
    const today = new Date();
    const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24)) + 1;
    const actualCurrentDay = Math.min(daysSinceEnrollment, 30);

    console.log(`\nðŸ“… Calcul de progression:`);
    console.log(`   - Date d'inscription: ${enrollmentDate.toLocaleDateString()}`);
    console.log(`   - Aujourd'hui: ${today.toLocaleDateString()}`);
    console.log(`   - Jours É©coulÉ©s: ${daysSinceEnrollment - 1}`);
    console.log(`   - Jour actuel calculÉ©: ${actualCurrentDay}`);

    // 3. Mettre É  jour si nÉ©cessaire
    if (actualCurrentDay !== enrollment.current_day) {
      console.log(`\nðŸ”„ Mise É  jour nÉ©cessaire: ${enrollment.current_day} †’ ${actualCurrentDay}`);
      
      const { data: updated, error: updateError } = await supabase
        .from('enrollments')
        .update({ current_day: actualCurrentDay })
        .eq('id', enrollment.id)
        .select()
        .single();

      if (updateError) throw updateError;

      console.log(`œ… Progression mise É  jour avec succÉ¨s`);
      console.log(`   - Nouveau current_day: ${updated.current_day}`);
    } else {
      console.log(`\nœ… Progression dÉ©jÉ  É  jour (jour ${actualCurrentDay})`);
    }

    // 4. RÉ©cupÉ©rer les modules et afficher leur statut
    const { data: modules, error: modulesError } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('course_id', enrollment.course_id)
      .order('day_number', { ascending: true });

    if (modulesError) throw modulesError;

    console.log(`\nðŸ“– Statut des modules (${modules.length} modules):`);
    
    const completed = modules.filter(m => m.day_number < actualCurrentDay);
    const current = modules.filter(m => m.day_number === actualCurrentDay);
    const locked = modules.filter(m => m.day_number > actualCurrentDay);

    console.log(`   œ… TerminÉ©s: ${completed.length} modules (jours 1-${actualCurrentDay - 1})`);
    console.log(`   ðŸ”µ En cours: ${current.length} module (jour ${actualCurrentDay})`);
    console.log(`   ðŸ”’ VerrouillÉ©s: ${locked.length} modules (jours ${actualCurrentDay + 1}-30)`);

    // 5. Afficher les 5 prochains modules
    console.log(`\nðŸ“‹ Prochains modules É  dÉ©bloquer:`);
    const nextModules = modules
      .filter(m => m.day_number >= actualCurrentDay)
      .slice(0, 5);

    nextModules.forEach(module => {
      const status = module.day_number === actualCurrentDay ? 'ðŸ”µ EN COURS' : 'ðŸ”’ VERROUILLÉ‰';
      const daysUntilUnlock = module.day_number - actualCurrentDay;
      const unlockInfo = daysUntilUnlock > 0 ? ` (dans ${daysUntilUnlock} jour${daysUntilUnlock > 1 ? 's' : ''})` : '';
      console.log(`   ${status} Jour ${module.day_number}: ${module.title}${unlockInfo}`);
    });

    console.log(`\nœ¨ Test terminÉ© avec succÉ¨s !`);

  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

// ExÉ©cuter le test
testProgressiveUnlock();
