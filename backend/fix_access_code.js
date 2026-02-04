import { supabase } from './src/config/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

// Fonction pour gÉ©nÉ©rer un code d'accÉ¨s unique
function generateAccessCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Sans O, 0, I, 1
  let code = '';
  
  for (let i = 0; i < 12; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
    // Ajouter un tiret tous les 4 caractÉ¨res (sauf É  la fin)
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
      console.log('Œ Usage: node fix_access_code.js <email>');
      console.log('   Exemple: node fix_access_code.js davenbankachor22@gmail.com');
      process.exit(1);
    }

    console.log(`ðŸ” Recherche de l'organisation avec l'email: ${email}\n`);

    // RÉ©cupÉ©rer l'organisation
    const { data: org, error: fetchError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (fetchError || !org) {
      console.log('Œ Organisation non trouvÉ©e');
      process.exit(1);
    }

    console.log(`œ… Organisation trouvÉ©e: ${org.name}`);
    console.log(`   - ID: ${org.id}`);
    console.log(`   - Statut: ${org.status}`);
    console.log(`   - Code actuel: ${org.access_code || 'AUCUN'}\n`);

    // GÉ©nÉ©rer un nouveau code d'accÉ¨s
    let newCode = generateAccessCode();
    
    // VÉ©rifier l'unicitÉ©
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

    console.log(`ðŸ”‘ Nouveau code d'accÉ¨s gÉ©nÉ©rÉ©: ${newCode}\n`);

    // Mettre É  jour l'organisation
    const { data: updated, error: updateError } = await supabase
      .from('organizations')
      .update({ access_code: newCode })
      .eq('id', org.id)
      .select()
      .single();

    if (updateError) {
      console.log('Œ Erreur lors de la mise É  jour:', updateError.message);
      process.exit(1);
    }

    console.log('œ… Code d\'accÉ¨s mis É  jour avec succÉ¨s !');
    console.log(`\nðŸ“‹ Informations de l'organisation:`);
    console.log(`   - Nom: ${updated.name}`);
    console.log(`   - Email: ${updated.email}`);
    console.log(`   - Code d'accÉ¨s: ${updated.access_code}`);
    console.log(`   - Statut: ${updated.status}`);
    console.log(`\nðŸ’¡ Les É©tudiants peuvent maintenant utiliser ce code pour s'inscrire !`);

  } catch (error) {
    console.error('Œ Erreur:', error.message);
    process.exit(1);
  }
}

fixAccessCode();
