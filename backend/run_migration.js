import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function runMigration() {
  try {
    console.log('🔄 Exécution de la migration...');
    
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'migration_add_certificate_fields.sql'),
      'utf8'
    );

    // Supabase ne supporte pas l'exécution directe de SQL avec ALTER TABLE
    // On doit utiliser l'API REST ou le dashboard
    console.log('\n⚠️  IMPORTANT: Cette migration doit être exécutée manuellement dans Supabase SQL Editor');
    console.log('\n📋 Copiez et exécutez ce SQL dans Supabase Dashboard > SQL Editor:\n');
    console.log('─'.repeat(80));
    console.log(migrationSQL);
    console.log('─'.repeat(80));
    console.log('\n🔗 URL: https://supabase.com/dashboard/project/gmhvkdxpwsqkzmngecgd/sql/new');
    console.log('\n✅ Après exécution, les champs suivants seront ajoutés:');
    console.log('   - student_name');
    console.log('   - course_name');
    console.log('   - final_grade');
    console.log('   - exam_score');
    console.log('   - evaluations_average');
    console.log('   - certificate_number');
    console.log('   - created_at');
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

runMigration();
