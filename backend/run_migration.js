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
    console.log('ðŸ”„ ExÉ©cution de la migration...');
    
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'migration_add_certificate_fields.sql'),
      'utf8'
    );

    // Supabase ne supporte pas l'exÉ©cution directe de SQL avec ALTER TABLE
    // On doit utiliser l'API REST ou le dashboard
    console.log('\nš ï¸  IMPORTANT: Cette migration doit Éªtre exÉ©cutÉ©e manuellement dans Supabase SQL Editor');
    console.log('\nðŸ“‹ Copiez et exÉ©cutez ce SQL dans Supabase Dashboard > SQL Editor:\n');
    console.log('”€'.repeat(80));
    console.log(migrationSQL);
    console.log('”€'.repeat(80));
    console.log('\nðŸ”— URL: https://supabase.com/dashboard/project/gmhvkdxpwsqkzmngecgd/sql/new');
    console.log('\nœ… AprÉ¨s exÉ©cution, les champs suivants seront ajoutÉ©s:');
    console.log('   - student_name');
    console.log('   - course_name');
    console.log('   - final_grade');
    console.log('   - exam_score');
    console.log('   - evaluations_average');
    console.log('   - certificate_number');
    console.log('   - created_at');
    
  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

runMigration();
