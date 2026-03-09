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

async function giveFounderBadge() {
  try {
    console.log('🔍 Recherche du compte fondateur...');
    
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

    // Mettre à jour le badge
    console.log('\n🎖️  Attribution du badge bleu (verified)...');
    
    const { data: updated, error: updateError } = await supabase
      .from('students')
      .update({ 
        badge_type: 'verified'
      })
      .eq('id', student.id)
      .select()
      .single();

    if (updateError) {
      console.error('❌ Erreur lors de la mise à jour:', updateError);
      return;
    }

    console.log('✅ Badge bleu attribué avec succès !');
    console.log(`   - Nouveau badge: ${updated.badge_type}`);
    
    // Créer une entrée dans badge_subscriptions pour tracking
    console.log('\n📝 Création de l\'entrée de subscription...');
    
    const { error: subError } = await supabase
      .from('badge_subscriptions')
      .insert({
        user_id: student.id,
        user_type: 'student',
        badge_type: 'verified',
        status: 'active',
        payment_method: 'founder',
        start_date: new Date().toISOString(),
        end_date: null // Badge permanent pour le fondateur
      });

    if (subError) {
      console.log('⚠️  Note: Erreur lors de la création de la subscription (peut-être déjà existante):', subError.message);
    } else {
      console.log('✅ Subscription créée avec succès !');
    }

    console.log('\n🎉 Opération terminée ! Le badge bleu est maintenant visible sur le profil.');

  } catch (error) {
    console.error('❌ Erreur inattendue:', error);
  }
}

giveFounderBadge();
