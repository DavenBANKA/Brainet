// Script pour vÉ©rifier le contenu des modules dans la base de donnÉ©es
import 'dotenv/config';
import { supabase } from './src/config/supabase.js';

async function checkModuleContent() {
  console.log('ðŸ” VÉ©rification du contenu des modules...\n');
  
  try {
    // RÉ©cupÉ©rer un module rÉ©cent
    const { data: modules, error } = await supabase
      .from('daily_modules')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (error) throw error;
    
    if (!modules || modules.length === 0) {
      console.log('Œ Aucun module trouvÉ© dans la base de donnÉ©es');
      return;
    }
    
    const module = modules[0];
    console.log('ðŸ“š Module trouvÉ©:');
    console.log(`- ID: ${module.id}`);
    console.log(`- Titre: ${module.title}`);
    console.log(`- Jour: ${module.day_number}`);
    console.log(`- CrÉ©É© le: ${module.created_at}\n`);
    
    if (module.content && module.content.steps) {
      console.log(`ðŸ“ Nombre d'É©tapes: ${module.content.steps.length}\n`);
      
      module.content.steps.forEach((step, index) => {
        const wordCount = step.split(/\s+/).length;
        const preview = step.substring(0, 150).replace(/\n/g, ' ');
        
        console.log(`É‰tape ${index + 1}:`);
        console.log(`  - Nombre de mots: ${wordCount}`);
        console.log(`  - AperÉ§u: ${preview}...`);
        
        if (wordCount < 100) {
          console.log(`  š ï¸  ATTENTION: Moins de 100 mots (objectif: 100-500 mots)`);
        } else if (wordCount > 500) {
          console.log(`  š ï¸  ATTENTION: Plus de 500 mots (objectif: 100-500 mots)`);
        } else {
          console.log(`  œ… Longueur correcte (100-500 mots)`);
        }
        console.log('');
      });
    } else {
      console.log('Œ Pas de contenu trouvÉ© dans le module');
    }
    
  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

checkModuleContent();
