#!/usr/bin/env node
/**
 * WORKER EN ARRIÈRE-PLAN - PRODUCTION
 * 
 * Ce worker tourne indépendamment du serveur principal
 * Il peut être lancé comme :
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

console.log('🚀 ========================================');
console.log('🚀 WORKER EN ARRIÈRE-PLAN - DÉMARRAGE');
console.log('🚀 ========================================');
console.log(`📅 Date: ${new Date().toLocaleString()}`);
console.log(`🌍 Environnement: ${process.env.NODE_ENV || 'development'}`);
console.log('🚀 ========================================\n');

// Gestion des erreurs globales
process.on('uncaughtException', (error) => {
  console.error('❌ ERREUR NON CAPTURÉE:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ PROMESSE REJETÉE:', reason);
});

// Fonction pour mettre à jour toutes les progressions
async function updateAllEnrollmentProgress() {
  console.log('\n📊 Mise à jour des progressions des étudiants...');
  
  try {
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select('id, student_id, current_day, created_at')
      .eq('status', 'active');

    if (error) throw error;

    if (!enrollments || enrollments.length === 0) {
      console.log('ℹ️  Aucune inscription active trouvée');
      return;
    }

    console.log(`📚 ${enrollments.length} inscription(s) active(s) trouvée(s)`);

    let updated = 0;
    for (const enrollment of enrollments) {
      try {
        const result = await studentService.updateEnrollmentProgress(enrollment.id);
        if (result.updated) {
          console.log(`✅ Étudiant ${enrollment.student_id}: jour ${enrollment.current_day} → ${result.current_day}`);
          updated++;
        }
      } catch (error) {
        console.error(`❌ Erreur mise à jour inscription ${enrollment.id}:`, error.message);
      }
    }

    console.log(`✅ ${updated} progression(s) mise(s) à jour\n`);
  } catch (error) {
    console.error('❌ Erreur mise à jour progressions:', error);
  }
}

// Fonction principale du worker
async function runWorkerCycle() {
  console.log('\n🔄 ========================================');
  console.log('🔄 DÉBUT DU CYCLE DE TRAVAIL');
  console.log('🔄 ========================================');
  console.log(`⏰ ${new Date().toLocaleString()}\n`);

  try {
    // 1. Mettre à jour les progressions des étudiants
    await updateAllEnrollmentProgress();

    // 2. Générer les modules manquants
    console.log('📚 Génération des modules manquants...');
    await progressiveModuleGenerator.checkAndGenerateModules();

    // 3. Générer le cours du jour
    console.log('\n🔥 Génération du cours du jour...');
    await dailyCourseGenerator.generateDailyCourse();
    await dailyCourseGenerator.preGenerateUpcomingCourses();

    // 4. Nettoyer les notifications expirées
    console.log('\n🧹 Nettoyage des notifications expirées...');
    await evaluationSystemService.cleanupExpiredNotifications();

    console.log('\n✅ ========================================');
    console.log('✅ CYCLE DE TRAVAIL TERMINÉ AVEC SUCCÈS');
    console.log('✅ ========================================\n');
  } catch (error) {
    console.error('\n❌ ========================================');
    console.error('❌ ERREUR DURANT LE CYCLE DE TRAVAIL');
    console.error('❌ ========================================');
    console.error(error);
    console.error('❌ ========================================\n');
  }
}

// Fonction pour vérifier les modules urgents (jour actuel et suivant)
async function checkUrgentModules() {
  console.log('\n⚡ Vérification des modules urgents...');
  await progressiveModuleGenerator.checkUrgentModules();
}

// Configuration des intervalles
const MAIN_CYCLE_INTERVAL = 60 * 60 * 1000; // 1 heure
const URGENT_CHECK_INTERVAL = 10 * 60 * 1000; // 10 minutes
const PROGRESS_UPDATE_INTERVAL = 30 * 60 * 1000; // 30 minutes

// Démarrage du worker
async function startWorker() {
  console.log('🎯 Configuration des tâches périodiques:');
  console.log(`   - Cycle principal: toutes les ${MAIN_CYCLE_INTERVAL / 60000} minutes`);
  console.log(`   - Modules urgents: toutes les ${URGENT_CHECK_INTERVAL / 60000} minutes`);
  console.log(`   - Mise à jour progressions: toutes les ${PROGRESS_UPDATE_INTERVAL / 60000} minutes`);
  console.log('');

  // Exécution immédiate au démarrage
  await runWorkerCycle();

  // Cycle principal (toutes les heures)
  setInterval(async () => {
    await runWorkerCycle();
  }, MAIN_CYCLE_INTERVAL);

  // Vérification des modules urgents (toutes les 10 minutes)
  setInterval(async () => {
    await checkUrgentModules();
  }, URGENT_CHECK_INTERVAL);

  // Mise à jour des progressions (toutes les 30 minutes)
  setInterval(async () => {
    await updateAllEnrollmentProgress();
  }, PROGRESS_UPDATE_INTERVAL);

  console.log('✅ Worker démarré et en attente des prochaines tâches...\n');
}

// Gestion de l'arrêt propre
process.on('SIGTERM', () => {
  console.log('\n⚠️  Signal SIGTERM reçu, arrêt du worker...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n⚠️  Signal SIGINT reçu, arrêt du worker...');
  process.exit(0);
});

// Démarrer le worker
startWorker().catch((error) => {
  console.error('❌ Erreur fatale au démarrage du worker:', error);
  process.exit(1);
});
