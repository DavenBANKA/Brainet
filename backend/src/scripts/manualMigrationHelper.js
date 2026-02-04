import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Configurer l'environnement
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Erreur: SUPABASE_URL et SUPABASE_KEY manquants dans .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
    const migrationFile = path.join(__dirname, '../../migration_system_settings.sql');

    try {
        const sql = fs.readFileSync(migrationFile, 'utf8');
        console.log('Lecture du fichier de migration...');

        // Supabase JS client doesn't support raw SQL execution directly on the client for security.
        // Usually we use the SQL editor in dashboard.
        // However, we can try to use RPC if valid, but here we can't easily.
        // Strategy: Use psql is not available.
        // FALLBACK: We must instruct the user to run it in Supabase Dashboard.

        console.log('----------------------------------------------------------------');
        console.log('IMPORTANT: Le client JS ne peut pas exécuter de SQL brut (migrations).');
        console.log('Veuillez copier le contenu de "backend/migration_system_settings.sql"');
        console.log('et l\'exécuter dans l\'éditeur SQL de votre Dashboard Supabase :');
        console.log(supabaseUrl);
        console.log('----------------------------------------------------------------');

    } catch (err) {
        console.error('Erreur:', err.message);
    }
}

runMigration();
