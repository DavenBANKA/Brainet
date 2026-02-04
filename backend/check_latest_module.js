// Script pour vÉ©rifier le dernier module crÉ©É©
import 'dotenv/config';
import { supabase } from './src/config/supabase.js';

async function checkLatestModule() {
  console.log('ðŸ” VÉ©rification du dernier module crÉ©É©...\n');
  
  try {
    // RÉ©cupÉ©rer le module le plus rÉ©cent
    const { data: modules, error } = await supabase
      .from('daily_modules')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (error) throw error;
    
    if (!modules || modules.length === 0) {
      console.log('Œ Aucun module trouvÉ©');
      return;
    }
    
    const module = modules[0];
    console.log('ðŸ“š Dernier module crÉ©É©:');
    console.log(`- ID: ${module.id}`);
    console.log(`- Titre: ${module.title}`);
    console.log(`- Jour: ${module.day_number}`);
    console.log(`- CrÉ©É© le: ${module.created_at}`);
    console.log(`- CrÉ©É© il y a: ${Math.round((Date.now() - new Date(module.created_at).getTime()) / 1000)} secondes\n`);
    
    if (module.content && module.content.steps) {
      console.log(`ðŸ“ Contenu des É©tapes:\n`);
      
      module.content.steps.forEach((step, index) => {
        const lines = step.split('\n');
        const title = lines[0];
        const content = lines.slice(1).join('\n').trim();
        const wordCount = content.split(/\s+/).length;
        
        console.log(`É‰tape ${index + 1}:`);
        console.log(`  Titre: ${title}`);
        console.log(`  Contenu: ${wordCount} mots`);
        console.log(`  AperÉ§u: ${content.substring(0, 200)}...`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

checkLatestModule();
