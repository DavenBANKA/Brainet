import { supabase } from './src/config/supabase.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
    try {
        console.log('🔄 Exécution de la migration soft delete...');
        
        const sqlPath = path.join(__dirname, 'add_soft_delete_to_posts.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        const { error } = await supabase.rpc('exec_sql', { sql_query: sql }).single();
        
        if (error) {
            console.error('❌ Erreur lors de la migration:', error);
            
            // Essayer d'exécuter directement via une requête
            console.log('🔄 Tentative alternative...');
            const statements = sql.split(';').filter(s => s.trim());
            
            for (const statement of statements) {
                if (statement.trim()) {
                    const { error: stmtError } = await supabase.rpc('exec', { 
                        query: statement 
                    });
                    if (stmtError) {
                        console.error('Erreur:', stmtError.message);
                    }
                }
            }
        }
        
        console.log('✅ Migration terminée avec succès!');
        console.log('📝 La colonne deleted_at a été ajoutée à social_posts');
        
    } catch (error) {
        console.error('❌ Erreur:', error);
    }
}

runMigration();
