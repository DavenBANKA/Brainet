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

async function debugUserBadge() {
  try {
    console.log('🔍 Debug des données utilisateur...');
    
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
      console.error('❌ Aucun compte trouvé');
      return;
    }

    console.log('✅ Données complètes de l\'utilisateur:');
    console.log(JSON.stringify(student, null, 2));
    
    console.log('\n🎖️ Badge info:');
    console.log(`   - badge_type: "${student.badge_type}"`);
    console.log(`   - Type: ${typeof student.badge_type}`);
    console.log(`   - Est null: ${student.badge_type === null}`);
    console.log(`   - Est undefined: ${student.badge_type === undefined}`);
    console.log(`   - Est vide: ${student.badge_type === ''}`);

    // Test de l'API social profile
    console.log('\n🌐 Test de l\'API social profile...');
    
    const response = await fetch(`http://localhost:5000/api/social/profile/${student.id}`);
    if (response.ok) {
      const profileData = await response.json();
      console.log('✅ Données du profil social:');
      console.log(`   - badge_type: "${profileData.badge_type}"`);
      console.log(`   - Données complètes:`, JSON.stringify(profileData, null, 2));
    } else {
      console.log('❌ Erreur API social profile:', response.status);
    }

  } catch (error) {
    console.error('❌ Erreur inattendue:', error);
  }
}

debugUserBadge();