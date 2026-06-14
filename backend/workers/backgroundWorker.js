#!/usr/bin/env node
/**
 * WORKER EN ARRIÈRE-PLAN - PRODUCTION
 * Tâches périodiques : mise à jour des progressions étudiants.
 */

import dotenv from 'dotenv';
import { studentService } from '../src/services/studentService.js';
import { supabase } from '../src/config/supabase.js';

dotenv.config();

async function checkSupabaseConnection() {
  try {
    const { error } = await supabase.from('students').select('id').limit(1);
    if (error && error.code === 'ENOTFOUND') throw error;
    return true;
  } catch (error) {
    if (error.code === 'ENOTFOUND' || error.message.includes('getaddrinfo ENOTFOUND')) {
      return false;
    }
    return true;
  }
}

async function updateAllEnrollmentProgress() {
  const isConnected = await checkSupabaseConnection();
  if (!isConnected) return;

  try {
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select('id, student_id, current_day, created_at')
      .eq('status', 'active');

    if (error) throw error;
    if (!enrollments || enrollments.length === 0) return;

    for (const enrollment of enrollments) {
      try {
        await studentService.updateEnrollmentProgress(enrollment.id);
      } catch { /* ignore individual errors */ }
    }
  } catch { /* ignore */ }
}

async function startWorker() {
  await updateAllEnrollmentProgress();

  // Mise à jour des progressions toutes les 30 minutes
  setInterval(async () => {
    await updateAllEnrollmentProgress();
  }, 30 * 60 * 1000);
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
process.on('uncaughtException', () => {});
process.on('unhandledRejection', () => {});

startWorker().catch(() => process.exit(1));
