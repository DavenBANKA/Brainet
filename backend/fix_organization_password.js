import { supabase } from './src/config/supabase.js';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

async function fixOrganizationPassword() {
  try {
    console.log('ðŸ”§ Script de correction du mot de passe organisation\n');

    // Demander l'email de l'organisation
    const email = process.argv[2];
    const newPassword = process.argv[3];

    if (!email || !newPassword) {
      console.log('Usage: node fix_organization_password.js <email> <nouveau_mot_de_passe>');
      console.log('Exemple: node fix_organization_password.js contact@entreprise.com monmotdepasse123');
      process.exit(1);
    }

    // VÉ©rifier si l'organisation existe
    const { data: org, error: fetchError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (fetchError || !org) {
      console.log('Œ Organisation non trouvÉ©e avec cet email:', email);
      process.exit(1);
    }

    console.log('œ… Organisation trouvÉ©e:');
    console.log('   - ID:', org.id);
    console.log('   - Nom:', org.name);
    console.log('   - Email:', org.email);
    console.log('   - Statut:', org.status);
    console.log('');

    // Hasher le nouveau mot de passe
    console.log('ðŸ” Hashage du nouveau mot de passe...');
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Mettre É  jour le mot de passe
    const { data: updated, error: updateError } = await supabase
      .from('organizations')
      .update({ password_hash: passwordHash })
      .eq('id', org.id)
      .select()
      .single();

    if (updateError) {
      console.log('Œ Erreur lors de la mise É  jour:', updateError.message);
      process.exit(1);
    }

    console.log('œ… Mot de passe mis É  jour avec succÉ¨s!');
    console.log('');
    console.log('ðŸ“‹ Informations de connexion:');
    console.log('   - Email:', email);
    console.log('   - Mot de passe:', newPassword);
    console.log('   - Statut:', updated.status);
    console.log('');

    if (updated.status === 'pending') {
      console.log('š ï¸  ATTENTION: L\'organisation est en statut "pending"');
      console.log('   Vous devez l\'approuver via le dashboard super admin pour qu\'elle puisse se connecter.');
    } else if (updated.status === 'active') {
      console.log('œ… L\'organisation peut maintenant se connecter!');
    }

  } catch (error) {
    console.error('Œ Erreur:', error.message);
    process.exit(1);
  }
}

fixOrganizationPassword();
