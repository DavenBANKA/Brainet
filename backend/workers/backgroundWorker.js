#!/usr/bin/env node
/**
 * WORKER EN ARRIÉˆRE-PLAN - PRODUCTION
 * 
 * Ce worker tourne indÉ©pendamment du serveur principal
 * Il peut Éªtre lancÉ© comme :
 * - Service systemd (Linux)
 * - Service Windows
 * - PM2 process
 * - Cron job
 * - Docker container
 */

import dotenv from 'dotenv';
import { progressiveModuleGenerator } from '../src/services/progressiveModuleGenerator.js';
import { dailyCourseGenerator } from '../src/services/dailyCourseGenerator.js';
import { evaluationSystemService } from '../src/services/evaluationSystemService.js';
import { studentService } from '../src/services/studentService.js';
import { supabase } from '../src/config/supabase.js';

dotenv.config();

console.log('ðŸš€ ========================================');
console.log('ðŸš€ WORKER EN ARRIÉˆRE-PLAN - DÉ‰MARRAGE');
console.log('ðŸš€ ========================================');
console.log(`ðŸ“… Date: ${new Date().toLocaleString()}`);
console.log(`ðŸŒ Environnement: ${process.env.NODE_ENV || 'development'}`);
console.log('ðŸš€ ========================================\n');

// Gestion des erreurs globales
process.on('uncaughtException', (error) => {
  console.error('Œ ERREUR NON CAPTURÉ‰E:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Œ PROMESSE REJETÉ‰E:', reason);
});

// Fonction pour mettre É  jour toutes les progressions
async function updateAllEnrollmentProgress() {
  console.log('\nðŸ“Š Mise É  jour des progressions des É©tudiants...');
  
  try {
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select('id, student_id, current_day, created_at')
      .eq('status', 'active');

    if (error) throw error;

    if (!enrollments || enrollments.length === 0) {
      console.log('„¹ï¸  Aucune inscription active trouvÉ©e');
      return;
    }

    console.log(`ðŸ“š ${enrollments.length} inscription(s) active(s) trouvÉ©e(s)`);

    let updated = 0;
    for (const enrollment of enrollments) {
      try {
        const result = await studentService.updateEnrollmentProgress(enrollment.id);
        if (result.updated) {
          console.log(`œ… É‰tudiant ${enrollment.student_id}: jour ${enrollment.current_day} †’ ${result.current_day}`);
          updated++;
        }
      } catch (error) {
        console.error(`Œ Erreur mise É  jour inscription ${enrollment.id}:`, error.message);
      }
    }

    console.log(`œ… ${updated} progression(s) mise(s) É  jour\n`);
  } catch (error) {
    console.error('Œ Erreur mise É  jour progressions:', error);
  }
}

// Fonction principale du worker
async function runWorkerCycle() {
  console.log('\nðŸ”„ ========================================');
  console.log('ðŸ”„ DÉ‰BUT DU CYCLE DE TRAVAIL');
  console.log('ðŸ”„ ========================================');
  console.log(`° ${new Date().toLocaleString()}\n`);

  try {
    // 1. Mettre É  jour les progressions des É©tudiants
    await updateAllEnrollmentProgress();

    // 2. GÉ©nÉ©rer les modules manquants
    console.log('ðŸ“š GÉ©nÉ©ration des modules manquants...');
    await progressiveModuleGenerator.checkAndGenerateModules();

    // 3. GÉ©nÉ©rer le cours du jour
    console.log('\nðŸ”¥ GÉ©nÉ©ration du cours du jour...');
    await dailyCourseGenerator.generateDailyCourse();
    await dailyCourseGenerator.preGenerateUpcomingCourses();

    // 4. Nettoyer les notifications expirÉ©es
    console.log('\nðŸ§¹ Nettoyage des notifications expirÉ©es...');
    await evaluationSystemService.cleanupExpiredNotifications();

    console.log('\nœ… ========================================');
    console.log('œ… CYCLE DE TRAVAIL TERMINÉ‰ AVEC SUCCÉˆS');
    console.log('œ… ========================================\n');
  } catch (error) {
    console.error('\nŒ ========================================');
    console.error('Œ ERREUR DURANT LE CYCLE DE TRAVAIL');
    console.error('Œ ========================================');
    console.error(error);
    console.error('Œ ========================================\n');
  }
}

// Fonction pour vÉ©rifier les modules urgents (jour actuel et suivant)
async function checkUrgentModules() {
  console.log('\nš¡ VÉ©rification des modules urgents...');
  await progressiveModuleGenerator.checkUrgentModules();
}

// Configuration des intervalles
const MAIN_CYCLE_INTERVAL = 60 * 60 * 1000; // 1 heure
const URGENT_CHECK_INTERVAL = 10 * 60 * 1000; // 10 minutes
const PROGRESS_UPDATE_INTERVAL = 30 * 60 * 1000; // 30 minutes

// DÉ©marrage du worker
async function startWorker() {
  console.log('ðŸŽ¯ Configuration des tÉ¢ches pÉ©riodiques:');
  console.log(`   - Cycle principal: toutes les ${MAIN_CYCLE_INTERVAL / 60000} minutes`);
  console.log(`   - Modules urgents: toutes les ${URGENT_CHECK_INTERVAL / 60000} minutes`);
  console.log(`   - Mise É  jour progressions: toutes les ${PROGRESS_UPDATE_INTERVAL / 60000} minutes`);
  console.log('');

  // ExÉ©cution immÉ©diate au dÉ©marrage
  await runWorkerCycle();

  // Cycle principal (toutes les heures)
  setInterval(async () => {
    await runWorkerCycle();
  }, MAIN_CYCLE_INTERVAL);

  // VÉ©rification des modules urgents (toutes les 10 minutes)
  setInterval(async () => {
    await checkUrgentModules();
  }, URGENT_CHECK_INTERVAL);

  // Mise É  jour des progressions (toutes les 30 minutes)
  setInterval(async () => {
    await updateAllEnrollmentProgress();
  }, PROGRESS_UPDATE_INTERVAL);

  console.log('œ… Worker dÉ©marrÉ© et en attente des prochaines tÉ¢ches...\n');
}

// Gestion de l'arrÉªt propre
process.on('SIGTERM', () => {
  console.log('\nš ï¸  Signal SIGTERM reÉ§u, arrÉªt du worker...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\nš ï¸  Signal SIGINT reÉ§u, arrÉªt du worker...');
  process.exit(0);
});

// DÉ©marrer le worker
startWorker().catch((error) => {
  console.error('Œ Erreur fatale au dÉ©marrage du worker:', error);
  process.exit(1);
});
