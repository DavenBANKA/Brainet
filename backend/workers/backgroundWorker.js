#!/usr/bin/env node
/**
 * WORKER EN ARRIéˆRE-PLAN - PRODUCTION
 * 
 * Ce worker tourne indé©pendamment du serveur principal
 * Il peut être lancé© comme :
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

console.log(' ========================================');
console.log(' WORKER EN ARRIéˆRE-PLAN - Dé‰MARRAGE');
console.log(' ========================================');
console.log(`ðŸ“… Date: ${new Date().toLocaleString()}`);
console.log(`ðŸ Environnement: ${process.env.NODE_ENV || 'development'}`);
console.log(' ========================================\n');

// Gestion des erreurs globales
process.on('uncaughtException', (error) => {
  console.error(' ERREUR NON CAPTURé‰E:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(' PROMESSE REJETé‰E:', reason);
});

// Fonction pour mettre é  jour toutes les progressions
async function updateAllEnrollmentProgress() {
  const isConnected = await checkSupabaseConnection();
  if (!isConnected) return; // Silently skip if no connection
  
  console.log('\nðŸ“ Mise é  jour des progressions des é©tudiants...');

  try {
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select('id, student_id, current_day, created_at')
      .eq('status', 'active');

    if (error) throw error;

    if (!enrollments || enrollments.length === 0) {
      console.log('„¹ï¸  Aucune inscription active trouvé©e');
      return;
    }

    console.log(`ðŸ“ ${enrollments.length} inscription(s) active(s) trouvé©e(s)`);

    let updated = 0;
    for (const enrollment of enrollments) {
      try {
        const result = await studentService.updateEnrollmentProgress(enrollment.id);
        if (result.updated) {
          console.log(`… é‰tudiant ${enrollment.student_id}: jour ${enrollment.current_day} †’ ${result.current_day}`);
          updated++;
        }
      } catch (error) {
        console.error(` Erreur mise é  jour inscription ${enrollment.id}:`, error.message);
      }
    }

    console.log(`… ${updated} progression(s) mise(s) é  jour\n`);
  } catch (error) {
    console.error(' Erreur mise é  jour progressions:', error);
  }
}

// Fonction pour tester la connexion é  Supabase
async function checkSupabaseConnection() {
  try {
    const { error } = await supabase.from('students').select('id').limit(1);
    if (error && error.code === 'ENOTFOUND') throw error;
    return true;
  } catch (error) {
    if (error.code === 'ENOTFOUND' || error.message.includes('getaddrinfo ENOTFOUND')) {
      return false;
    }
    // D'autres erreurs (auth, table manquante) sont acceptables pour ce test
    return true;
  }
}

// Fonction principale du worker
async function runWorkerCycle() {
  console.log('\nðŸ”„ ========================================');
  console.log('ðŸ”„ Dé‰BUT DU CYCLE DE TRAVAIL');
  console.log('ðŸ”„ ========================================');
  console.log(`° ${new Date().toLocaleString()}\n`);

  // Vérifier la connexion avant de commencer
  const isConnected = await checkSupabaseConnection();
  if (!isConnected) {
    console.error(' [CONNEXION ERROR] Supabase est injoignable (ENOTFOUND).');
    console.error(' Le cycle est annulé©. Prochaine tentative dans 15 minutes.');
    return;
  }

  try {
    // 1. Mettre é  jour les progressions des é©tudiants
    await updateAllEnrollmentProgress();

    // 2. Gé©né©rer les modules manquants
    console.log('ðŸ“ Gé©né©ration des modules manquants...');
    await progressiveModuleGenerator.checkAndGenerateModules();

    // 3. Gé©né©rer le cours du jour
    console.log('\nðŸ”¥ Gé©né©ration du cours du jour...');
    await dailyCourseGenerator.generateDailyCourse();
    await dailyCourseGenerator.preGenerateUpcomingCourses();

    // 4. Nettoyer les notifications expiré©es
    console.log('\n¹ Nettoyage des notifications expiré©es...');
    await evaluationSystemService.cleanExpiredNotifications();

    console.log('\n… ========================================');
    console.log('… CYCLE DE TRAVAIL TERMINé‰ AVEC SUCCéˆS');
    console.log('… ========================================\n');
  } catch (error) {
    console.error('\n ========================================');
    console.error(' ERREUR DURANT LE CYCLE DE TRAVAIL');
    console.error(' ========================================');
    console.error(error);
    console.error(' ========================================\n');
  }
}

// Fonction pour vé©rifier les modules urgents (jour actuel et suivant)
async function checkUrgentModules() {
  const isConnected = await checkSupabaseConnection();
  if (!isConnected) return; // Silently skip if no connection

  console.log('\n¡ Vé©rification des modules urgents...');
  await progressiveModuleGenerator.checkUrgentModules();
}

// Configuration des intervalles
const MAIN_CYCLE_INTERVAL = 60 * 60 * 1000; // 1 heure
const URGENT_CHECK_INTERVAL = 10 * 60 * 1000; // 10 minutes
const PROGRESS_UPDATE_INTERVAL = 30 * 60 * 1000; // 30 minutes

// Dé©marrage du worker
async function startWorker() {
  console.log('¯ Configuration des té¢ches pé©riodiques:');
  console.log(`   - Cycle principal: toutes les ${MAIN_CYCLE_INTERVAL / 60000} minutes`);
  console.log(`   - Modules urgents: toutes les ${URGENT_CHECK_INTERVAL / 60000} minutes`);
  console.log(`   - Mise é  jour progressions: toutes les ${PROGRESS_UPDATE_INTERVAL / 60000} minutes`);
  console.log('');

  // Exé©cution immé©diate au dé©marrage
  await runWorkerCycle();

  // Cycle principal (toutes les heures)
  setInterval(async () => {
    await runWorkerCycle();
  }, MAIN_CYCLE_INTERVAL);

  // Vé©rification des modules urgents (toutes les 10 minutes)
  setInterval(async () => {
    await checkUrgentModules();
  }, URGENT_CHECK_INTERVAL);

  // Mise é  jour des progressions (toutes les 30 minutes)
  setInterval(async () => {
    await updateAllEnrollmentProgress();
  }, PROGRESS_UPDATE_INTERVAL);

  console.log('… Worker dé©marré© et en attente des prochaines té¢ches...\n');
}

// Gestion de l'arrêt propre
process.on('SIGTERM', () => {
  console.log('\n ï¸  Signal SIGTERM reçu, arrêt du worker...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n ï¸  Signal SIGINT reçu, arrêt du worker...');
  process.exit(0);
});

// Dé©marrer le worker
startWorker().catch((error) => {
  console.error(' Erreur fatale au dé©marrage du worker:', error);
  process.exit(1);
});
