import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

// Fonction pour générer un code d'accès unique
function generateAccessCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Sans O, 0, I, 1
  let code = '';
  
  for (let i = 0; i < 12; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
    // Ajouter un tiret tous les 4 caractères (sauf à la fin)
    if ((i + 1) % 4 === 0 && i < 11) {
      code += '-';
    }
  }
  
  return code;
}

async function fixAccessCode() {
  try {
    const email = process.argv[2];

    if (!email) {
      console.log('❌ Usage: node fix_access_code.js <email>');
      console.log('   Exemple: node fix_access_code.js davenbankachor22@gmail.com');
      process.exit(1);
    }

    console.log(`🔍 Recherche de l'organisation avec l'email: ${email}\n`);

    // Récupérer l'organisation
    const { data: org, error: fetchError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (fetchError || !org) {
      console.log('❌ Organisation non trouvée');
      process.exit(1);
    }

    console.log(`✅ Organisation trouvée: ${org.name}`);
    console.log(`   - ID: ${org.id}`);
    console.log(`   - Statut: ${org.status}`);
    console.log(`   - Code actuel: ${org.access_code || 'AUCUN'}\n`);

    // Générer un nouveau code d'accès
    let newCode = generateAccessCode();
    
    // Vérifier l'unicité
    let isUnique = false;
    while (!isUnique) {
      const { data: existing } = await supabase
        .from('organizations')
        .select('id')
        .eq('access_code', newCode)
        .single();
      
      if (!existing) {
        isUnique = true;
      } else {
        newCode = generateAccessCode();
      }
    }

    console.log(`🔑 Nouveau code d'accès généré: ${newCode}\n`);

    // Mettre à jour l'organisation
    const { data: updated, error: updateError } = await supabase
      .from('organizations')
      .update({ access_code: newCode })
      .eq('id', org.id)
      .select()
      .single();

    if (updateError) {
      console.log('❌ Erreur lors de la mise à jour:', updateError.message);
      process.exit(1);
    }

    console.log('✅ Code d\'accès mis à jour avec succès !');
    console.log(`\n📋 Informations de l'organisation:`);
    console.log(`   - Nom: ${updated.name}`);
    console.log(`   - Email: ${updated.email}`);
    console.log(`   - Code d'accès: ${updated.access_code}`);
    console.log(`   - Statut: ${updated.status}`);
    console.log(`\n💡 Les étudiants peuvent maintenant utiliser ce code pour s'inscrire !`);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

fixAccessCode();
