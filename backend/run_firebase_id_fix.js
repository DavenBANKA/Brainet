import { supabase } from './src/config/supabase.js';
import fs from 'fs';

async function runMigration() {
  console.log('🔧 Application de la migration Firebase IDs...\n');
  
  try {
    const sql = fs.readFileSync('./fix_firebase_ids_all_tables.sql', 'utf8');
    
    // Exécuter la migration via l'API Supabase
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      console.error('❌ Erreur lors de l\'exécution:', error);
      
      // Si la fonction RPC n'existe pas, on doit exécuter manuellement
      console.log('\n⚠️  La fonction exec_sql n\'existe pas.');
      console.log('📋 Veuillez exécuter le fichier SQL manuellement dans Supabase:');
      console.log('   1. Allez sur https://supabase.com/dashboard');
      console.log('   2. Sélectionnez votre projet');
      console.log('   3. Allez dans SQL Editor');
      console.log('   4. Copiez-collez le contenu de fix_firebase_ids_all_tables.sql');
      console.log('   5. Exécutez la requête');
      
      return;
    }
    
    console.log('✅ Migration appliquée avec succès!');
    console.log(data);
    
  } catch (err) {
    console.error('❌ Exception:', err.message);
  }
}

runMigration().then(() => {
  console.log('\n✅ Terminé');
  process.exit(0);
}).catch(err => {
  console.error('❌ Erreur:', err);
  process.exit(1);
});
