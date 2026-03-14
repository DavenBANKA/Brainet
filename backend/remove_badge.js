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

async function removeBadge() {
  try {
    console.log('🔍 Recherche du compte...');
    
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

    console.log('✅ Compte trouvé:');
    console.log(`   - ID: ${student.id}`);
    console.log(`   - Nom: ${student.first_name} ${student.last_name}`);
    console.log(`   - Email: ${student.email}`);
    console.log(`   - Badge actuel: ${student.badge_type || 'aucun'}`);

    // Supprimer le badge
    console.log('\n🗑️  Suppression du badge...');
    
    const { data: updated, error: updateError } = await supabase
      .from('students')
      .update({ 
        badge_type: null
      })
      .eq('id', student.id)
      .select()
      .single();

    if (updateError) {
      console.error('❌ Erreur lors de la mise à jour:', updateError);
      return;
    }

    console.log('✅ Badge supprimé avec succès !');
    console.log(`   - Badge: ${updated.badge_type || 'aucun'}`);
    
    // Supprimer l'entrée dans badge_subscriptions
    console.log('\n🗑️  Suppression de la subscription...');
    
    const { error: subError } = await supabase
      .from('badge_subscriptions')
      .delete()
      .eq('user_id', student.id)
      .eq('user_type', 'student');

    if (subError) {
      console.log('⚠️  Note: Erreur lors de la suppression de la subscription:', subError.message);
    } else {
      console.log('✅ Subscription supprimée avec succès !');
    }

    console.log('\n🎉 Opération terminée ! L\'étoile bleue a été supprimée de votre profil.');

  } catch (error) {
    console.error('❌ Erreur inattendue:', error);
  }
}

removeBadge();