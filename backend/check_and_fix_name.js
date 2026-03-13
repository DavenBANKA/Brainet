import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ SUPABASE_URL ou SUPABASE_KEY manquant dans .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAndFixName() {
  try {
    console.log('🔍 Vérification du nom de l\'utilisateur...\n');
    
    // Chercher l'utilisateur par email
    const { data: student, error: findError } = await supabase
      .from('students')
      .select('*')
      .eq('email', 'lyondaven@gmail.com')
      .single();

    if (findError) {
      console.error('❌ Erreur lors de la recherche:', findError);
      return;
    }

    if (!student) {
      console.error('❌ Aucun compte trouvé avec l\'email lyondaven@gmail.com');
      return;
    }

    console.log('📋 Informations actuelles:');
    console.log(`   - ID: ${student.id}`);
    console.log(`   - Prénom: "${student.first_name}"`);
    console.log(`   - Nom: "${student.last_name}"`);
    console.log(`   - Name: "${student.name || 'N/A'}"`);
    console.log(`   - Email: ${student.email}`);
    console.log(`   - Badge: ${student.badge_type || 'aucun'}`);
    
    // Vérifier s'il y a des caractères spéciaux
    const hasSpecialChars = /[⭐★✨💫🌟]/.test(student.first_name + student.last_name + (student.name || ''));
    
    if (hasSpecialChars) {
      console.log('\n⚠️  ATTENTION: Des caractères spéciaux (étoiles) ont été détectés dans le nom !');
      console.log('\n🧹 Nettoyage du nom...');
      
      const cleanFirstName = student.first_name.replace(/[⭐★✨💫🌟]/g, '').trim();
      const cleanLastName = student.last_name.replace(/[⭐★✨💫🌟]/g, '').trim();
      const cleanName = student.name ? student.name.replace(/[⭐★✨💫🌟]/g, '').trim() : null;
      
      const { data: updated, error: updateError } = await supabase
        .from('students')
        .update({ 
          first_name: cleanFirstName,
          last_name: cleanLastName,
          name: cleanName
        })
        .eq('id', student.id)
        .select()
        .single();

      if (updateError) {
        console.error('❌ Erreur lors de la mise à jour:', updateError);
        return;
      }

      console.log('✅ Nom nettoyé avec succès !');
      console.log(`   - Nouveau prénom: "${updated.first_name}"`);
      console.log(`   - Nouveau nom: "${updated.last_name}"`);
      console.log(`   - Nouveau name: "${updated.name || 'N/A'}"`);
      console.log('\n💡 Le badge bleu remplacera l\'étoile !');
    } else {
      console.log('\n✅ Aucun caractère spécial détecté dans le nom.');
      console.log('💡 L\'étoile que vous voyez vient probablement du cache du navigateur.');
      console.log('   Utilisez /clear-cache.html pour nettoyer le cache.');
    }

  } catch (error) {
    console.error('❌ Erreur inattendue:', error);
  }
}

checkAndFixName();
